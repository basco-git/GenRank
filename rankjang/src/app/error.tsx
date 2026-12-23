"use client";
// 라우트 렌더링 오류 경계: 빈 화면 대신 원인과 재시도·이동 경로를 보여준다.
import Link from "next/link";
import { useEffect } from "react";

export default function ErrorPage({ error, reset }: {
  error: Error & { digest?: string }; reset: () => void;
}) {
  useEffect(() => { console.error("rankjang route error", error); }, [error]);
  return (
    <section className="panel state-panel" role="alert" aria-label="화면 오류">
      <h1>화면을 불러오지 못했어요</h1>
      <p className="sub">일시적인 오류일 수 있어요. 기록은 지워지지 않았으니 다시 시도해 주세요.
        계속 같은 화면이 나오면 연습 시장으로 이동해 거래를 이어갈 수 있어요.</p>
      <div className="recovery-actions">
        <button className="btn" onClick={reset}>다시 시도하기</button>
        <Link className="btn ghost" href="/?market=practice">연습 시장으로 가기</Link>
        <Link className="btn ghost" href="/">첫 화면으로 가기</Link>
      </div>
    </section>
  );
}
