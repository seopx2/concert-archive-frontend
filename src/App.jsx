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
import PerformanceForm from "./components/PerformanceForm";
import PerformanceList from "./components/PerformanceList";
import UserBar from "./components/UserBar";
import "./App.css";
import ColdStartNotice from "./components/ColdStartNotice";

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
  const [authError, setAuthError] = useState("");
  const [profile, setProfile] = useState(null);

  // 대시보드 & 목록 상태
  const [year, setYear] = useState(2026);
  const [summary, setSummary] = useState(null);
  const [performances, setPerformances] = useState([]);
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // 기록 추가 / 수정 폼 표시 상태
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
    window.scrollTo({ top: 0, behavior: "smooth" });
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
      <AuthScreen
        authError={authError}
        onClearError={() => setAuthError("")}
        onSuccess={handleAuthSuccess}
      />
    );
  }

  return (
    <div className="container">
      <UserBar
        authUser={authUser}
        profile={profile}
        onNicknameUpdated={handleNicknameUpdated}
        onError={setError}
        onSessionExpired={handleSessionExpired}
        onLogout={() => handleLogout("")}
      />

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
                closeForm();
              } else {
                setEditingItem(null);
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

      {isFormOpen && (
        <PerformanceForm
          key={editingItem ? `edit-${editingItem.id}` : "create"}
          editingItem={editingItem}
          venues={venues}
          onSaved={handleFormSaved}
          onCancel={closeForm}
          onError={setError}
          onSessionExpired={handleSessionExpired}
        />
      )}

      {loading ? (
        <>
          <p className="loading">데이터를 불러오는 중...</p>
          <ColdStartNotice />
        </>
      ) : (
        <>
          <DashboardSummary year={year} summary={summary} />
          <PerformanceList
            performances={performances}
            onEdit={handleEditClick}
            onDelete={handleDelete}
          />
        </>
      )}
    </div>
  );
}

export default App;