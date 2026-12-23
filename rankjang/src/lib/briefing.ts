import { Stock, weekStart } from "./market";

export type Factor = { title: string; detail: string };

// 실제 데이터(순위·점수·합의도·격차·수요)만으로 호재/악재 요인 산출
export function factors(s: Stock, demandPct: number): { good: Factor[]; bad: Factor[] } {
  const good: Factor[] = [], bad: Factor[] = [];
  const hist = s.history;
  const prev = hist.length >= 2 ? hist[hist.length - 2] : null;
  const monthAgo = hist.length >= 5 ? hist[hist.length - 5] : hist[0];

  if (s.previousRank != null) {
    const d = s.previousRank - s.rank;
    if (d > 0) good.push({ title: "전주 대비 순위 상승", detail: `${s.previousRank}위 → ${s.rank}위 (${d}계단 상승)` });
    else if (d < 0) bad.push({ title: "전주 대비 순위 하락", detail: `${s.previousRank}위 → ${s.rank}위 (${-d}계단 하락)` });
    else if (s.rank === 1) good.push({ title: "1위 유지", detail: "전주에 이어 이번 주도 1위, 배당 대상 종목이에요" });
  }
  if (monthAgo && monthAgo !== hist[hist.length - 1]) {
    const rankMove = monthAgo.rank - s.rank;
    if (rankMove >= 2) good.push({ title: "상승 추세", detail: `${monthAgo.week} ${monthAgo.rank}위에서 ${s.rank}위까지 올랐어요` });
    else if (rankMove <= -2) bad.push({ title: "하락 추세", detail: `${monthAgo.week} ${monthAgo.rank}위에서 ${s.rank}위로 내려왔어요` });
    const scoreMove = ((s.score - monthAgo.score) / Math.max(1, monthAgo.score)) * 100;
    if (scoreMove >= 10) good.push({ title: "점수 증가", detail: `4주 전 ${monthAgo.score.toFixed(1)}점 → ${s.score}점 (+${scoreMove.toFixed(0)}%)` });
    else if (scoreMove <= -10) bad.push({ title: "점수 감소", detail: `4주 전 ${monthAgo.score.toFixed(1)}점 → ${s.score}점 (${scoreMove.toFixed(0)}%)` });
  }
  if (s.consensusCount >= 5) good.push({ title: "AI 합의도 높음", detail: `AI 서비스 6곳 중 ${s.consensusCount}곳이 언급, 언급률 ${s.mentionRate}%` });
  else if (s.consensusCount <= 2) bad.push({ title: "AI 합의도 낮음", detail: `AI 서비스 6곳 중 ${s.consensusCount}곳만 언급, 언급률 ${s.mentionRate}%` });

  if (s.gapAbove != null && s.score > 0 && s.gapAbove / s.score < 0.08)
    good.push({ title: "역전 가능 구간", detail: `위 종목과 점수 격차 ${s.gapAbove}점뿐이에요` });
  if (s.gapBelow != null && s.score > 0 && s.gapBelow / s.score < 0.08)
    bad.push({ title: "추월 위험 구간", detail: `아래 종목과 점수 격차 ${s.gapBelow}점뿐이에요` });
  if (s.gapBelow != null && s.score > 0 && s.gapBelow / s.score >= 0.25)
    good.push({ title: "아래와 격차 큼", detail: `아래 종목보다 ${s.gapBelow}점 앞서 있어요` });

  if (demandPct >= 9) bad.push({ title: "수요 과열", detail: `수요 변동 +${demandPct.toFixed(1)}%로 기준가보다 비싸게 거래 중이에요` });
  else if (demandPct <= -9 && s.momentum >= 0)
    good.push({ title: "수요 저평가 구간", detail: `수요 변동 ${demandPct.toFixed(1)}%인데 순위는 버티고 있어요` });
  if (s.volatility >= 2) bad.push({ title: "순위 변동성 큼", detail: `주당 평균 ${s.volatility}계단씩 순위가 흔들려요` });
  else if (s.volatility <= 0.5 && s.rank <= 5) good.push({ title: "순위 안정적", detail: `주당 평균 순위 변동 ${s.volatility}계단으로 안정적이에요` });
  if (prev && s.score > prev.score && s.rank === prev.rank)
    good.push({ title: "점수만 상승 중", detail: `순위는 ${s.rank}위 유지, 점수는 ${prev.score.toFixed(1)} → ${s.score}점으로 올랐어요` });

  return { good: good.slice(0, 4), bad: bad.slice(0, 4) };
}

// 데이터 자동 생성 기사형 브리핑
export function briefing(s: Stock, demandPct: number): { headline: string; body: string[] } {
  const { good, bad } = factors(s, demandPct);
  const d = s.previousRank != null ? s.previousRank - s.rank : 0;
  let headline: string;
  if (s.rank === 1 && s.previousRank === 1) headline = `${s.name}, ${s.categoryName} 1위 굳히기… 배당 기대감`;
  else if (d >= 2) headline = `${s.name} ${d}계단 껑충, ${s.categoryName} ${s.rank}위로 상승`;
  else if (d <= -2) headline = `${s.name} ${-d}계단 하락, ${s.categoryName} ${s.rank}위`;
  else if (demandPct >= 9) headline = `${s.name} 수요 과열, 기준가 대비 +${demandPct.toFixed(1)}% 거래`;
  else if (s.gapAbove != null && s.score > 0 && s.gapAbove / s.score < 0.08)
    headline = `${s.name}, 위 종목과 ${s.gapAbove}점 차… 역전 노린다`;
  else headline = `${s.name}, ${s.categoryName} ${s.rank}위 유지… AI 합의 ${s.consensusCount}/6`;

  const body: string[] = [
    `${s.name} 종목은 ${weekStart} 측정 주 기준 ${s.categoryName} 카테고리 ${s.rank}위, GenRank 점수 ${s.score}점을 기록했어요.` +
      (s.previousRank != null && d !== 0 ? ` 전주 ${s.previousRank}위에서 ${Math.abs(d)}계단 ${d > 0 ? "올랐어요" : "내려왔어요"}.` : " 전주와 같은 순위를 유지했어요."),
    `AI 서비스 6곳 중 ${s.consensusCount}곳이 이 브랜드를 언급했고 전체 언급률은 ${s.mentionRate}%예요.` +
      (s.gapAbove != null ? ` 위 종목과 점수 격차는 ${s.gapAbove}점이고,` : "") +
      (s.gapBelow != null ? ` 아래 종목과는 ${s.gapBelow}점 차이예요.` : " 아래 종목과 차이가 커요."),
  ];
  if (good.length) body.push(`호재로는 ${good.map((f) => f.title).join(", ")}이(가) 꼽혀요.`);
  if (bad.length) body.push(`주의할 점은 ${bad.map((f) => f.title).join(", ")}이에요.`);
  body.push(`현재 수요 변동은 ${demandPct >= 0 ? "+" : ""}${demandPct.toFixed(1)}%로, 다음 주 순위 발표 때 기준가가 재평가돼요.`);
  return { headline, body };
}
