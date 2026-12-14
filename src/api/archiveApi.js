const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api/v1";

function getAuthHeaders(extra = {}) {
  const token = localStorage.getItem("access_token");
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  };
}

async function parseErrorMessage(res, fallback) {
  try {
    const data = await res.json();
    if (typeof data?.detail === "string") {
      return data.detail;
    }
    if (Array.isArray(data?.detail) && data.detail[0]?.msg) {
      return data.detail[0].msg.replace(/^Value error,\s*/i, "");
    }
  } catch {
    // JSON 파싱 실패 시 기본 메시지 사용
  }
  return fallback;
}

function createHttpError(message, status) {
  const err = new Error(message);
  err.status = status;
  return err;
}

// --- 인증 & 닉네임 API ---

export async function signupUser({ username, password }) {
  const res = await fetch(`${API_BASE_URL}/auth/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) {
    const msg = await parseErrorMessage(res, "회원가입에 실패했습니다.");
    throw createHttpError(msg, res.status);
  }
  return res.json();
}

export async function loginUser({ username, password }) {
  const res = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) {
    const msg = await parseErrorMessage(res, "로그인에 실패했습니다.");
    throw createHttpError(msg, res.status);
  }
  return res.json();
}

export async function updateNickname(nickname) {
  const res = await fetch(`${API_BASE_URL}/auth/nickname`, {
    method: "PATCH",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ nickname }),
  });
  if (!res.ok) {
    const msg = await parseErrorMessage(res, "닉네임 변경에 실패했습니다.");
    throw createHttpError(msg, res.status);
  }
  return res.json();
}

export async function fetchMyProfile() {
  const res = await fetch(`${API_BASE_URL}/auth/me`, {
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    const msg = await parseErrorMessage(res, "내 정보를 불러오지 못했습니다.");
    throw createHttpError(msg, res.status);
  }
  return res.json();
}

// --- 공연 기록 & 통계 API ---

export async function fetchAnnualSummary(year) {
  const res = await fetch(`${API_BASE_URL}/stats/summary?year=${year}`, {
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    const msg = await parseErrorMessage(
      res,
      "연말결산 통계를 불러오지 못했습니다."
    );
    throw createHttpError(msg, res.status);
  }
  return res.json();
}

export async function fetchPerformances(year) {
  const query = year && year !== "ALL" ? `?year=${year}` : "";
  const res = await fetch(`${API_BASE_URL}/performances/${query}`, {
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    const msg = await parseErrorMessage(
      res,
      "공연 기록 목록을 불러오지 못했습니다."
    );
    throw createHttpError(msg, res.status);
  }
  return res.json();
}

export async function createPerformance(payload) {
  const res = await fetch(`${API_BASE_URL}/performances/`, {
    method: "POST",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const msg = await parseErrorMessage(
      res,
      "공연 기록 등록에 실패했습니다."
    );
    throw createHttpError(msg, res.status);
  }
  return res.json();
}

export async function updatePerformance(performanceId, payload) {
  const res = await fetch(`${API_BASE_URL}/performances/${performanceId}`, {
    method: "PATCH",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const msg = await parseErrorMessage(
      res,
      "공연 기록 수정에 실패했습니다."
    );
    throw createHttpError(msg, res.status);
  }
  return res.json();
}

export async function deletePerformance(performanceId) {
  const res = await fetch(`${API_BASE_URL}/performances/${performanceId}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    const msg = await parseErrorMessage(
      res,
      "공연 기록 삭제에 실패했습니다."
    );
    throw createHttpError(msg, res.status);
  }
}

export async function parseTicketText(rawText) {
  const res = await fetch(`${API_BASE_URL}/performances/parse-ticket`, {
    method: "POST",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ raw_text: rawText }),
  });
  if (!res.ok) {
    const msg = await parseErrorMessage(
      res,
      "티켓 텍스트 분석에 실패했습니다."
    );
    throw createHttpError(msg, res.status);
  }
  return res.json();
}

export async function fetchVenues() {
  const res = await fetch(`${API_BASE_URL}/venues/`, {
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    const msg = await parseErrorMessage(
      res,
      "공연장 목록을 불러오지 못했습니다."
    );
    throw createHttpError(msg, res.status);
  }
  return res.json();
}