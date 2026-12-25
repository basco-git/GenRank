export type Weights = Record<string, number>;
export interface Rankable { id: string; base: number; s: Record<string, number>; seen?: Record<string, { mentions: number }> }
export interface Ranked { id: string; rank: number; score: number | null; covers: number; all?: boolean }
export interface Tip { key: string; from: number; to: number; id: string; cost: number }
export const MAX_WEIGHT: number;
export function orderScore(rank: number): number;
export function situationScore(cells: { model: string; trials: number; mentions: number; rank: number }[], modelWeights: Record<string, number>): number;
export function activeKeys(weights: Weights): string[];
export function rerank(products: Rankable[], weights: Weights): Ranked[];
export function tippingPoint(products: Rankable[], weights: Weights): Tip | null;
export function encodeWeights(keys: string[], weights: Weights): string;
export function decodeWeights(keys: string[], code: unknown): Weights;

export const ANSWERS_ALSO: Record<string, string>;
export function coveredBy(product: Rankable, key: string, keys: string[]): string | null;
export function fit(product: Rankable, key: string, keys: string[]): number;
