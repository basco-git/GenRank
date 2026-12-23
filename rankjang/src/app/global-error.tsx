"use client";
// 루트 레이아웃 자체가 실패했을 때의 최후 경계. html/body를 직접 그려야 한다.
export default function GlobalError({ reset }: {
  error: Error & { digest?: string }; reset: () => void;
}) {
  return (
    <html lang="ko">
      <body style={{ fontFamily: "system-ui, sans-serif", margin: 0, padding: 24, background: "#f6f5f1", color: "#17181c" }}>
        <h1>랭크장을 불러오지 못했어요</h1>
        <p>일시적인 오류일 수 있어요. 기록은 지워지지 않았으니 다시 시도해 주세요.</p>
        <p>
          <button onClick={reset} style={{ padding: "10px 18px", fontWeight: 700, cursor: "pointer" }}>다시 시도하기</button>{" "}
          <a href="/?market=practice">연습 시장으로 가기</a>
        </p>
      </body>
    </html>
  );
}
