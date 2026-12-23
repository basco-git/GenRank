// 주간 결산 계산 (연습·챌린저 공용).
//
// 판정 기준은 실제 순위 데이터만 쓴다: 보유 종목의 전주 순위(previousRank)와
// 이번 측정 주 순위(rank)를 비교한다. 새 측정 주가 아직 없으면 현재 시즌
// 기준 미리보기이고, 시즌이 바뀌면 같은 계산이 최종 결산이 된다.
// - 순위 상승: 예측 적중
// - 1위 유지(전주 1위 → 이번 주 1위): 적중 + 배당 대상(평가액 2%)
// - 순위 하락: 빗나감
// - 그 외 순위 유지·신규 진입(previousRank 없음): 판정 제외
// 적중률 = 적중 / (적중 + 빗나감). 유지·신규는 분모에 넣지 않는다.

export function verdictOf(stock) {
  if (stock.rank === 1 && stock.previousRank === 1) {
    return { kind: "dividend", label: "1위 유지 · 배당", rankChange: 0 };
  }
  if (stock.previousRank == null) {
    return { kind: "new", label: "신규 진입", rankChange: null };
  }
  const rankChange = stock.previousRank - stock.rank;
  if (rankChange > 0) return { kind: "hit", label: `적중 ▲${rankChange}`, rankChange };
  if (rankChange < 0) return { kind: "miss", label: `빗나감 ▼${-rankChange}`, rankChange };
  return { kind: "flat", label: "순위 유지", rankChange: 0 };
}

// rowsInput: [{ stock: {id,name,categoryName,rank,previousRank}, qty, avg, price }]
export function buildSettlement(rowsInput) {
  const rows = rowsInput
    .filter((r) => r && r.stock && r.qty > 0)
    .map((r) => {
      const verdict = verdictOf(r.stock);
      const value = r.price * r.qty;
      const profit = (r.price - r.avg) * r.qty;
      return {
        stock: r.stock, qty: r.qty, avg: r.avg, price: r.price, value, profit,
        profitPct: r.avg > 0 ? ((r.price - r.avg) / r.avg) * 100 : 0,
        verdict,
        dividend: verdict.kind === "dividend" ? Math.round(value * 0.02) : 0,
      };
    })
    .sort((a, b) => b.profit - a.profit);
  const count = (kind) => rows.filter((r) => r.verdict.kind === kind).length;
  const hits = count("hit") + count("dividend");
  const misses = count("miss");
  return {
    rows,
    hits,
    misses,
    flats: count("flat"),
    news: count("new"),
    dividendCount: count("dividend"),
    dividendAmount: rows.reduce((sum, r) => sum + r.dividend, 0),
    holdingsValue: rows.reduce((sum, r) => sum + r.value, 0),
    holdingsProfit: rows.reduce((sum, r) => sum + r.profit, 0),
    hitRate: hits + misses > 0 ? (hits / (hits + misses)) * 100 : null,
  };
}

const fmtNum = (n) => Math.round(n).toLocaleString("ko-KR");
const fmtPct = (n) => `${n > 0 ? "+" : ""}${n.toFixed(1)}%`;

// 공유용 텍스트 결산. 이미지 카드와 같은 실제 수치만 담는다.
export function settlementShareText({
  leagueLabel, nickname, week, leagueRank, leagueSize,
  totalValue, profitPct, settlement, dividendClaimed, url,
}) {
  const lines = [
    `[랭크장 주간 결산 카드 · ${leagueLabel} 미리보기]`,
    `${nickname} · 측정 주 ${week}`,
    leagueRank
      ? `최종 순위(미리보기) ${leagueRank}위 / ${leagueSize}명 · 총 자산 ${fmtNum(totalValue)}점 · 수익률 ${fmtPct(profitPct)}`
      : `총 자산 ${fmtNum(totalValue)}점 · 수익률 ${fmtPct(profitPct)}`,
    settlement.hitRate == null
      ? `예측 적중 판정 대상 없음 (보유 ${settlement.rows.length}종목)`
      : `예측 적중 ${settlement.hits}/${settlement.hits + settlement.misses} (${settlement.hitRate.toFixed(0)}%) · 순위 유지 ${settlement.flats} · 신규 ${settlement.news}`,
  ];
  if (settlement.dividendCount > 0) {
    lines.push(`1위 유지 배당 ${settlement.dividendCount}종목 · ${fmtNum(settlement.dividendAmount)}점 (${dividendClaimed ? "수령 완료" : "수령 가능"})`);
  }
  for (const r of settlement.rows.slice(0, 5)) {
    const prev = r.stock.previousRank == null ? "신규" : `${r.stock.previousRank}위`;
    lines.push(`- ${r.stock.name} (${r.stock.categoryName} ${prev} → ${r.stock.rank}위, ${r.verdict.label}) ${r.qty}주 · 손익 ${fmtNum(r.profit)}점 (${fmtPct(r.profitPct)})`);
  }
  if (settlement.rows.length > 5) lines.push(`- 외 ${settlement.rows.length - 5}종목`);
  lines.push("AI 추천 순위를 사고파는 모의투자 게임 · 출처: GenRank.com");
  if (url) lines.push(url);
  return lines.join("\n");
}
