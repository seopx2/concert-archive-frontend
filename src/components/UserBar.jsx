import { useState } from "react";
import { updateNickname } from "../api/archiveApi";

function UserBar({
  authUser,
  profile,
  onNicknameUpdated,
  onError,
  onSessionExpired,
  onLogout,
}) {
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isEditingNickname, setIsEditingNickname] = useState(false);
  const [nicknameInput, setNicknameInput] = useState("");
  const [nicknameSaving, setNicknameSaving] = useState(false);

  async function handleNicknameSubmit(e) {
    e.preventDefault();
    const trimmed = nicknameInput.trim();
    if (!trimmed) return;

    setNicknameSaving(true);
    onError("");
    try {
      const updated = await updateNickname(trimmed);
      onNicknameUpdated(updated.nickname);
      setIsEditingNickname(false);
    } catch (err) {
      if (err.status === 401) {
        onSessionExpired();
        return;
      }
      onError(err.message || "닉네임 변경 중 오류가 발생했습니다.");
    } finally {
      setNicknameSaving(false);
    }
  }

  return (
    <>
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

        <button type="button" className="text-del-btn" onClick={onLogout}>
          로그아웃
        </button>
      </div>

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
    </>
  );
}

export default UserBar;