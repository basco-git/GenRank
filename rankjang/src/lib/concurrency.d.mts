export type StoredIdempotency = {
  action: string; stockId: string | null; side: string | null;
  qty: number | null; price: number | null; due: number | null;
  status: string; attemptId: string; week: string;
};
export type IdempotencyRequest =
  | { action: "trade"; stockId: string; side: "buy" | "sell"; qty: number }
  | { action: "dividend" };
export type IdempotencyOutcome = "none" | "duplicate" | "conflict" | "pending";
export type SqlQuery = { text: string; params: unknown[] };

export function isValidIdempotencyKey(key: unknown): key is string;
export function newIdempotencyKey(): string;
export function impactPct(qty: number): number;
export function demandBounds(signal: number): { lo: number; hi: number };
export function accumulateDemandAdj(signal: number, adj: number, delta: number): number;
export function priceFromAdj(basePrice: number, signal: number, adj: number): number;
export function classifyStoredIdempotency(
  stored: StoredIdempotency | null | undefined,
  request: IdempotencyRequest,
): IdempotencyOutcome;
export function buildTradeQueries(input: {
  userId: string; idemKey: string; attemptId: string; week: string;
  stockId: string; side: "buy" | "sell"; qty: number;
  basePrice: number; signal: number;
}): SqlQuery[];
export function buildDividendQueries(input: {
  userId: string; idemKey: string; attemptId: string; week: string;
  due: number; version: number;
}): SqlQuery[];
