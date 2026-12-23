import { Stock, weekStart } from "./market";
import { signalFactors, briefingSignalPct, SignalFactor } from "./signal";

export type Factor = SignalFactor;

// 호재/악재는 signal.ts의 같은 계산을 쓴다. 각 요인에 가격 영향(%p)이 붙어 있어
// 브리핑 문구와 가격 움직임이 어긋나지 않는다. 수요 과열/저평가는 현재 수요 기준
// 평균회귀 요인으로, 과열이면 매도 압력(-), 저평가면 매수 압력(+)으로 표시한다.
export function factors(s: Stock, demandPct: number): { good: Factor[]; bad: Factor[] } {
  const { good, bad } = signalFactors(s);
  const g = [...good], b = [...bad];
  if (demandPct >= 9) b.push({ title: "수요 과열", detail: `수요 변동 +${demandPct.toFixed(1)}%로 기준가보다 비싸게 거래 중이에요`, impactPct: -0.8 });
  else if (demandPct <= -9 && s.momentum >= 0)
    g.push({ title: "수요 저평가 구간", detail: `수요 변동 ${demandPct.toFixed(1)}%인데 순위는 버티고 있어요`, impactPct: 0.8 });
  const byImpact = (x: Factor, y: Factor) => Math.abs(y.impactPct) - Math.abs(x.impactPct);
  return { good: g.sort(byImpact).slice(0, 4), bad: b.sort(byImpact).slice(0, 4) };
}

export function briefing(s: Stock, demandPct: number): { headline: string; body: string[]; signalPct: number } {
  const { good, bad } = factors(s, demandPct);
  const signalPct = briefingSignalPct(s);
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
  // 신호와 가격 연동을 문구로 명시: 부호가 곧 압력 방향이다.
  const pressure = signalPct > 0.3 ? "매수 압력이 우세해요" : signalPct < -0.3 ? "매도 압력이 우세해요" : "매수·매도 압력이 비슷해요";
  body.push(`브리핑 신호는 ${signalPct >= 0 ? "+" : ""}${signalPct.toFixed(1)}%p로 ${pressure}. 이 신호가 수요 변동에 그대로 반영돼 현재 수요 변동은 ${demandPct >= 0 ? "+" : ""}${demandPct.toFixed(1)}%예요. 다음 주 순위 발표 때 기준가가 재평가돼요.`);
  return { headline, body, signalPct };
}
