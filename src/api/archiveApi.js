const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api/v1";

export async function fetchAnnualSummary(year) {
  const res = await fetch(`${API_BASE_URL}/stats/summary?year=${year}`);
  if (!res.ok) {
    throw new Error("연말결산 통계를 불러오지 못했습니다.");
  }
  return res.json();
}

export async function fetchPerformances(year) {
  const query = year ? `?year=${year}` : "";
  const res = await fetch(`${API_BASE_URL}/performances/${query}`);
  if (!res.ok) {
    throw new Error("공연 기록 목록을 불러오지 못했습니다.");
  }
  return res.json();
}

export async function createPerformance(payload) {
  const res = await fetch(`${API_BASE_URL}/performances/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error("공연 기록 등록에 실패했습니다.");
  }
  return res.json();
}

export async function deletePerformance(performanceId) {
  const res = await fetch(`${API_BASE_URL}/performances/${performanceId}`, {
    method: "DELETE",
  });
  if (!res.ok) {
    throw new Error("공연 기록 삭제에 실패했습니다.");
  }
}

export async function parseTicketText(rawText) {
  const res = await fetch(`${API_BASE_URL}/performances/parse-ticket`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ raw_text: rawText }),
  });
  if (!res.ok) {
    throw new Error("티켓 텍스트 분석에 실패했습니다.");
  }
  return res.json();
}

export async function fetchVenues() {
  const res = await fetch(`${API_BASE_URL}/venues/`);
  if (!res.ok) {
    throw new Error("공연장 목록을 불러오지 못했습니다.");
  }
  return res.json();
}