import { useMemo, useState } from "react";
import { CATEGORY_LABELS } from "../constants/labels";

// 대한민국 17개 시/도 간략화 벡터 좌표 및 졸라맨 마커 위치 (viewBox: 0 0 360 460)
const KOREA_REGIONS = [
  {
    id: "서울",
    label: "서울특별시",
    pinX: 118,
    pinY: 114,
    path: "M110,108 L126,108 L128,120 L110,120 Z",
  },
  {
    id: "인천",
    label: "인천광역시",
    pinX: 86,
    pinY: 118,
    path: "M76,108 L98,108 L98,128 L76,128 Z",
  },
  {
    id: "경기",
    label: "경기도",
    pinX: 132,
    pinY: 144,
    path: "M96,86 L154,86 L162,156 L96,156 L96,128 L110,120 L128,120 L126,108 L96,108 Z",
  },
  {
    id: "강원",
    label: "강원특별자치도",
    pinX: 214,
    pinY: 116,
    path: "M154,76 L246,76 L268,162 L162,156 Z",
  },
  {
    id: "충북",
    label: "충청북도",
    pinX: 174,
    pinY: 186,
    path: "M152,156 L204,158 L196,222 L154,218 Z",
  },
  {
    id: "충남",
    label: "충청남도",
    pinX: 106,
    pinY: 196,
    path: "M76,160 L152,156 L152,226 L84,226 Z",
  },
  {
    id: "세종",
    label: "세종특별자치시",
    pinX: 134,
    pinY: 184,
    path: "M128,176 L142,176 L142,192 L128,192 Z",
  },
  {
    id: "대전",
    label: "대전광역시",
    pinX: 138,
    pinY: 212,
    path: "M130,204 L148,204 L148,220 L130,220 Z",
  },
  {
    id: "경북",
    label: "경상북도",
    pinX: 236,
    pinY: 212,
    path: "M204,158 L272,162 L274,264 L196,258 L196,222 Z",
  },
  {
    id: "대구",
    label: "대구광역시",
    pinX: 224,
    pinY: 248,
    path: "M212,238 L236,238 L236,258 L212,258 Z",
  },
  {
    id: "전북",
    label: "전북특별자치도",
    pinX: 122,
    pinY: 256,
    path: "M84,226 L166,226 L162,282 L82,282 Z",
  },
  {
    id: "전남",
    label: "전라남도",
    pinX: 112,
    pinY: 326,
    path: "M72,282 L162,282 L158,362 L68,362 Z",
  },
  {
    id: "광주",
    label: "광주광역시",
    pinX: 108,
    pinY: 306,
    path: "M98,298 L120,298 L120,316 L98,316 Z",
  },
  {
    id: "경남",
    label: "경상남도",
    pinX: 204,
    pinY: 302,
    path: "M162,258 L248,264 L242,344 L158,344 Z",
  },
  {
    id: "울산",
    label: "울산광역시",
    pinX: 264,
    pinY: 282,
    path: "M248,268 L276,268 L276,296 L248,296 Z",
  },
  {
    id: "부산",
    label: "부산광역시",
    pinX: 254,
    pinY: 318,
    path: "M238,302 L270,302 L270,332 L238,332 Z",
  },
  {
    id: "제주",
    label: "제주특별자치도",
    pinX: 106,
    pinY: 416,
    path: "M74,404 Q106,394 138,404 Q142,422 106,428 Q70,422 74,404 Z",
  },
];

// 방문 공연장 수에 따른 졸라맨 컬러
function getMarkerColor(venueCount) {
  if (venueCount >= 3) return "#1e3a5f"; // 다크 네이비 (3곳 이상)
  if (venueCount === 2) return "#4a6fa5"; // 슬레이트 블루 (2곳)
  return "#e06d53"; // 포인트 코랄 (1곳)
}

function KoreaTourMap({
  nickname,
  year,
  onYearChange,
  performances,
  onOpenCreate,
}) {
  const [selectedRegionId, setSelectedRegionId] = useState(null);

  // 시/도별 관람 기록 및 공연장 집계
  const regionStats = useMemo(() => {
    const map = {};
    performances.forEach((item) => {
      const regionKey = item.venue?.region || "서울";
      if (!map[regionKey]) {
        map[regionKey] = {
          items: [],
          venues: new Set(),
        };
      }
      map[regionKey].items.push(item);
      if (item.venue?.name) {
        map[regionKey].venues.add(item.venue.name);
      }
    });
    return map;
  }, [performances]);

  const selectedRegionInfo = selectedRegionId
    ? KOREA_REGIONS.find((r) => r.id === selectedRegionId)
    : null;
  const selectedData = selectedRegionId ? regionStats[selectedRegionId] : null;

  return (
    <div className="map-screen">
      {/* 상단 헤더 */}
      <div className="map-top-bar">
        <div className="map-title-row">
          <h2 className="map-greeting">
            <strong>{nickname}</strong>님의 발자국 👣
          </h2>
        </div>
        <select
          className="year-pill-select"
          value={year}
          onChange={(e) => {
            setSelectedRegionId(null);
            onYearChange(Number(e.target.value));
          }}
        >
          <option value={2026}>2026년 ▾</option>
          <option value={2025}>2025년 ▾</option>
        </select>
      </div>

      {/* 중앙 대한민국 SVG 지도 */}
      <div className="map-canvas-wrap">
        <svg
          viewBox="0 0 350 450"
          className="korea-svg"
          role="img"
          aria-label="대한민국 공연 투어 지도"
        >
          {/* 시/도 행정구역 폴리곤 */}
          {KOREA_REGIONS.map((region) => {
            const hasVisit = Boolean(regionStats[region.id]);
            const isSelected = selectedRegionId === region.id;
            return (
              <path
                key={region.id}
                d={region.path}
                className={`region-shape ${hasVisit ? "visited" : ""} ${
                  isSelected ? "selected" : ""
                }`}
                onClick={() => {
                  if (hasVisit) {
                    setSelectedRegionId(region.id);
                  }
                }}
              />
            );
          })}

          {/* 기록이 있는 지역 위 점프하는 졸라맨 마커 */}
          {KOREA_REGIONS.map((region, idx) => {
            const stat = regionStats[region.id];
            if (!stat) return null;

            const count = stat.items.length;
            const venueCount = stat.venues.size;
            const color = getMarkerColor(venueCount);

            return (
              <g
                key={`marker-${region.id}`}
                transform={`translate(${region.pinX}, ${region.pinY})`}
                className="stickman-marker"
                style={{ cursor: "pointer" }}
                onClick={() => setSelectedRegionId(region.id)}
              >
                {/* 바닥 그림자 */}
                <ellipse
                  cx="0"
                  cy="6"
                  rx="7"
                  ry="2.5"
                  fill="rgba(15, 23, 42, 0.18)"
                  className="stickman-shadow"
                  style={{ animationDelay: `${idx * 0.18}s` }}
                />

                {/* 점프하는 졸라맨 본체 */}
                <g
                  className="stickman-body"
                  style={{ animationDelay: `${idx * 0.18}s` }}
                >
                  {/* 머리 */}
                  <circle cx="0" cy="-19" r="4" fill={color} />
                  {/* 몸통 */}
                  <line
                    x1="0"
                    y1="-15"
                    x2="0"
                    y2="-5"
                    stroke={color}
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                  {/* 만세 양팔 */}
                  <polyline
                    points="-6,-17 0,-12 6,-17"
                    fill="none"
                    stroke={color}
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* 다리 */}
                  <polyline
                    points="-4,2 0,-5 4,2"
                    fill="none"
                    stroke={color}
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {/* 방문 횟수 배지 (×5) */}
                  <g transform="translate(8, -23)">
                    <rect
                      x="-2"
                      y="-7"
                      width={count >= 10 ? "22" : "18"}
                      height="12"
                      rx="6"
                      fill="#1e3a5f"
                    />
                    <text
                      x={count >= 10 ? "9" : "7"}
                      y="2"
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize="8"
                      fontWeight="700"
                    >
                      ×{count}
                    </text>
                  </g>
                </g>
              </g>
            );
          })}
        </svg>

        {performances.length === 0 && (
          <p className="map-empty-hint">
            우측 하단 <strong>+</strong> 버튼을 눌러 첫 공연 발자국을 남겨보세요!
          </p>
        )}

        {/* 우측 하단 + 새 기록 추가 플로팅 버튼 */}
        <button
          type="button"
          className="fab-add-btn"
          aria-label="새 공연 기록 추가"
          onClick={onOpenCreate}
        >
          +
        </button>
      </div>

      {/* 지역 클릭 시 올라오는 상세 바텀시트 */}
      {selectedRegionInfo && selectedData && (
        <div
          className="sheet-backdrop"
          onClick={() => setSelectedRegionId(null)}
        >
          <div
            className="region-bottom-sheet"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sheet-handle" />
            <div className="sheet-header">
              <div>
                <h3 className="sheet-title">
                  📍 {selectedRegionInfo.label} · 총 {selectedData.items.length}회
                  관람{" "}
                  <span className="sheet-sub">
                    (공연장 {selectedData.venues.size}곳)
                  </span>
                </h3>
              </div>
              <button
                type="button"
                className="sheet-close-btn"
                onClick={() => setSelectedRegionId(null)}
              >
                ✕
              </button>
            </div>

            <div className="sheet-list">
              {selectedData.items.map((item) => (
                <div key={item.id} className="sheet-ticket-card">
                  <div className="sheet-ticket-main">
                    <div className="sheet-ticket-title-row">
                      <strong>{item.title}</strong>
                      <span className="sheet-cat-badge">
                        {CATEGORY_LABELS[item.category] || item.category}
                      </span>
                    </div>
                    <p className="sheet-ticket-meta">
                      {item.venue?.name || "공연장 미지정"} · {item.visited_date}
                    </p>
                    <div className="sheet-ticket-bottom">
                      <span className="sheet-artist-pill">
                        {item.artist_or_work || "페스티벌/기타"}
                      </span>
                      <strong className="sheet-price">
                        ₩{item.total_expense.toLocaleString()}
                      </strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default KoreaTourMap;