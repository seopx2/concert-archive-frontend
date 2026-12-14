import { useState } from "react";
import { EXPENSE_LABELS } from "../constants/labels";

function DashboardSummary({ year, summary }) {
  const [chartMetric, setChartMetric] = useState("amount"); // "amount" | "count"

  if (!summary) return null;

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
    <section className="section report-screen">
      {/* 1. 상단 2열 핵심 KPI 카드 (2차 시안 메인 KPI) */}
      <div className="kpi-grid">
        <div className="card report-kpi-card">
          <span className="card-label">🎟️ 총 관람 횟수</span>
          <strong className="card-value">{summary.total_count}회</strong>
        </div>
        <div className="card report-kpi-card">
          <span className="card-label">💳 총 지출 금액</span>
          <strong className="card-value">
            ₩{summary.total_amount.toLocaleString()}
          </strong>
        </div>
        <div className="card report-kpi-card sub">
          <span className="card-label">1회 평균 지출</span>
          <strong className="card-value sub">
            ₩{avgAmount.toLocaleString()}
          </strong>
        </div>
        <div className="card report-kpi-card sub">
          <span className="card-label">최다 지출 월</span>
          <strong className="card-value sub">
            {peakMonth.month > 0 &&
            (peakMonth.amount > 0 || peakMonth.count > 0)
              ? `${peakMonth.month}월 (${peakMonth.count}회)`
              : "-"}
          </strong>
        </div>
      </div>

      {/* 2. 월별 추이 (1월 ~ 12월) 막대 그래프 */}
      <div className="card dashboard-block">
        <div className="block-header">
          <div>
            <h3>월별 추이 (1월 ~ 12월)</h3>
            <p className="block-sub">
              {chartMetric === "amount"
                ? "월별 소비 금액 흐름"
                : "월별 관람 횟수 흐름"}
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
                ? Math.max(Math.round((val / maxMonthValue) * 100), 10)
                : 4;

            const formattedLabel =
              val === 0
                ? ""
                : chartMetric === "amount"
                ? val >= 10000
                  ? `${Math.round(val / 10000)}만`
                  : `${Math.round(val / 1000)}천`
                : `${val}회`;

            return (
              <div
                key={m.month}
                className="month-col"
                title={`${m.month}월: ${m.count}회 / ₩${m.amount.toLocaleString()}`}
              >
                <span className="month-val">{formattedLabel}</span>
                <div className="month-bar-track">
                  <div
                    className={`month-bar-fill ${val > 0 ? "has-data" : ""}`}
                    style={{ height: `${heightPercent}%` }}
                  />
                </div>
                <span className="month-label">{m.month}월</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. 최다 관람 아티스트 TOP 3 & 최다 방문 공연장 TOP 3 */}
      <div className="ranking-grid">
        <div className="card">
          <h3 className="ranking-title">최다 관람 아티스트 TOP 3</h3>
          {summary.top_artists.length === 0 ? (
            <p className="empty">{year}년 아티스트 기록이 없습니다.</p>
          ) : (
            <ol className="ranking-list">
              {summary.top_artists.map((item, idx) => (
                <li key={item.artist_or_work} className="ranking-item">
                  <div className="ranking-left">
                    <span className={`rank-badge rank-${idx + 1}`}>
                      {idx + 1}
                    </span>
                    <span className="ranking-name">{item.artist_or_work}</span>
                  </div>
                  <strong className="ranking-count">{item.count}회</strong>
                </li>
              ))}
            </ol>
          )}
        </div>

        <div className="card">
          <h3 className="ranking-title">최다 방문 공연장 TOP 3</h3>
          {summary.top_venues.length === 0 ? (
            <p className="empty">{year}년 공연장 기록이 없습니다.</p>
          ) : (
            <ol className="ranking-list">
              {summary.top_venues.map((item, idx) => (
                <li key={item.venue_id} className="ranking-item">
                  <div className="ranking-left">
                    <span className={`rank-badge rank-${idx + 1}`}>
                      {idx + 1}
                    </span>
                    <span className="ranking-name">{item.name}</span>
                  </div>
                  <div className="ranking-right">
                    <span className="venue-item-region">{item.region}</span>
                    <strong className="ranking-count">{item.count}회</strong>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>

      {/* 4. 지출 항목별 비중 게이지 */}
      <div className="card dashboard-block report-expense-card">
        <div className="block-header">
          <div>
            <h3>지출 항목별 비중</h3>
            <p className="block-sub">티켓비 vs 교통·굿즈·식음료 소비 비율</p>
          </div>
        </div>
        <div className="expense-bars">
          {Object.entries(summary.by_expense_type).map(([type, amount]) => {
            const percent =
              summary.total_amount > 0
                ? Math.round((amount / summary.total_amount) * 100)
                : 0;
            return (
              <div key={type} className="expense-bar-row">
                <div className="expense-bar-info">
                  <span className="expense-bar-name">
                    {EXPENSE_LABELS[type] || type}
                  </span>
                  <span className="expense-bar-meta">
                    <strong>₩{amount.toLocaleString()}</strong> ({percent}%)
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
          })}
        </div>
      </div>
    </section>
  );
}

export default DashboardSummary;