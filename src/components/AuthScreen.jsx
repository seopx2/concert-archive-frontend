import { useState } from "react";
import { loginUser, signupUser } from "../api/archiveApi";

function AuthScreen({ authError, onClearError, onSuccess }) {
  const [authMode, setAuthMode] = useState("login"); // "login" | "signup"
  const [authForm, setAuthForm] = useState({ username: "", password: "" });
  const [authLoading, setAuthLoading] = useState(false);
  const [localError, setLocalError] = useState("");
  const [showForgotHint, setShowForgotHint] = useState(false);

  const displayError = localError || authError;

  function switchMode(nextMode) {
    setAuthMode(nextMode);
    setLocalError("");
    setShowForgotHint(false);
    onClearError();
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setAuthLoading(true);
    setLocalError("");
    onClearError();

    try {
      const payload = {
        username: authForm.username.trim(),
        password: authForm.password,
      };
      const data =
        authMode === "signup"
          ? await signupUser(payload)
          : await loginUser(payload);

      setAuthForm({ username: "", password: "" });
      onSuccess(data);
    } catch (err) {
      setLocalError(err.message || "인증 처리 중 오류가 발생했습니다.");
    } finally {
      setAuthLoading(false);
    }
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-brand-top">
        <span className="auth-brand-badge">STAGE LOG</span>
        <h1>공연 라이프 아카이브</h1>
        <p className="auth-brand-sub">나의 관람 기록과 공연 소비 연말결산</p>
      </div>

      <div className="auth-card">
        {/* 로그인 / 회원가입 세그먼트 탭 */}
        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={authMode === "login"}
            className={`auth-tab ${authMode === "login" ? "active" : ""}`}
            onClick={() => switchMode("login")}
          >
            로그인
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={authMode === "signup"}
            className={`auth-tab ${authMode === "signup" ? "active" : ""}`}
            onClick={() => switchMode("signup")}
          >
            회원가입
          </button>
        </div>

        {displayError && <div className="error-box">⚠️ {displayError}</div>}

        <form onSubmit={handleSubmit} className="auth-form">
          <label className="auth-field">
            <span>아이디</span>
            <input
              type="text"
              placeholder="아이디 입력 (2~30자)"
              value={authForm.username}
              onChange={(e) =>
                setAuthForm((prev) => ({ ...prev, username: e.target.value }))
              }
              minLength={2}
              maxLength={30}
              autoComplete="username"
              required
            />
          </label>

          <label className="auth-field">
            <span>비밀번호</span>
            <input
              type="password"
              placeholder={
                authMode === "signup"
                  ? "비밀번호 입력 (8자 이상)"
                  : "비밀번호 입력"
              }
              value={authForm.password}
              onChange={(e) =>
                setAuthForm((prev) => ({ ...prev, password: e.target.value }))
              }
              minLength={authMode === "signup" ? 8 : 4}
              maxLength={100}
              autoComplete={
                authMode === "signup" ? "new-password" : "current-password"
              }
              required
            />
          </label>

          {authMode === "signup" && (
            <p className="auth-notice">
              이메일·연락처 등 개인정보 없이 아이디와 비밀번호만으로 가입되며,
              입력한 아이디가 기본 닉네임으로 설정됩니다. (닉네임은 가입 후
              자유롭게 변경 가능)
            </p>
          )}

          <button
            type="submit"
            className="auth-submit-btn"
            disabled={authLoading}
          >
            {authLoading
              ? "처리 중..."
              : authMode === "signup"
              ? "가입하고 시작하기"
              : "로그인"}
          </button>
        </form>

        {authMode === "login" && (
          <div className="auth-footer-link">
            <button
              type="button"
              className="auth-forgot-btn"
              onClick={() => setShowForgotHint((prev) => !prev)}
            >
              비밀번호를 잊으셨나요?
            </button>
            {showForgotHint && (
              <p className="auth-forgot-note">
                개인정보(이메일·연락처)를 수집하지 않는 서비스 특성상 자동
                비밀번호 찾기를 지원하지 않습니다. 새 아이디로 가입해 이용해
                주세요.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default AuthScreen;