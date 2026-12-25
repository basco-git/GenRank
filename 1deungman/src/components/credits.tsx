// 다 정해지면 올라가는 엔딩 크레딧. 값은 적지 않아 화면을 찍어 보내도 된다.
export function Credits({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <section className="credits" role="status" aria-label="엔딩 크레딧">
      <div className="credits-roll">
        <h1>{title}</h1>
        <dl>{rows.map(([k, v]) => <div key={k + v}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        <p className="credits-end">제1화 끝</p>
      </div>
    </section>
  );
}
