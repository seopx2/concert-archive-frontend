import { useCallback, useEffect, useState } from "react";
import {
  deletePerformance,
  fetchAnnualSummary,
  fetchMyProfile,
  fetchPerformances,
  fetchVenues,
} from "./api/archiveApi";
import AuthScreen from "./components/AuthScreen";
import DashboardSummary from "./components/DashboardSummary";
import KoreaTourMap from "./components/KoreaTourMap";
import PerformanceForm from "./components/PerformanceForm";
import PerformanceList from "./components/PerformanceList";
import UserBar from "./components/UserBar";
import "./App.css";

function App() {
  const [authUser, setAuthUser] = useState(() => {
    const token = localStorage.getItem("access_token");
    const username = localStorage.getItem("username");
    const nickname = localStorage.getItem("nickname");
    return token && username
      ? { token, username, nickname: nickname || username }
      : null;
  });
  const [authError, setAuthError] = useState("");
  const [profile, setProfile] = useState(null);

  // 하단 4탭 상태: "home" | "log" | "report" | "my"
  const [activeTab, setActiveTab] = useState("home");

  const [year, setYear] = useState(2026);
  const [summary, setSummary] = useState(null);
  const [performances, setPerformances] = useState([]);
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // 등록 / 수정 모달 상태
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  const closeForm = useCallback(() => {
    setEditingItem(null);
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
      setActiveTab("home");
      closeForm();
      setError("");
      setAuthError(expiredMessage);
    },
    [closeForm]
  );

  const handleSessionExpired = useCallback(() => {
    handleLogout("로그인 세션이 만료되었습니다. 다시 로그인해 주세요.");
  }, [handleLogout]);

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
        handleSessionExpired();
        return;
      }
      setError(err.message || "서버 연결 중 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  }, [year, handleSessionExpired]);

  useEffect(() => {
    if (!authUser) return;
    loadDashboard();
  }, [authUser, loadDashboard]);

  function handleAuthSuccess(data) {
    localStorage.setItem("access_token", data.access_token);
    localStorage.setItem("username", data.username);
    localStorage.setItem("nickname", data.nickname);
    setAuthUser({
      token: data.access_token,
      username: data.username,
      nickname: data.nickname,
    });
  }

  function handleNicknameUpdated(newNickname) {
    localStorage.setItem("nickname", newNickname);
    setAuthUser((prev) => (prev ? { ...prev, nickname: newNickname } : prev));
    setProfile((prev) => (prev ? { ...prev, nickname: newNickname } : prev));
  }

  function handleEditClick(item) {
    setEditingItem(item);
    setError("");
    setIsFormOpen(true);
  }

  async function handleFormSaved(savedYear) {
    closeForm();
    if (savedYear !== year) {
      setYear(savedYear);
    } else {
      await loadDashboard();
    }
  }

  async function handleDelete(performanceId, title) {
    if (!window.confirm(`'${title}' 기록을 삭제할까요?`)) return;
    try {
      await deletePerformance(performanceId);
      if (editingItem?.id === performanceId) {
        closeForm();
      }
      await loadDashboard();
    } catch (err) {
      if (err.status === 401) {
        handleSessionExpired();
        return;
      }
      setError(err.message || "기록 삭제 중 오류가 발생했습니다.");
    }
  }

  if (!authUser) {
    return (
      <div className="mobile-shell">
        <AuthScreen
          authError={authError}
          onClearError={() => setAuthError("")}
          onSuccess={handleAuthSuccess}
        />
      </div>
    );
  }

  return (
    <div className="mobile-shell">
      <main className="mobile-content">
        {error && <div className="error-box">⚠️ {error}</div>}

        {loading && activeTab !== "home" ? (
          <p className="loading">데이터를 불러오는 중...</p>
        ) : (
          <>
            {activeTab === "home" && (
              <KoreaTourMap
                nickname={authUser.nickname}
                year={year}
                onYearChange={setYear}
                performances={performances}
                onOpenCreate={() => {
                  setEditingItem(null);
                  setIsFormOpen(true);
                }}
              />
            )}

            {activeTab === "log" && (
              <div className="tab-page">
                <div className="tab-page-header">
                  <h2>나의 관람 기록</h2>
                  <select
                    className="year-pill-select"
                    value={year}
                    onChange={(e) => setYear(Number(e.target.value))}
                  >
                    <option value={2026}>2026년 ▾</option>
                    <option value={2025}>2025년 ▾</option>
                  </select>
                </div>
                <PerformanceList
                  performances={performances}
                  onEdit={handleEditClick}
                  onDelete={handleDelete}
                />
              </div>
            )}

            {activeTab === "report" && (
              <div className="tab-page">
                <div className="tab-page-header">
                  <h2>{year} 관람 리포트</h2>
                  <select
                    className="year-pill-select"
                    value={year}
                    onChange={(e) => setYear(Number(e.target.value))}
                  >
                    <option value={2026}>2026년 ▾</option>
                    <option value={2025}>2025년 ▾</option>
                  </select>
                </div>
                <DashboardSummary year={year} summary={summary} />
              </div>
            )}

            {activeTab === "my" && (
              <div className="tab-page">
                <div className="tab-page-header">
                  <h2>내 정보</h2>
                </div>
                <UserBar
                  authUser={authUser}
                  profile={profile}
                  onNicknameUpdated={handleNicknameUpdated}
                  onError={setError}
                  onSessionExpired={handleSessionExpired}
                  onLogout={() => handleLogout("")}
                />
              </div>
            )}
          </>
        )}
      </main>

      {/* 기록 등록 / 수정 모달 */}
      {isFormOpen && (
        <div className="modal-backdrop" onClick={closeForm}>
          <div
            className="modal-sheet-body"
            onClick={(e) => e.stopPropagation()}
          >
            <PerformanceForm
              key={editingItem ? `edit-${editingItem.id}` : "create"}
              editingItem={editingItem}
              venues={venues}
              onSaved={handleFormSaved}
              onCancel={closeForm}
              onError={setError}
              onSessionExpired={handleSessionExpired}
            />
          </div>
        </div>
      )}

      {/* 하단 4탭 내비게이션 바 */}
      <nav className="bottom-tab-bar" aria-label="메인 메뉴">
        <button
          type="button"
          className={`tab-nav-item ${activeTab === "home" ? "active" : ""}`}
          onClick={() => setActiveTab("home")}
        >
          <span className="tab-icon">🏠</span>
          <span className="tab-label">HOME</span>
        </button>

        <button
          type="button"
          className={`tab-nav-item ${activeTab === "log" ? "active" : ""}`}
          onClick={() => setActiveTab("log")}
        >
          <span className="tab-icon">🎟️</span>
          <span className="tab-label">LOG</span>
        </button>

        <button
          type="button"
          className={`tab-nav-item ${activeTab === "report" ? "active" : ""}`}
          onClick={() => setActiveTab("report")}
        >
          <span className="tab-icon">📊</span>
          <span className="tab-label">REPORT</span>
        </button>

        <button
          type="button"
          className={`tab-nav-item ${activeTab === "my" ? "active" : ""}`}
          onClick={() => setActiveTab("my")}
        >
          <span className="tab-icon">👤</span>
          <span className="tab-label">MY</span>
        </button>
      </nav>
    </div>
  );
}

export default App;