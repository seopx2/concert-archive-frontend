import { useCallback, useEffect, useState } from "react";
import {
  createPerformance,
  deletePerformance,
  fetchAnnualSummary,
  fetchPerformances,
} from "./api/archiveApi";
import "./App.css";

const EXPENSE_LABELS = {
  TICKET: "티켓비",
  TRANSPORT: "교통/숙박",
  GOODS: "굿즈/MD",
  CAFE_FOOD: "식음료/생카",
  ETC: "기타",
};

const CATEGORY_LABELS = {
  CONCERT: "콘서트",
  FESTIVAL: "페스티벌",
  MUSICAL: "뮤지컬/연극",
  EVENT: "부대행사",
};

const INITIAL_FORM = {
  category: "CONCERT",
  title: "",
  artist_or_work: "",
  visited_date: new Date().toISOString().slice(0, 10),
  venue_name: "",
  venue_region: "서울",
  seat_info: "",
  memo: "",
};

const INITIAL_EXPENSES = [
  { expense_type: "TICKET", amount: "", description: "" },
];

function App() {
  const [year, setYear] = useState(2026);
  const [summary, setSummary] = useState(null);
  const [performances, setPerformances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // 기록 추가 폼 상태
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [expenses, setExpenses] = useState(INITIAL_EXPENSES);
  const [submitting, setSubmitting] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [summaryData, listData] = await Promise.all([
        fetchAnnualSummary(year),
        fetchPerformances(year),
      ]);
      setSummary(summaryData);
      setPerformances(listData);
    } catch (err) {
      setError(err.message || "서버 연결 중 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  }, [year]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  function handleFormChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function handleExpenseChange(index, field, value) {
    setExpenses((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item
      )
    );
  }

  function addExpenseRow() {
    setExpenses((prev) => [
      ...prev,
      { expense_type: "GOODS", amount: "", description: "" },
    ]);
  }

  function removeExpenseRow(index) {
    setExpenses((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      const validExpenses = expenses
        .filter((exp) => exp.amount !== "" && Number(exp.amount) > 0)
        .map((exp) => ({
          expense_type: exp.expense_type,
          amount: Number(exp.amount),
          description: exp.description.trim() || null,
        }));

      const payload = {
        category: form.category,
        title: form.title.trim(),
        artist_or_work: form.artist_or_work.trim(),
        visited_date: form.visited_date,
        venue_name: form.venue_name.trim() || null,
        venue_region: form.venue_region.trim() || "서울",
        seat_info: form.seat_info.trim() || null,
        memo: form.memo.trim() || null,
        expenses: validExpenses,
      };

      await createPerformance(payload);

      // 입력한 연도가 현재 조회 중인 연도와 다르면 해당 연도로 자동 전환
      const savedYear = Number(form.visited_date.slice(0, 4));
      setForm(INITIAL_FORM);
      setExpenses(INITIAL_EXPENSES);
      setIsFormOpen(false);

      if (savedYear !== year) {
        setYear(savedYear);
      } else {
        await loadDashboard();
      }
    } catch (err) {
      setError(err.message || "기록 저장 중 오류가 발생했습니다.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(performanceId, title) {
    if (!window.confirm(`'${title}' 기록을 삭제할까요?`)) return;
    try {
      await deletePerformance(performanceId);
      await loadDashboard();
    } catch (err) {
      setError(err.message || "기록 삭제 중 오류가 발생했습니다.");
    }
  }

  return (
    <div className="container">
      <header className="header">
        <div>
          <h1>공연 라이프 아카이브</h1>
          <p className="subtitle">나의 관람 기록과 공연 소비 연말결산</p>
        </div>
        <div className="header-actions">
          <select
            className="year-select"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
          >
            <option value={2026}>2026년 결산</option>
            <option value={2025}>2025년 결산</option>
          </select>
          <button
            type="button"
            className="primary-btn"
            onClick={() => setIsFormOpen((prev) => !prev)}
          >
            {isFormOpen ? "닫기" : "+ 기록 추가"}
          </button>
        </div>
      </header>

      {error && (
        <div className="error-box">
          ⚠️ {error} (FastAPI 서버가 8000번 포트에서 켜져 있는지 확인해 주세요)
        </div>
      )}

      {/* 새 공연 기록 등록 폼 */}
      {isFormOpen && (
        <section className="card form-card">
          <h2>새 관람/활동 기록 추가</h2>
          <form onSubmit={handleSubmit} className="record-form">
            <div className="form-grid">
              <label className="field">
                <span>활동 유형 *</span>
                <select
                  name="category"
                  value={form.category}
                  onChange={handleFormChange}
                >
                  {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span>관람 일자 *</span>
                <input
                  type="date"
                  name="visited_date"
                  value={form.visited_date}
                  onChange={handleFormChange}
                  required
                />
              </label>

              <label className="field">
                <span>공연/행사명 *</span>
                <input
                  type="text"
                  name="title"
                  placeholder="예: 2026 단독 콘서트"
                  value={form.title}
                  onChange={handleFormChange}
                  required
                />
              </label>

              <label className="field">
                <span>아티스트/작품명 *</span>
                <input
                  type="text"
                  name="artist_or_work"
                  placeholder="예: DAY6"
                  value={form.artist_or_work}
                  onChange={handleFormChange}
                  required
                />
              </label>

              <label className="field">
                <span>공연장/장소</span>
                <input
                  type="text"
                  name="venue_name"
                  placeholder="예: KSPO DOME"
                  value={form.venue_name}
                  onChange={handleFormChange}
                />
              </label>

              <label className="field">
                <span>지역</span>
                <input
                  type="text"
                  name="venue_region"
                  placeholder="예: 서울"
                  value={form.venue_region}
                  onChange={handleFormChange}
                />
              </label>

              <label className="field">
                <span>좌석 정보</span>
                <input
                  type="text"
                  name="seat_info"
                  placeholder="예: 1층 4구역 10열"
                  value={form.seat_info}
                  onChange={handleFormChange}
                />
              </label>

              <label className="field">
                <span>한줄 후기/메모</span>
                <input
                  type="text"
                  name="memo"
                  placeholder="예: 앵콜 4곡 실화냐"
                  value={form.memo}
                  onChange={handleFormChange}
                />
              </label>
            </div>

            {/* 동적 지출 내역 입력 */}
            <div className="expense-editor">
              <div className="expense-editor-header">
                <span>지출 내역</span>
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={addExpenseRow}
                >
                  + 항목 추가
                </button>
              </div>

              {expenses.map((exp, idx) => (
                <div key={idx} className="expense-row">
                  <select
                    value={exp.expense_type}
                    onChange={(e) =>
                      handleExpenseChange(idx, "expense_type", e.target.value)
                    }
                  >
                    {Object.entries(EXPENSE_LABELS).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="0"
                    placeholder="금액 (원)"
                    value={exp.amount}
                    onChange={(e) =>
                      handleExpenseChange(idx, "amount", e.target.value)
                    }
                  />
                  <input
                    type="text"
                    placeholder="상세 내용 (예: VIP석, 응원봉)"
                    value={exp.description}
                    onChange={(e) =>
                      handleExpenseChange(idx, "description", e.target.value)
                    }
                  />
                  {expenses.length > 1 && (
                    <button
                      type="button"
                      className="icon-del-btn"
                      onClick={() => removeExpenseRow(idx)}
                      title="항목 삭제"
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="form-actions">
              <button
                type="submit"
                className="primary-btn"
                disabled={submitting}
              >
                {submitting ? "저장 중..." : "기록 저장하기"}
              </button>
            </div>
          </form>
        </section>
      )}

      {loading ? (
        <p className="loading">데이터를 불러오는 중...</p>
      ) : (
        <>
          {/* 1. 연말결산 핵심 요약 카드 */}
          {summary && (
            <section className="section">
              <h2>📊 {year}년 요약</h2>
              <div className="kpi-grid">
                <div className="card">
                  <span className="card-label">총 관람/활동 횟수</span>
                  <strong className="card-value">{summary.total_count}회</strong>
                </div>
                <div className="card">
                  <span className="card-label">연간 총 지출</span>
                  <strong className="card-value">
                    {summary.total_amount.toLocaleString()}원
                  </strong>
                </div>
                <div className="card">
                  <span className="card-label">최다 관람 아티스트</span>
                  <strong className="card-value">
                    {summary.top_artists[0]
                      ? `${summary.top_artists[0].artist_or_work} (${summary.top_artists[0].count}회)`
                      : "-"}
                  </strong>
                </div>
                <div className="card">
                  <span className="card-label">최다 방문 공연장</span>
                  <strong className="card-value">
                    {summary.top_venues[0]
                      ? `${summary.top_venues[0].name} (${summary.top_venues[0].count}회)`
                      : "-"}
                  </strong>
                </div>
              </div>

              <div className="card expense-breakdown">
                <h3>지출 항목별 합계</h3>
                <div className="expense-chips">
                  {Object.entries(summary.by_expense_type).map(
                    ([type, amount]) => (
                      <div key={type} className="expense-chip">
                        <span>{EXPENSE_LABELS[type] || type}</span>
                        <strong>{amount.toLocaleString()}원</strong>
                      </div>
                    )
                  )}
                </div>
              </div>
            </section>
          )}

          {/* 2. 공연 기록 목록 */}
          <section className="section">
            <h2>🎟️ 관람 기록 ({performances.length}건)</h2>
            {performances.length === 0 ? (
              <p className="empty">해당 연도에 등록된 기록이 없습니다.</p>
            ) : (
              <div className="log-list">
                {performances.map((item) => (
                  <article key={item.id} className="card log-card">
                    <div className="log-top">
                      <span className="badge">
                        {CATEGORY_LABELS[item.category] || item.category}
                      </span>
                      <div className="log-top-right">
                        <span className="date">{item.visited_date}</span>
                        <button
                          type="button"
                          className="text-del-btn"
                          onClick={() => handleDelete(item.id, item.title)}
                        >
                          삭제
                        </button>
                      </div>
                    </div>
                    <h3>{item.title}</h3>
                    <p className="meta">
                      {item.artist_or_work}
                      {item.venue
                        ? ` · ${item.venue.name} (${item.venue.region})`
                        : ""}
                      {item.seat_info ? ` · ${item.seat_info}` : ""}
                    </p>
                    {item.memo && <p className="memo">"{item.memo}"</p>}
                    <div className="log-footer">
                      <div className="sub-expenses">
                        {item.expenses.map((exp) => (
                          <span key={exp.id} className="sub-tag">
                            {EXPENSE_LABELS[exp.expense_type] ||
                              exp.expense_type}{" "}
                            {exp.amount.toLocaleString()}원
                          </span>
                        ))}
                      </div>
                      <strong className="total-price">
                        총 {item.total_expense.toLocaleString()}원
                      </strong>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

export default App;