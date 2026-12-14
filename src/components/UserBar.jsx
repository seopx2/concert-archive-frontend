import { useRef, useState } from "react";
import { updateNickname } from "../api/archiveApi";

function UserBar({
  authUser,
  profile,
  onNicknameUpdated,
  onError,
  onSessionExpired,
  onLogout,
}) {
  const storageKey = `profile_avatar_${authUser.username}`;
  const fileInputRef = useRef(null);

  const [avatarUrl, setAvatarUrl] = useState(
    () => localStorage.getItem(storageKey) || ""
  );
  const [isEditingNickname, setIsEditingNickname] = useState(false);
  const [nicknameInput, setNicknameInput] = useState("");
  const [nicknameSaving, setNicknameSaving] = useState(false);
  const [showPasswordInfo, setShowPasswordInfo] = useState(false);

  function handleAvatarChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      onError("이미지 파일만 프로필 사진으로 설정할 수 있습니다.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      try {
        localStorage.setItem(storageKey, result);
        setAvatarUrl(result);
        onError("");
      } catch {
        onError("이미지 용량이 너무 큽니다. 더 작은 사진을 선택해 주세요.");
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  }

  function handleAvatarRemove() {
    localStorage.removeItem(storageKey);
    setAvatarUrl("");
    onError("");
  }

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

  const formattedJoinDate = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString("ko-KR", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "-";

  const avatarInitial = (authUser.nickname || authUser.username || "U")
    .trim()
    .charAt(0)
    .toUpperCase();

  return (
    <section className="my-screen">
      {/* 상단 원형 프로필 아바타 + 사진 변경/삭제 */}
      <div className="my-avatar-section">
        <div className="my-avatar-wrap">
          <button
            type="button"
            className="my-avatar-circle"
            aria-label="프로필 사진 변경"
            onClick={() => fileInputRef.current?.click()}
          >
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={`${authUser.nickname} 프로필`}
                className="my-avatar-img"
              />
            ) : (
              <span className="my-avatar-initial">{avatarInitial}</span>
            )}
          </button>

          <button
            type="button"
            className="my-avatar-badge"
            aria-label="프로필 사진 선택"
            title="프로필 사진 변경"
            onClick={() => fileInputRef.current?.click()}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
              <circle cx="12" cy="13" r="4" />
            </svg>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleAvatarChange}
            hidden
          />
        </div>

        {avatarUrl && (
          <button
            type="button"
            className="my-avatar-remove-btn"
            onClick={handleAvatarRemove}
          >
            프로필 삭제
          </button>
        )}
      </div>

      {/* 닉네임 및 계정 정보 카드 */}
      <div className="card my-info-card">
        {/* 닉네임 행 */}
        <div className="my-nickname-box">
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
                  className="my-save-btn"
                  disabled={nicknameSaving}
                >
                  {nicknameSaving ? "저장 중" : "저장"}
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
            <div className="my-nickname-row">
              <strong className="my-nickname-text">{authUser.nickname}</strong>
              <button
                type="button"
                className="my-edit-pill"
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

        {/* 상세 계정 정보 목록 */}
        <div className="my-detail-list">
          <div className="my-detail-row">
            <span className="my-detail-label">ID</span>
            <strong className="my-detail-value">
              {profile?.username || authUser.username}
            </strong>
          </div>

          <div className="my-detail-row">
            <span className="my-detail-label">PASSWORD</span>
            <button
              type="button"
              className="my-password-toggle"
              onClick={() => setShowPasswordInfo((prev) => !prev)}
              title="클릭하여 비밀번호 보호 상태 확인"
            >
              {showPasswordInfo ? (
                <span className="my-password-revealed">
                  암호화 저장됨 (원문 비공개)
                </span>
              ) : (
                <span className="my-detail-value masked">••••••••</span>
              )}
            </button>
          </div>

          <div className="my-detail-row">
            <span className="my-detail-label">가입일</span>
            <span className="my-detail-value">{formattedJoinDate}</span>
          </div>
        </div>
      </div>

      {/* 하단 로그아웃 버튼 */}
      <button
        type="button"
        className="my-logout-btn"
        onClick={onLogout}
      >
        로그아웃
      </button>
    </section>
  );
}

export default UserBar;