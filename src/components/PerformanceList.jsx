import { useEffect, useMemo, useState } from "react";
import { CATEGORY_LABELS } from "../constants/labels";

const FILTER_TABS = [
  { key: "ALL", label: "전체" },
  { key: "CONCERT", label: "콘서트" },
  { key: "FESTIVAL", label: "페스티벌" },
  { key: "MUSICAL", label: "뮤지컬" },
  { key: "OTHER", label: "기타" },
];

function formatDotDate(dateStr) {
  if (!dateStr) return "";
  return dateStr.replace(/-/g, ". ");
}

function getTitleSizeClass(title = "") {
  const len = title.trim().length;
  if (len >= 34) return "xs";
  if (len >= 24) return "sm";
  return "";
}

function PerformanceList({ performances, onEdit, onDelete }) {
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [openMenuId, setOpenMenuId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    if (openMenuId === null) return;
    const handleOutsideClick = () => setOpenMenuId(null);
    window.addEventListener("click", handleOutsideClick);
    return () => window.removeEventListener("click", handleOutsideClick);
  }, [openMenuId]);

  const filteredPerformances = useMemo(() => {
    if (selectedCategory === "ALL") return performances;
    if (selectedCategory === "OTHER") {
      return performances.filter(
        (item) =>
          item.category !== "CONCERT" &&
          item.category !== "FESTIVAL" &&
          item.category !== "MUSICAL"
      );
    }
    return performances.filter((item) => item.category === selectedCategory);
  }, [performances, selectedCategory]);

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    await onDelete(target.id, target.title, true);
  }

  return (
    <div className="log-screen">
      {/* 상단 카테고리 필터 칩 */}
      <div className="log-filter-bar" role="tablist" aria-label="공연 유형 필터">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={selectedCategory === tab.key}
            className={`log-filter-chip ${
              selectedCategory === tab.key ? "active" : ""
            }`}
            onClick={() => setSelectedCategory(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 티켓 카드 리스트 */}
      {filteredPerformances.length === 0 ? (
        <div className="log-empty-card">
          <p className="log-empty-title">해당 조건의 관람 기록이 없습니다.</p>
          <p className="log-empty-sub">
            홈 화면 우측 하단 <strong>+</strong> 버튼으로 새 기록을 남겨보세요.
          </p>
        </div>
      ) : (
        <div className="ticket-list">
          {filteredPerformances.map((item) => {
            const categoryText =
              CATEGORY_LABELS[item.category] || item.category || "기타";
            const venueName = item.venue?.name || "공연장 미지정";
            const isMenuOpen = openMenuId === item.id;

            return (
              <article key={item.id} className="ticket-card" role="button" onClick={() => onEdit(item)} tabIndex={0} onKeyDown={(e) => e.key === "Enter" && onEdit(item)}>
                {/* 왼쪽 메인 티켓 본문 */}
                <div className="ticket-main">
                  <h3
                    className={`ticket-title ${getTitleSizeClass(item.title)}`}
                  >
                    {item.title}
                  </h3>

                  <div className="ticket-info-group">
                    <p className="ticket-venue">{venueName}</p>
                    <p className="ticket-date">
                      {formatDotDate(item.visited_date)}
                    </p>
                    {item.seat_info && (
                      <p className="ticket-seat">{item.seat_info}</p>
                    )}
                  </div>

                  <div className="ticket-bottom-row">
                    <span className="ticket-cat-badge">{categoryText}</span>
                    <strong className="ticket-expense">
                      ₩{item.total_expense.toLocaleString()}
                    </strong>
                  </div>
                </div>

                {/* 가운데 점선 절취선 & 테두리 없는 반원 홈 */}
                <div className="ticket-perforation" aria-hidden="true">
                  <span className="ticket-notch top" />
                  <span className="ticket-dashed-line" />
                  <span className="ticket-notch bottom" />
                </div>

                {/* 오른쪽 스텁(Stub) 영역 */}
                <div className="ticket-stub">
                  {/* 우측 상단 세로 3점(⋮) 버튼 */}
                  <div
                    className="ticket-more-wrap"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      className="ticket-more-btn"
                      aria-label="기록 옵션 열기"
                      aria-expanded={isMenuOpen}
                      onClick={() =>
                        setOpenMenuId((prev) =>
                          prev === item.id ? null : item.id
                        )
                      }
                    >
                      ⋮
                    </button>

                    {isMenuOpen && (
                      <div className="ticket-more-menu" role="menu">
                        <button
                          type="button"
                          role="menuitem"
                          className="ticket-menu-pill"
                          onClick={() => {
                            setOpenMenuId(null);
                            onEdit(item);
                          }}
                        >
                          수정
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          className="ticket-menu-pill danger"
                          onClick={() => {
                            setOpenMenuId(null);
                            setDeleteTarget(item);
                          }}
                        >
                          삭제
                        </button>
                      </div>
                    )}
                  </div>

                  {/* 메모 배지 + 한줄 메모 */}
                  <div className="ticket-stub-memo-group">
                    <span className="ticket-memo-badge">메모</span>
                    <p
                      className={`ticket-stub-memo ${
                        item.memo ? "has-memo" : "empty-memo"
                      }`}
                      title={item.memo || ""}
                    >
                      {item.memo || "-"}
                    </p>
                  </div>

                  {/* 메모 아래 아티스트 이름 */}
                  {item.artist_or_work && (
                    <div
                      className="ticket-stub-artist"
                      title={item.artist_or_work}
                    >
                      {item.artist_or_work}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* 삭제 확인 팝업 모달 */}
      {deleteTarget && (
        <div
          className="confirm-backdrop"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="confirm-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-dialog-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id="delete-dialog-title" className="confirm-title">
              관람 기록을 삭제할까요?
            </h3>
            <p className="confirm-desc">
              <strong>{deleteTarget.title}</strong> 기록과 연결된 지출 내역이
              함께 삭제되며 복구할 수 없습니다.
            </p>
            <div className="confirm-actions">
              <button
                type="button"
                className="confirm-cancel-btn"
                onClick={() => setDeleteTarget(null)}
              >
                취소
              </button>
              <button
                type="button"
                className="confirm-delete-btn"
                onClick={handleConfirmDelete}
              >
                삭제하기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PerformanceList;