import type { Stock } from "./market";

export type VerdictKind = "hit" | "miss" | "flat" | "new" | "dividend";
export type Verdict = { kind: VerdictKind; label: string; rankChange: number | null };
export type SettlementRow = {
  stock: Stock; qty: number; avg: number; price: number; value: number;
  profit: number; profitPct: number; verdict: Verdict; dividend: number;
};
export type Settlement = {
  rows: SettlementRow[]; hits: number; misses: number; flats: number; news: number;
  dividendCount: number; dividendAmount: number;
  holdingsValue: number; holdingsProfit: number; hitRate: number | null;
};

export function verdictOf(stock: Stock): Verdict;
export function buildSettlement(
  rowsInput: { stock: Stock; qty: number; avg: number; price: number }[],
): Settlement;
export function settlementShareText(input: {
  leagueLabel: string; nickname: string; week: string;
  leagueRank: number | null; leagueSize: number;
  totalValue: number; profitPct: number; settlement: Settlement;
  dividendClaimed: boolean; url?: string;
}): string;
