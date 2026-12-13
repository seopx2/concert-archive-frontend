import { useCallback, useEffect, useState } from "react";
import Tesseract from "tesseract.js";
import {
  createPerformance,
  deletePerformance,
  fetchAnnualSummary,
  fetchMyProfile,
  fetchPerformances,
  fetchVenues,
  loginUser,
  parseTicketText,
  signupUser,
  updateNickname,
  updatePerformance,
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
  // 인증 상태 (새로고침 시에도 유지)
  const [authUser, setAuthUser] = useState(() => {
    const token = localStorage.getItem("access_token");
    const username = localStorage.getItem("username");
    const nickname = localStorage.getItem("nickname");
    return token && username
      ? { token, username, nickname: nickname || username }
      : null;
  });
  const [authMode, setAuthMode] = useState("login"); // "login" | "signup"
  const [authForm, setAuthForm] = useState({ username: "", password: "" });
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");

  // 내 정보 블록 & 닉네임 수정 상태
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [profile, setProfile] = useState(null);
  const [isEditingNickname, setIsEditingNickname] = useState(false);
  const [nicknameInput, setNicknameInput] = useState("");
  const [nicknameSaving, setNicknameSaving] = useState(false);

  // 대시보드 & 목록 상태
  const [year, setYear] = useState(2026);
  const [summary, setSummary] = useState(null);
  const [chartMetric, setChartMetric] = useState("amount"); // "amount" | "count"
  const [performances, setPerformances] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // 기록 추가 / 수정 겸용 폼 상태
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null); // null: 새 등록, number: 해당 ID 수정
  const [form, setForm] = useState(INITIAL_FORM);
  const [customCategory, setCustomCategory] = useState("");
  const [expenses, setExpenses] = useState(INITIAL_EXPENSES);
  const [submitting, setSubmitting] = useState(false);

  // 공연장 검색 드롭다운 상태
  const [venues, setVenues] = useState([]);
  const [venueDropdownOpen, setVenueDropdownOpen] = useState(false);

  // 티켓 OCR 상태
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [ocrNotes, setOcrNotes] = useState([]);

  const resetFormState = useCallback(() => {
    setEditingId(null);
    setForm(INITIAL_FORM);
    setCustomCategory("");
    setExpenses(INITIAL_EXPENSES);
    setOcrNotes([]);
    setIsFormOpen(false);
  }, []);

  const handleLogout = useCallback(
    (expiredMessage = "") => {
      localStorage.removeItem("access_token");
      localStorage.removeItem("username");
      localStorage.removeItem("nickname");
      setAuthUser(null);
      setProfile(null);
      setSummary(null);
      setPerformances([]);
      resetFormState();
      setIsProfileOpen(false);
      setIsEditingNickname(false);
      setError("");
      setAuthError(expiredMessage);
    },
    [resetFormState]
  );

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [summaryData, listData, venueList, profileData] = await Promise.all([
        fetchAnnualSummary(year),
        fetchPerformances(year),
        fetchVenues(),
        fetchMyProfile(),
      ]);
      setSummary(summaryData);
      setPerformances(listData);
      setVenues(venueList);
      setProfile(profileData);
    } catch (err) {
      if (err.status === 401) {
        handleLogout("로그인 세션이 만료되었습니다. 다시 로그인해 주세요.");
        return;
      }
      setError(err.message || "서버 연결 중 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  }, [year, handleLogout]);

  useEffect(() => {
    if (!authUser) return;
    loadDashboard();
  }, [authUser, loadDashboard]);

  async function handleAuthSubmit(e) {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError("");

    try {
      const payload = {
        username: authForm.username.trim(),
        password: authForm.password,
      };
      const data =
        authMode === "signup"
          ? await signupUser(payload)
          : await loginUser(payload);

      localStorage.setItem("access_token", data.access_token);
      localStorage.setItem("username", data.username);
      localStorage.setItem("nickname", data.nickname);

      setAuthUser({
        token: data.access_token,
        username: data.username,
        nickname: data.nickname,
      });
      setAuthForm({ username: "", password: "" });
    } catch (err) {
      setAuthError(err.message || "인증 처리 중 오류가 발생했습니다.");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleNicknameSubmit(e) {
    e.preventDefault();
    const trimmed = nicknameInput.trim();
    if (!trimmed) return;

    setNicknameSaving(true);
    setError("");
    try {
      const updated = await updateNickname(trimmed);
      localStorage.setItem("nickname", updated.nickname);
      setAuthUser((prev) =>
        prev ? { ...prev, nickname: updated.nickname } : prev
      );
      setProfile((prev) =>
        prev ? { ...prev, nickname: updated.nickname } : prev
      );
      setIsEditingNickname(false);
    } catch (err) {
      if (err.status === 401) {
        handleLogout("로그인 세션이 만료되었습니다. 다시 로그인해 주세요.");
        return;
      }
      setError(err.message || "닉네임 변경 중 오류가 발생했습니다.");
    } finally {
      setNicknameSaving(false);
    }
  }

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

  function handleEditClick(item) {
    const isPresetCategory = Object.prototype.hasOwnProperty.call(
      CATEGORY_LABELS,
      item.category
    );

    setEditingId(item.id);
    setForm({
      category: isPresetCategory ? item.category : "OTHER",
      title: item.title || "",
      artist_or_work: item.artist_or_work || "",
      visited_date: item.visited_date || INITIAL_FORM.visited_date,
      venue_name: item.venue?.name || "",
      venue_region: item.venue?.region || "서울",
      seat_info: item.seat_info || "",
      memo: item.memo || "",
    });
    setCustomCategory(isPresetCategory ? "" : item.category);
    setExpenses(
      item.expenses && item.expenses.length > 0
        ? item.expenses.map((exp) => ({
            expense_type: exp.expense_type,
            amount: String(exp.amount),
            description: exp.description || "",
          }))
        : INITIAL_EXPENSES
    );
    setOcrNotes([]);
    setError("");
    setIsFormOpen(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleTicketUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setEditingId(null);
    setForm(INITIAL_FORM);
    setCustomCategory("");
    setExpenses(INITIAL_EXPENSES);
    setOcrLoading(true);
    setOcrProgress(0);
    setOcrNotes([]);
    setError("");

    try {
      const {
        data: { text },
      } = await Tesseract.recognize(file, "kor+eng", {
        logger: (m) => {
          if (m.status === "recognizing text") {
            setOcrProgress(Math.round(m.progress * 100));
          }
        },
      });

      if (!text || !text.trim()) {
        throw new Error(
          "이미지에서 텍스트를 읽지 못했습니다. 직접 입력해 주세요."
        );
      }

      const parsed = await parseTicketText(text);

      setForm({
        category: parsed.category || "CONCERT",
        title: parsed.title || "",
        artist_or_work: parsed.artist_or_work || "",
        visited_date: parsed.visited_date || INITIAL_FORM.visited_date,
        venue_name: parsed.venue_name || "",
        venue_region: parsed.venue_region || "서울",
        seat_info: parsed.seat_info || "",
        memo: "",
      });

      if (parsed.ticket_amount !== null && parsed.ticket_amount !== undefined) {
        setExpenses([
          {
            expense_type: "TICKET",
            amount: String(parsed.ticket_amount),
            description: "티켓 예매",
          },
        ]);
      } else {
        setExpenses([{ expense_type: "TICKET", amount: "", description: "" }]);
      }

      setOcrNotes(parsed.confidence_notes || []);
    } catch (err) {
      setError(err.message || "티켓 이미지 인식 중 오류가 발생했습니다.");
    } finally {
      setOcrLoading(false);
      e.target.value = "";
    }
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

      const resolvedCategory =
        form.category === "OTHER"
          ? customCategory.trim() || "기타"
          : form.category;

      const payload = {
        category: resolvedCategory,
        title: form.title.trim(),
        artist_or_work: form.artist_or_work.trim() || null,
        visited_date: form.visited_date,
        venue_name: form.venue_name.trim() || null,
        venue_region: form.venue_region.trim() || "서울",
        seat_info: form.seat_info.trim() || null,
        memo: form.memo.trim() || null,
        expenses: validExpenses,
      };

      if (editingId !== null) {
        await updatePerformance(editingId, payload);
      } else {
        await createPerformance(payload);
      }

      const savedYear = Number(form.visited_date.slice(0, 4));
      resetFormState();

      if (savedYear !== year) {
        setYear(savedYear);
      } else {
        await loadDashboard();
      }
    } catch (err) {
      if (err.status === 401) {
        handleLogout("로그인 세션이 만료되었습니다. 다시 로그인해 주세요.");
        return;
      }
      setError(err.message || "기록 저장 중 오류가 발생했습니다.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(performanceId, title) {
    if (!window.confirm(`'${title}' 기록을 삭제할까요?`)) return;
    try {
      await deletePerformance(performanceId);
      if (editingId === performanceId) {
        resetFormState();
      }
      await loadDashboard();
    } catch (err) {
      if (err.status === 401) {
        handleLogout("로그인 세션이 만료되었습니다. 다시 로그인해 주세요.");
        return;
      }
      setError(err.message || "기록 삭제 중 오류가 발생했습니다.");
    }
  }

  const filteredVenues = venues.filter((v) => {
    const keyword = form.venue_name.trim().toLowerCase().replace(/\s+/g, "");
    if (!keyword) return true;
    return v.name.toLowerCase().replace(/\s+/g, "").includes(keyword);
  });

  function handleSelectVenue(venue) {
    setForm((prev) => ({
      ...prev,
      venue_name: venue.name,
      venue_region: venue.region || prev.venue_region,
    }));
    setVenueDropdownOpen(false);
  }

  // 비로그인 상태: 로그인 / 회원가입 화면 렌더링
  if (!authUser) {
    return (
      <div className="auth-wrapper">
        <div className="card auth-card">
          <div className="auth-header">
            <h1>공연 라이프 아카이브</h1>
            <p className="subtitle">나의 관람 기록과 공연 소비 연말결산</p>
          </div>

          <div className="auth-tabs">
            <button
              type="button"
              className={`auth-tab ${authMode === "login" ? "active" : ""}`}
              onClick={() => {
                setAuthMode("login");
                setAuthError("");
              }}
            >
              로그인
            </button>
            <button
              type="button"
              className={`auth-tab ${authMode === "signup" ? "active" : ""}`}
              onClick={() => {
                setAuthMode("signup");
                setAuthError("");
              }}
            >
              회원가입
            </button>
          </div>

          {authError && <div className="error-box">⚠️ {authError}</div>}

          <form onSubmit={handleAuthSubmit} className="auth-form">
            <label className="field">
              <span>아이디</span>
              <input
                type="text"
                placeholder="아이디 입력 (2~30자)"
                value={authForm.username}
                onChange={(e) =>
                  setAuthForm((prev) => ({ ...prev, username: e.target.value }))
                }
                minLength={2}
                maxLength={30}
                required
              />
            </label>

            <label className="field">
              <span>비밀번호</span>
              <input
                type="password"
                placeholder="비밀번호 입력 (4자 이상)"
                value={authForm.password}
                onChange={(e) =>
                  setAuthForm((prev) => ({ ...prev, password: e.target.value }))
                }
                minLength={4}
                maxLength={100}
                required
              />
            </label>

            {authMode === "signup" && (
              <p className="auth-notice">
                이메일·연락처 등 개인정보 없이 아이디와 비밀번호만으로 가입되며,
                입력한 아이디가 기본 닉네임으로 설정됩니다. (닉네임은 가입 후
                자유롭게 변경 가능)
              </p>
            )}

            <button
              type="submit"
              className="primary-btn auth-submit-btn"
              disabled={authLoading}
            >
              {authLoading
                ? "처리 중..."
                : authMode === "signup"
                ? "가입하고 시작하기"
                : "로그인"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // 로그인 상태: 대시보드 및 기록 관리 화면
  return (
    <div className="container">
      {/* 상단 사용자 계정 바 */}
      <div className="user-bar">
        <div className="user-info">
          <span className="user-nickname">
            <strong>{authUser.nickname}</strong>님의 아카이브
          </span>
          <button
            type="button"
            className="link-btn"
            onClick={() => {
              setIsProfileOpen((prev) => !prev);
              setIsEditingNickname(false);
            }}
          >
            {isProfileOpen ? "내 정보 닫기" : "내 정보"}
          </button>
        </div>

        <button
          type="button"
          className="text-del-btn"
          onClick={() => handleLogout("")}
        >
          로그아웃
        </button>
      </div>

      {/* 내 정보 카드 블록 */}
      {isProfileOpen && (
        <section className="card profile-card">
          <div className="profile-header">
            <h3>👤 내 계정 정보</h3>
          </div>
          <div className="profile-grid">
            <div className="profile-item">
              <span className="profile-label">아이디</span>
              <strong className="profile-value">
                {profile?.username || authUser.username}
              </strong>
            </div>

            <div className="profile-item">
              <span className="profile-label">현재 닉네임</span>
              {isEditingNickname ? (
                <form
                  onSubmit={handleNicknameSubmit}
                  className="nickname-edit-form"
                >
                  <input
                    type="text"
                    value={nicknameInput}
                    onChange={(e) => setNicknameInput(e.target.value)}
                    maxLength={30}
                    placeholder="새 닉네임 입력"
                    autoFocus
                    required
                  />
                  <div className="nickname-edit-actions">
                    <button
                      type="submit"
                      className="secondary-btn"
                      disabled={nicknameSaving}
                    >
                      {nicknameSaving ? "저장 중..." : "저장"}
                    </button>
                    <button
                      type="button"
                      className="nickname-cancel-btn"
                      aria-label="닉네임 변경 취소"
                      title="취소"
                      onClick={() => setIsEditingNickname(false)}
                    >
                      ✕
                    </button>
                  </div>
                </form>
              ) : (
                <div className="profile-nickname-row">
                  <strong className="profile-value">{authUser.nickname}</strong>
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() => {
                      setNicknameInput(authUser.nickname);
                      setIsEditingNickname(true);
                    }}
                  >
                    변경
                  </button>
                </div>
              )}
            </div>

            <div className="profile-item">
              <span className="profile-label">가입일</span>
              <strong className="profile-value">
                {profile?.created_at
                  ? new Date(profile.created_at).toLocaleDateString("ko-KR", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })
                  : "-"}
              </strong>
            </div>
          </div>
        </section>
      )}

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
            onClick={() => {
              if (isFormOpen) {
                resetFormState();
              } else {
                setEditingId(null);
                setForm(INITIAL_FORM);
                setCustomCategory("");
                setExpenses(INITIAL_EXPENSES);
                setOcrNotes([]);
                setIsFormOpen(true);
              }
            }}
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

      {/* 공연 기록 등록 / 수정 폼 */}
      {isFormOpen && (
        <section className="card form-card">
          <h2>
            {editingId !== null
              ? "관람/활동 기록 수정"
              : "새 관람/활동 기록 추가"}
          </h2>

          {/* 티켓 스크린샷 OCR 자동 채우기 박스 (새 등록 시에만 노출) */}
          {editingId === null && (
            <div className="ocr-box">
              <div className="ocr-box-top">
                <div>
                  <strong>🎟️ 티켓 스크린샷으로 자동 채우기</strong>
                  <p className="ocr-hint">
                    예매 내역 캡처를 올리면 공연명·날짜·좌석·결제금액 초안을
                    자동으로 채워줍니다. (예매번호/개인정보는 가리고 올려주세요)
                  </p>
                </div>
                <label
                  className={`ocr-upload-btn ${ocrLoading ? "disabled" : ""}`}
                >
                  {ocrLoading ? `인식 중 (${ocrProgress}%)` : "캡처 선택"}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleTicketUpload}
                    disabled={ocrLoading}
                    hidden
                  />
                </label>
              </div>

              {ocrNotes.length > 0 && (
                <ul className="ocr-notes">
                  {ocrNotes.map((note, idx) => (
                    <li key={idx}>💡 {note}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="record-form">
            <div className="form-grid">
              <div className="field">
                <span>활동 유형 *</span>
                <select
                  name="category"
                  value={form.category}
                  onChange={(e) => {
                    handleFormChange(e);
                    if (e.target.value !== "OTHER") {
                      setCustomCategory("");
                    }
                  }}
                >
                  {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                  <option value="OTHER">기타 (직접 입력)</option>
                </select>

                {form.category === "OTHER" && (
                  <input
                    type="text"
                    maxLength={30}
                    placeholder="예: 팬미팅, 전시회, 무대인사"
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    required
                  />
                )}
              </div>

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
                <span>
                  아티스트/작품명{" "}
                  {form.category === "CONCERT" || form.category === "MUSICAL"
                    ? "*"
                    : "(선택)"}
                </span>
                <input
                  type="text"
                  name="artist_or_work"
                  placeholder={
                    form.category === "FESTIVAL"
                      ? "비워두거나 대표 아티스트 입력"
                      : "예: LUCY"
                  }
                  value={form.artist_or_work}
                  onChange={handleFormChange}
                  required={
                    form.category === "CONCERT" || form.category === "MUSICAL"
                  }
                />
              </label>

              <div className="field venue-autocomplete">
                <span>공연장/장소</span>
                <div className="venue-input-wrapper">
                  <input
                    type="text"
                    placeholder="예: 화정, KSPO (직접 입력 또는 선택)"
                    value={form.venue_name}
                    onFocus={() => setVenueDropdownOpen(true)}
                    onBlur={() => setVenueDropdownOpen(false)}
                    onChange={(e) => {
                      setForm({ ...form, venue_name: e.target.value });
                      setVenueDropdownOpen(true);
                    }}
                  />
                  {form.venue_name && (
                    <button
                      type="button"
                      className="venue-clear-btn"
                      aria-label="공연장 검색어 지우기"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setForm((prev) => ({ ...prev, venue_name: "" }));
                        setVenueDropdownOpen(true);
                      }}
                    >
                      ×
                    </button>
                  )}
                </div>

                {venueDropdownOpen && (
                  <ul className="venue-dropdown">
                    {filteredVenues.length > 0 ? (
                      filteredVenues.map((v) => (
                        <li
                          key={v.name}
                          className="venue-dropdown-item"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            handleSelectVenue(v);
                          }}
                        >
                          <span className="venue-item-name">{v.name}</span>
                          <span className="venue-item-region">{v.region}</span>
                        </li>
                      ))
                    ) : (
                      <li className="venue-dropdown-empty">
                        목록에 없는 공연장입니다. 입력한 이름 그대로 새 장소로
                        등록됩니다.
                      </li>
                    )}
                  </ul>
                )}
              </div>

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
              {editingId !== null && (
                <button
                  type="button"
                  className="link-btn"
                  onClick={resetFormState}
                >
                  수정 취소
                </button>
              )}
              <button
                type="submit"
                className="primary-btn"
                disabled={submitting}
              >
                {submitting
                  ? "저장 중..."
                  : editingId !== null
                  ? "수정 내용 저장하기"
                  : "기록 저장하기"}
              </button>
            </div>
          </form>
        </section>
      )}

      {loading ? (
        <p className="loading">데이터를 불러오는 중...</p>
      ) : (
        <>
          {/* 1. 연말결산 대시보드 */}
          {summary &&
            (() => {
              const avgAmount =
                summary.total_count > 0
                  ? Math.round(summary.total_amount / summary.total_count)
                  : 0;

              const peakMonth = summary.by_month.reduce(
                (best, cur) =>
                  cur.amount > best.amount ||
                  (cur.amount === best.amount && cur.count > best.count)
                    ? cur
                    : best,
                { month: 0, count: 0, amount: 0 }
              );

              const maxMonthValue = Math.max(
                ...summary.by_month.map((m) => m[chartMetric]),
                1
              );

              return (
                <section className="section">
                  <h2>📊 {year}년 연말결산 대시보드</h2>

                  {/* 핵심 지표 KPI 4종 */}
                  <div className="kpi-grid">
                    <div className="card">
                      <span className="card-label">총 관람/활동 횟수</span>
                      <strong className="card-value">
                        {summary.total_count}회
                      </strong>
                    </div>
                    <div className="card">
                      <span className="card-label">연간 총 지출</span>
                      <strong className="card-value">
                        {summary.total_amount.toLocaleString()}원
                      </strong>
                    </div>
                    <div className="card">
                      <span className="card-label">1회 평균 지출</span>
                      <strong className="card-value">
                        {avgAmount.toLocaleString()}원
                      </strong>
                    </div>
                    <div className="card">
                      <span className="card-label">최다 지출 월</span>
                      <strong className="card-value">
                        {peakMonth.month > 0 &&
                        (peakMonth.amount > 0 || peakMonth.count > 0)
                          ? `${peakMonth.month}월 (${peakMonth.count}회)`
                          : "-"}
                      </strong>
                    </div>
                  </div>

                  {/* 월별 관람·지출 추이 막대 그래프 */}
                  <div className="card dashboard-block">
                    <div className="block-header">
                      <div>
                        <h3>월별 추이 (1월 ~ 12월)</h3>
                        <p className="block-sub">
                          막대에 마우스를 올리면 해당 월의 횟수와 금액을 함께
                          볼 수 있습니다.
                        </p>
                      </div>
                      <div className="metric-toggle">
                        <button
                          type="button"
                          className={`metric-btn ${
                            chartMetric === "amount" ? "active" : ""
                          }`}
                          onClick={() => setChartMetric("amount")}
                        >
                          지출 금액
                        </button>
                        <button
                          type="button"
                          className={`metric-btn ${
                            chartMetric === "count" ? "active" : ""
                          }`}
                          onClick={() => setChartMetric("count")}
                        >
                          관람 횟수
                        </button>
                      </div>
                    </div>

                    <div className="monthly-chart">
                      {summary.by_month.map((m) => {
                        const val = m[chartMetric];
                        const heightPercent =
                          val > 0
                            ? Math.max(
                                Math.round((val / maxMonthValue) * 100),
                                8
                              )
                            : 3;

                        const formattedLabel =
                          val === 0
                            ? ""
                            : chartMetric === "amount"
                            ? val >= 10000
                              ? `${(val / 10000).toFixed(
                                  val % 10000 === 0 ? 0 : 1
                                )}만`
                              : `${val.toLocaleString()}`
                            : `${val}회`;

                        return (
                          <div
                            key={m.month}
                            className="month-col"
                            title={`${m.month}월: ${m.count}회 / ${m.amount.toLocaleString()}원`}
                          >
                            <span className="month-val">{formattedLabel}</span>
                            <div className="month-bar-track">
                              <div
                                className={`month-bar-fill ${
                                  val > 0 ? "has-data" : ""
                                }`}
                                style={{ height: `${heightPercent}%` }}
                              />
                            </div>
                            <span className="month-label">{m.month}월</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* 지출 항목별 비중 & 합계 */}
                  <div className="card dashboard-block">
                    <div className="block-header">
                      <h3>지출 항목별 비중</h3>
                      <span className="block-sub">
                        티켓비 vs 부대비용(교통·굿즈·식음료) 비율
                      </span>
                    </div>
                    <div className="expense-bars">
                      {Object.entries(summary.by_expense_type).map(
                        ([type, amount]) => {
                          const percent =
                            summary.total_amount > 0
                              ? Math.round(
                                  (amount / summary.total_amount) * 100
                                )
                              : 0;
                          return (
                            <div key={type} className="expense-bar-row">
                              <div className="expense-bar-info">
                                <span className="expense-bar-name">
                                  {EXPENSE_LABELS[type] || type}
                                </span>
                                <span className="expense-bar-meta">
                                  <strong>{amount.toLocaleString()}원</strong> (
                                  {percent}%)
                                </span>
                              </div>
                              <div className="expense-progress-track">
                                <div
                                  className="expense-progress-fill"
                                  style={{ width: `${percent}%` }}
                                />
                              </div>
                            </div>
                          );
                        }
                      )}
                    </div>
                  </div>

                  {/* 최다 관람 아티스트 & 최다 방문 공연장 TOP 3 */}
                  <div className="ranking-grid">
                    <div className="card">
                      <h3 className="ranking-title">
                        🎤 최다 관람 아티스트 TOP 3
                      </h3>
                      {summary.top_artists.length === 0 ? (
                        <p className="empty">아티스트 기록이 없습니다.</p>
                      ) : (
                        <ol className="ranking-list">
                          {summary.top_artists.map((item, idx) => (
                            <li
                              key={item.artist_or_work}
                              className="ranking-item"
                            >
                              <div className="ranking-left">
                                <span className={`rank-badge rank-${idx + 1}`}>
                                  {idx + 1}
                                </span>
                                <span className="ranking-name">
                                  {item.artist_or_work}
                                </span>
                              </div>
                              <strong className="ranking-count">
                                {item.count}회
                              </strong>
                            </li>
                          ))}
                        </ol>
                      )}
                    </div>

                    <div className="card">
                      <h3 className="ranking-title">
                        🏟️ 최다 방문 공연장 TOP 3
                      </h3>
                      {summary.top_venues.length === 0 ? (
                        <p className="empty">공연장 기록이 없습니다.</p>
                      ) : (
                        <ol className="ranking-list">
                          {summary.top_venues.map((item, idx) => (
                            <li key={item.venue_id} className="ranking-item">
                              <div className="ranking-left">
                                <span className={`rank-badge rank-${idx + 1}`}>
                                  {idx + 1}
                                </span>
                                <span className="ranking-name">
                                  {item.name}
                                </span>
                              </div>
                              <div className="ranking-right">
                                <span className="venue-item-region">
                                  {item.region}
                                </span>
                                <strong className="ranking-count">
                                  {item.count}회
                                </strong>
                              </div>
                            </li>
                          ))}
                        </ol>
                      )}
                    </div>
                  </div>
                </section>
              );
            })()}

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
                          className="text-edit-btn"
                          onClick={() => handleEditClick(item)}
                        >
                          수정
                        </button>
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
                      {[
                        item.artist_or_work,
                        item.venue
                          ? `${item.venue.name} (${item.venue.region})`
                          : null,
                        item.seat_info,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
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