"use client";
import { stockById, Stock } from "@/lib/market";
import { BadgeInput, allBadgeProgress, WEEKLY_BADGE_TRACKS, MONTHLY_BADGE_TRACKS, badgeProgress } from "@/lib/badges";
import { useGame, weekKeyOf } from "./game";

// 내 기록으로 배지 지표 계산 (연습 리그 기록 기준)
export function useBadgeInput(): BadgeInput {
  const g = useGame();
  const wk = weekKeyOf(Date.now());
  const weekTrades = g.state.myTrades.filter((t) => weekKeyOf(t.at) === wk);
  const holdingStocks = Object.keys(g.state.holdings)
    .map((id) => stockById.get(id)).filter(Boolean) as Stock[];
  return {
    weekBuys: weekTrades.filter((t) => t.side === "buy").length,
    weekTrades: weekTrades.length,
    holdings: holdingStocks.length,
    dividendClaims: g.state.dividendClaims,
    maxDemand: holdingStocks.length ? Math.max(...holdingStocks.map((s) => g.demand(s))) : 0,
    rank1Holdings: holdingStocks.filter((s) => s.rank === 1).length,
    profitPct: Math.round(g.profitPct * 10) / 10,
    totalTrades: g.state.myTrades.length,
    activeWeeks: g.state.activeWeeks.length,
  };
}

export function useBadgeProgress() {
  const input = useBadgeInput();
  return {
    input,
    weekly: WEEKLY_BADGE_TRACKS.map((t) => badgeProgress(t, input)),
    monthly: MONTHLY_BADGE_TRACKS.map((t) => badgeProgress(t, input)),
    all: allBadgeProgress(input),
  };
}
