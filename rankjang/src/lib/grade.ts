// 등급 체계: 누적 수익률과 활동으로 매기는 내 기록 기준 등급
export type Grade = { name: string; title: string; min: number; color: string; bg: string; frame: string };
export const GRADES: Grade[] = [
  { name: "다이아몬드", title: "랭크장 전설", min: 80, color: "#0b7285", bg: "#e3fafc", frame: "#15aabf" },
  { name: "플래티넘", title: "큰손", min: 60, color: "#5f3dc4", bg: "#f3f0ff", frame: "#9775fa" },
  { name: "골드", title: "고수", min: 40, color: "#8a6100", bg: "#fff3bf", frame: "#e6a817" },
  { name: "실버", title: "중수", min: 20, color: "#495057", bg: "#e9ecef", frame: "#adb5bd" },
  { name: "브론즈", title: "개미", min: 0, color: "#8c4a1d", bg: "#fbe9d9", frame: "#c97b3d" },
];

export type GradeInput = {
  profitPct: number; // 누적 수익률 %
  trades: number; // 누적 거래 횟수
  holdings: number; // 보유 종목 수
  dividendClaims: number; // 배당 수령 횟수
};

// 등급 점수 100점 만점: 수익률 최대 60 + 거래 최대 20 + 보유 종목 최대 10 + 배당 최대 10
export function gradeScore(i: GradeInput) {
  const profit = Math.min(60, Math.max(0, i.profitPct) * 4);
  const trades = Math.min(20, i.trades);
  const holdings = Math.min(10, i.holdings * 2);
  const dividend = Math.min(10, i.dividendClaims * 2);
  return { total: Math.round(profit + trades + holdings + dividend), profit: Math.round(profit), trades, holdings, dividend };
}

export function gradeFor(score: number): Grade {
  return GRADES.find((g) => score >= g.min) || GRADES[GRADES.length - 1];
}

export function nextGrade(score: number): Grade | null {
  const higher = [...GRADES].reverse().find((g) => g.min > score);
  return higher || null;
}

export const WEEKLY_BADGES = [
  { id: "first-buy", name: "첫 매수", desc: "이번 주에 처음 매수했어요" },
  { id: "active-week", name: "활발한 거래", desc: "이번 주 거래 5회 이상" },
  { id: "diversify", name: "분산 투자", desc: "3개 이상 종목 보유" },
  { id: "dividend-week", name: "배당 수령", desc: "이번 주 배당을 받았어요" },
  { id: "hot-holder", name: "급등 종목 보유", desc: "수요 변동 +9% 이상 종목 보유" },
  { id: "rank1-holder", name: "1위 종목 보유", desc: "카테고리 1위 종목 보유" },
  { id: "profit3", name: "주간 수익 +3%", desc: "누적 수익률 +3% 달성" },
  { id: "profit10", name: "주간 수익 +10%", desc: "누적 수익률 +10% 달성" },
] as const;

export const MONTHLY_BADGES = [
  { id: "profit10m", name: "누적 수익 +10%", desc: "누적 수익률 +10% 달성" },
  { id: "profit25m", name: "누적 수익 +25%", desc: "누적 수익률 +25% 달성" },
  { id: "trades20", name: "거래 20회", desc: "누적 거래 20회 이상" },
  { id: "dividend3", name: "배당 3회", desc: "배당 수령 누적 3회 이상" },
  { id: "holdings5", name: "포트폴리오 5종목", desc: "5개 이상 종목 보유" },
  { id: "weeks2", name: "2주 연속 참여", desc: "서로 다른 2주에 거래" },
  { id: "weeks4", name: "4주 연속 참여", desc: "서로 다른 4주에 거래" },
] as const;
