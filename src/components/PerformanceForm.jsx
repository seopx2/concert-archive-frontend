import { useState } from "react";
import Tesseract from "tesseract.js";
import {
  createPerformance,
  parseTicketText,
  updatePerformance,
} from "../api/archiveApi";
import {
  CATEGORY_LABELS,
  EXPENSE_LABELS,
  INITIAL_EXPENSES,
  INITIAL_FORM,
} from "../constants/labels";

function buildInitialState(editingItem) {
  if (!editingItem) {
    return {
      form: INITIAL_FORM,
      customCategory: "",
      expenses: INITIAL_EXPENSES,
    };
  }

  const isPresetCategory = Object.prototype.hasOwnProperty.call(
    CATEGORY_LABELS,
    editingItem.category
  );

  return {
    form: {
      category: isPresetCategory ? editingItem.category : "OTHER",
      title: editingItem.title || "",
      artist_or_work: editingItem.artist_or_work || "",
      visited_date: editingItem.visited_date || INITIAL_FORM.visited_date,
      venue_name: editingItem.venue?.name || "",
      venue_region: editingItem.venue?.region || "서울",
      seat_info: editingItem.seat_info || "",
      memo: editingItem.memo || "",
    },
    customCategory: isPresetCategory ? "" : editingItem.category,
    expenses:
      editingItem.expenses && editingItem.expenses.length > 0
        ? editingItem.expenses.map((exp) => ({
            expense_type: exp.expense_type,
            amount: String(exp.amount),
            description: exp.description || "",
          }))
        : INITIAL_EXPENSES,
  };
}

function PerformanceForm({
  editingItem,
  venues,
  onSaved,
  onCancel,
  onError,
  onSessionExpired,
}) {
  const initial = buildInitialState(editingItem);
  const [form, setForm] = useState(initial.form);
  const [customCategory, setCustomCategory] = useState(initial.customCategory);
  const [expenses, setExpenses] = useState(initial.expenses);
  const [submitting, setSubmitting] = useState(false);

  const [venueDropdownOpen, setVenueDropdownOpen] = useState(false);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [ocrNotes, setOcrNotes] = useState([]);

  const isEditing = Boolean(editingItem);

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

  async function handleTicketUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setForm(INITIAL_FORM);
    setCustomCategory("");
    setExpenses(INITIAL_EXPENSES);
    setOcrLoading(true);
    setOcrProgress(0);
    setOcrNotes([]);
    onError("");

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
      onError(err.message || "티켓 이미지 인식 중 오류가 발생했습니다.");
    } finally {
      setOcrLoading(false);
      e.target.value = "";
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    onError("");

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

      if (isEditing) {
        await updatePerformance(editingItem.id, payload);
      } else {
        await createPerformance(payload);
      }

      const savedYear = Number(form.visited_date.slice(0, 4));
      await onSaved(savedYear);
    } catch (err) {
      if (err.status === 401) {
        onSessionExpired();
        return;
      }
      onError(err.message || "기록 저장 중 오류가 발생했습니다.");
    } finally {
      setSubmitting(false);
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

  return (
    <section className="card form-card">
      <h2>{isEditing ? "관람/활동 기록 수정" : "새 관람/활동 기록 추가"}</h2>

      {/* 티켓 스크린샷 OCR 자동 채우기 박스 (새 등록 시에만 노출) */}
      {!isEditing && (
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
                  setForm((prev) => ({ ...prev, venue_name: e.target.value }));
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
          {isEditing && (
            <button type="button" className="link-btn" onClick={onCancel}>
              수정 취소
            </button>
          )}
          <button type="submit" className="primary-btn" disabled={submitting}>
            {submitting
              ? "저장 중..."
              : isEditing
              ? "수정 내용 저장하기"
              : "기록 저장하기"}
          </button>
        </div>
      </form>
    </section>
  );
}

export default PerformanceForm;