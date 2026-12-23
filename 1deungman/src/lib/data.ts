import raw from "@/data/products.json";
import { rerank } from "./engine.mjs";

export interface Quote { text: string; ai: string }
export interface Situation { key: string; label: string; need: string; question: string; answers: number; ais: number }
export interface Product {
  id: string; name: string; base: number; genrank: number | null; link?: string;
  s: Record<string, number>;
  seen: Record<string, { mentions: number; ais: number }>;
  why: Record<string, Quote[]>;
  but: Quote[];
}
export interface Group { key: string; slug: string; name: string; shopping: string; situations: Situation[]; products: Product[] }

const data = raw as unknown as { weekStart: string; generatedAt: string; groups: Group[] };
export const { weekStart, generatedAt, groups } = data;
export const findGroup = (slug: string) => groups.find((g) => g.slug === slug);
export const findProduct = (g: Group, id: string) => g.products.find((p) => p.id === id);

export interface Upset { group: Group; situation: Situation; winner: Product; favorite: Product; favoriteRank: number | null }

// 상황마다 종합 1등이 몇 등이 되는지. 첫 화면의 핵심 발견.
export const upsets: Upset[] = groups.flatMap((group) =>
  group.situations.map((situation) => {
    const list = rerank(group.products, { [situation.key]: 1 });
    const favorite = group.products[0];
    return {
      group, situation, favorite,
      winner: findProduct(group, list[0].id)!,
      favoriteRank: list.find((x) => x.id === favorite.id)?.rank ?? null,
    };
  }),
);
export const toppled = upsets.filter((u) => u.winner.id !== u.favorite.id);

export function situationRanks(g: Group, p: Product) {
  return g.situations
    .filter((s) => p.s[s.key])
    .map((s) => ({ situation: s, rank: rerank(g.products, { [s.key]: 1 }).find((x) => x.id === p.id)!.rank }))
    .sort((a, b) => a.rank - b.rank);
}
