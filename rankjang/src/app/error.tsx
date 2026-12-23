"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <article className="product"><h1>화면을 못 불러왔어요</h1><p>잠시 뒤 다시 시도해 주세요.</p><div className="actions"><button type="button" onClick={reset}>다시 시도</button></div></article>;
}
