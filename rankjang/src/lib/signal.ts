// 브리핑-가격 연동 로직 (검수용 단일 소스)
//
// 원칙: 브리핑 호재/악재 문구와 가격 수요 변동은 반드시 이 파일의 같은 계산을 쓴다.
// - 각 요인은 impactPct(%p, 기준가 대비 수요 변동에 더해지는 값)를 가진다.
// - 호재 요인은 항상 양수, 악재 요인은 항상 음수다. 문구와 부호가 어긋날 수 없다.
// - 신호 합계 briefingSignalPct는 -6%p ~ +6%p로 제한한다.
// - 현재 수요 변동 = clamp(브리핑 신호 + 실시간 체결 조정, -20%, +20%)
// - 실시간 체결 조정(demandAdj)은 매매로 움직이며 ±20% 상한 안에서만 변한다.
// - 시뮬레이션 참여자의 매수 확률에도 신호를 반영한다: 매수확률 += 신호 × 0.025
//   (신호 +6%p면 매수 확률 +15%p, -6%p면 -15%p). 그래서 호재 우세 종목은
//   체결이 매수 쪽으로 기울고, 악재 우세 종목은 매도 쪽으로 기운다.
// - 단, 개별 체결 한 건은 확률이라 반대 방향일 수 있다. 브리핑 문구는
//   "가격이 반드시 오른다"가 아니라 "매수/매도 압력"으로 표현한다.
//
// 요인별 영향(%p):
// - 전주 대비 순위 변화: 계단당 ±0.7, 최대 ±3.5 (5계단에서 포화)
// - 1위 유지: +1.2 (배당 기대)
// - 4주 추세(2계단 이상): ±1.0
// - 4주 점수 변화(±10% 이상): 점수변화율/10, 최대 ±1.5
// - AI 합의도: (합의도 - 3.5) × 0.35  → 6곳 +0.88, 0곳 -1.23
// - 위 종목과 격차 8% 미만(역전 가능): +0.6
// - 아래 종목과 격차 8% 미만(추월 위험): -0.6 / 격차 25% 이상(안전): +0.5
// - 변동성 주당 2계단 이상: -0.5 / 0.5계단 이하이고 5위 이내: +0.4
// - 순위 유지하며 점수만 상승: +0.4

export type SignalStock = {
  rank: number; previousRank: number | null; score: number;
  history: { week: string; rank: number; score: number }[];
  consensusCount: number; mentionRate: number;
  gapAbove: number | null; gapBelow: number | null;
  momentum: number; volatility: number;
};
export type SignalFactor = { title: string; detail: string; impactPct: number };

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
export const SIGNAL_CAP_PCT = 6;

export function signalFactors(s: SignalStock): { good: SignalFactor[]; bad: SignalFactor[]; neutral: SignalFactor[] } {
  const good: SignalFactor[] = [], bad: SignalFactor[] = [], neutral: SignalFactor[] = [];
  const add = (f: SignalFactor) => (f.impactPct > 0 ? good : f.impactPct < 0 ? bad : neutral).push(f);
  const hist = s.history;
  const prev = hist.length >= 2 ? hist[hist.length - 2] : null;
  const monthAgo = hist.length >= 5 ? hist[hist.length - 5] : hist[0];

  if (s.previousRank != null) {
    const d = s.previousRank - s.rank;
    if (d !== 0) add({ title: d > 0 ? "전주 대비 순위 상승" : "전주 대비 순위 하락",
      detail: `${s.previousRank}위 → ${s.rank}위 (${Math.abs(d)}계단 ${d > 0 ? "상승" : "하락"})`,
      impactPct: clamp(d, -5, 5) * 0.7 });
    else if (s.rank === 1) add({ title: "1위 유지", detail: "전주에 이어 이번 주도 1위, 배당 대상 종목이에요", impactPct: 1.2 });
  }
  if (monthAgo && monthAgo !== hist[hist.length - 1]) {
    const rankMove = monthAgo.rank - s.rank;
    if (Math.abs(rankMove) >= 2) add({ title: rankMove > 0 ? "상승 추세" : "하락 추세",
      detail: `${monthAgo.week} ${monthAgo.rank}위에서 ${s.rank}위까지 ${rankMove > 0 ? "올랐어요" : "내려왔어요"}`,
      impactPct: rankMove > 0 ? 1.0 : -1.0 });
    const scoreMove = ((s.score - monthAgo.score) / Math.max(1, monthAgo.score)) * 100;
    if (Math.abs(scoreMove) >= 10) add({ title: scoreMove > 0 ? "점수 증가" : "점수 감소",
      detail: `4주 전 ${monthAgo.score.toFixed(1)}점 → ${s.score}점 (${scoreMove > 0 ? "+" : ""}${scoreMove.toFixed(0)}%)`,
      impactPct: clamp(scoreMove / 10, -1.5, 1.5) });
  }
  const consensusImpact = (s.consensusCount - 3.5) * 0.35;
  if (s.consensusCount >= 5) add({ title: "AI 합의도 높음", detail: `AI 서비스 6곳 중 ${s.consensusCount}곳이 언급, 언급률 ${s.mentionRate}%`, impactPct: consensusImpact });
  else if (s.consensusCount <= 2) add({ title: "AI 합의도 낮음", detail: `AI 서비스 6곳 중 ${s.consensusCount}곳만 언급, 언급률 ${s.mentionRate}%`, impactPct: consensusImpact });
  else neutral.push({ title: "AI 합의도 보통", detail: `AI 서비스 6곳 중 ${s.consensusCount}곳이 언급, 언급률 ${s.mentionRate}%`, impactPct: consensusImpact });

  if (s.gapAbove != null && s.score > 0 && s.gapAbove / s.score < 0.08)
    add({ title: "역전 가능 구간", detail: `위 종목과 점수 격차 ${s.gapAbove}점뿐이에요`, impactPct: 0.6 });
  if (s.gapBelow != null && s.score > 0 && s.gapBelow / s.score < 0.08)
    add({ title: "추월 위험 구간", detail: `아래 종목과 점수 격차 ${s.gapBelow}점뿐이에요`, impactPct: -0.6 });
  else if (s.gapBelow != null && s.score > 0 && s.gapBelow / s.score >= 0.25)
    add({ title: "아래와 격차 큼", detail: `아래 종목보다 ${s.gapBelow}점 앞서 있어요`, impactPct: 0.5 });

  if (s.volatility >= 2) add({ title: "순위 변동성 큼", detail: `주당 평균 ${s.volatility}계단씩 순위가 흔들려요`, impactPct: -0.5 });
  else if (s.volatility <= 0.5 && s.rank <= 5) add({ title: "순위 안정적", detail: `주당 평균 순위 변동 ${s.volatility}계단으로 안정적이에요`, impactPct: 0.4 });
  if (prev && s.score > prev.score && s.rank === prev.rank)
    add({ title: "점수만 상승 중", detail: `순위는 ${s.rank}위 유지, 점수는 ${prev.score.toFixed(1)} → ${s.score}점으로 올랐어요`, impactPct: 0.4 });

  const byImpact = (a: SignalFactor, b: SignalFactor) => Math.abs(b.impactPct) - Math.abs(a.impactPct);
  return { good: good.sort(byImpact), bad: bad.sort(byImpact), neutral };
}

// 브리핑 신호 합계(%p). 표시용 요인 목록을 잘라내도 합계는 전체 요인 기준이다.
export function briefingSignalPct(s: SignalStock): number {
  const { good, bad, neutral } = signalFactors(s);
  const sum = [...good, ...bad, ...neutral].reduce((t, f) => t + f.impactPct, 0);
  return Math.round(clamp(sum, -SIGNAL_CAP_PCT, SIGNAL_CAP_PCT) * 10) / 10;
}

// 시뮬레이션 체결의 매수 확률 보정: 신호 +6%p → +0.15, -6%p → -0.15
export const signalBuyBias = (s: SignalStock) => briefingSignalPct(s) * 0.025;
