// 성장형 배지: 칸만 채우는 배지가 아니라 씨앗 → 새싹 → 꽃 → 열매로 자란다.
// 각 배지는 지표(metric)와 4단계 기준(thresholds)을 갖고, 현재 값으로
// 도달 단계와 다음 단계까지 남은 양을 계산한다. 아직 못 딴 배지는 흐릿하게
// 보이고 진행도가 함께 표시된다.
export type BadgeMetric =
  | "weekBuys" | "weekTrades" | "holdings" | "dividendClaims" | "maxDemand"
  | "rank1Holdings" | "profitPct" | "totalTrades" | "activeWeeks";

export type BadgeTrack = {
  id: string; name: string; desc: string; metric: BadgeMetric;
  thresholds: [number, number, number, number]; unit: string;
};

export const STAGE_NAMES = ["미획득", "씨앗", "새싹", "꽃", "열매"] as const;
// 단계별 테두리 색: 동 → 은 → 금 → 다이아몬드
export const STAGE_COLORS = ["#adb5bd", "#c97b3d", "#868e96", "#e6a817", "#15aabf"] as const;

export const WEEKLY_BADGE_TRACKS: BadgeTrack[] = [
  { id: "first-buy", name: "첫 매수", desc: "이번 주 매수 횟수", metric: "weekBuys", thresholds: [1, 3, 6, 10], unit: "회" },
  { id: "active-week", name: "활발한 거래", desc: "이번 주 거래 횟수", metric: "weekTrades", thresholds: [5, 10, 20, 35], unit: "회" },
  { id: "diversify", name: "분산 투자", desc: "보유 종목 수", metric: "holdings", thresholds: [1, 3, 5, 8], unit: "종목" },
  { id: "dividend-week", name: "배당 수령", desc: "배당 수령 누적", metric: "dividendClaims", thresholds: [1, 2, 4, 7], unit: "회" },
  { id: "hot-holder", name: "급등 종목 보유", desc: "보유 종목 최고 수요 변동", metric: "maxDemand", thresholds: [5, 9, 13, 17], unit: "%" },
  { id: "rank1-holder", name: "1위 종목 보유", desc: "카테고리 1위 보유 수", metric: "rank1Holdings", thresholds: [1, 2, 4, 6], unit: "종목" },
  { id: "profit3", name: "주간 수익", desc: "누적 수익률", metric: "profitPct", thresholds: [1, 3, 6, 10], unit: "%" },
  { id: "profit10", name: "고수익 도전", desc: "누적 수익률", metric: "profitPct", thresholds: [5, 10, 18, 28], unit: "%" },
];

export const MONTHLY_BADGE_TRACKS: BadgeTrack[] = [
  { id: "profit10m", name: "누적 수익", desc: "누적 수익률", metric: "profitPct", thresholds: [3, 10, 20, 35], unit: "%" },
  { id: "profit25m", name: "대박 수익", desc: "누적 수익률", metric: "profitPct", thresholds: [10, 25, 45, 70], unit: "%" },
  { id: "trades20", name: "거래 장인", desc: "누적 거래 횟수", metric: "totalTrades", thresholds: [5, 20, 50, 100], unit: "회" },
  { id: "dividend3", name: "배당 수집가", desc: "배당 수령 누적", metric: "dividendClaims", thresholds: [1, 3, 6, 10], unit: "회" },
  { id: "holdings5", name: "포트폴리오 장인", desc: "보유 종목 수", metric: "holdings", thresholds: [2, 5, 8, 12], unit: "종목" },
  { id: "weeks2", name: "꾸준한 참여", desc: "참여한 주 수", metric: "activeWeeks", thresholds: [1, 2, 3, 4], unit: "주" },
  { id: "weeks4", name: "시즌 개근", desc: "참여한 주 수", metric: "activeWeeks", thresholds: [2, 4, 6, 8], unit: "주" },
];

export const ALL_BADGE_TRACKS = [...WEEKLY_BADGE_TRACKS, ...MONTHLY_BADGE_TRACKS];

export type BadgeInput = Record<BadgeMetric, number>;
export type BadgeProgress = {
  track: BadgeTrack; value: number; stage: number; // 0~4
  nextThreshold: number | null; remaining: number; ratio: number; // 다음 단계 진행률 0~1
};

export function badgeProgress(track: BadgeTrack, input: BadgeInput): BadgeProgress {
  const value = input[track.metric] ?? 0;
  let stage = 0;
  for (const t of track.thresholds) if (value >= t) stage += 1;
  const nextThreshold = stage < 4 ? track.thresholds[stage] : null;
  const prevThreshold = stage > 0 ? track.thresholds[stage - 1] : 0;
  const ratio = nextThreshold == null ? 1
    : Math.max(0, Math.min(1, (value - prevThreshold) / Math.max(0.0001, nextThreshold - prevThreshold)));
  return { track, value, stage, nextThreshold,
    remaining: nextThreshold == null ? 0 : Math.max(0, nextThreshold - value), ratio };
}

export const allBadgeProgress = (input: BadgeInput): BadgeProgress[] =>
  ALL_BADGE_TRACKS.map((t) => badgeProgress(t, input));

export const fmtBadgeValue = (v: number) =>
  Number.isInteger(v) ? String(v) : v.toFixed(1);
