// 라우트 전환 로딩 경계 본체: 무엇을 기다리는지 알리고 레이아웃 흔들림을 줄인다.
// 루트 loading.tsx는 종목·카테고리 notFound를 200(soft 404)으로 만들므로
// 로딩 경계는 홈(라우트 그룹)과 각 화면 폴더에만 둔다.
export default function StateLoading() {
  return (
    <section className="panel state-panel" aria-busy="true" aria-label="화면 불러오는 중">
      <h1>불러오는 중이에요…</h1>
      <p className="sub">순위와 시장 화면을 준비하고 있어요. 잠시만 기다려 주세요.</p>
      <div className="state-skeleton" aria-hidden="true"><span /><span /><span /></div>
    </section>
  );
}
