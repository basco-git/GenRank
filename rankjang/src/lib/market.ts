import data from "@/data/market.json";
import { briefingSignalPct } from "./signal";
export type Stock = (typeof data.categories)[number]["stocks"][number] & { categoryKey: string; categoryName: string };
export const market = data;
export const categories = data.categories;
export const weekStart = data.weekStart;
export const generatedAt = data.generatedAt;
export const allStocks: Stock[] = categories.flatMap((c) => c.stocks.map((s) => ({ ...s, categoryKey: c.key, categoryName: c.name })));
export const stockById = new Map(allStocks.map((s) => [s.id, s]));
export function findStock(cat: string, slug: string) {
  const c = categories.find((x) => x.key === cat);
  const s = c?.stocks.find((x) => x.slug === slug);
  return c && s ? { category: c, stock: { ...s, categoryKey: c.key, categoryName: c.name } as Stock } : null;
}
export const clampDemand = (v: number) => Math.max(-20, Math.min(20, v));
// 현재가 = 기준가 × (1 + 수요 변동). 수요 변동 = 브리핑 신호(signal.ts, ±6%p) + 실시간 체결 조정(±20% 상한).
export const demandOf = (s: Stock, adj = 0) => clampDemand(briefingSignalPct(s) + adj);
export const currentPrice = (s: Stock, adj = 0) => Math.max(10, Math.round(s.basePrice * (1 + demandOf(s, adj) / 100)));
export const fmt = (n: number) => Math.round(n).toLocaleString("ko-KR");
export const pct = (n: number) => `${n > 0 ? "+" : ""}${n.toFixed(1)}%`;
