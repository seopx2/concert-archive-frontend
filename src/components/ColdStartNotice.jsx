import { useEffect, useState } from "react";

function ColdStartNotice({ thresholdSec = 3 }) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setElapsed((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  if (elapsed < thresholdSec) return null;

  return (
    <div className="cold-start-notice" role="status" aria-live="polite">
      <span className="cold-start-spinner" aria-hidden="true" />
      <div className="cold-start-text">
        <strong>서버를 깨우는 중입니다 ({elapsed}초 경과)</strong>
        <p>
          무료 서버가 절전 모드에서 복귀할 때 첫 요청은 약 30~50초 정도 걸릴 수
          있습니다. 새로고침하지 말고 잠시만 기다려 주세요.
        </p>
      </div>
    </div>
  );
}

export default ColdStartNotice;