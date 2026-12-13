import { CATEGORY_LABELS, EXPENSE_LABELS } from "../constants/labels";

function PerformanceList({ performances, onEdit, onDelete }) {
  return (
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
                    onClick={() => onEdit(item)}
                  >
                    수정
                  </button>
                  <button
                    type="button"
                    className="text-del-btn"
                    onClick={() => onDelete(item.id, item.title)}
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
                      {EXPENSE_LABELS[exp.expense_type] || exp.expense_type}{" "}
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
  );
}

export default PerformanceList;