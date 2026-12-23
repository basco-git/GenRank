import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { categories, findStock, weekStart } from "@/lib/market";
import { StockView } from "@/components/views";

export function generateStaticParams() {
  return categories.flatMap((c) => c.stocks.map((s) => ({ cat: c.key, slug: s.slug })));
}
export async function generateMetadata({ params }: { params: Promise<{ cat: string; slug: string }> }): Promise<Metadata> {
  const { cat, slug } = await params;
  const found = findStock(cat, decodeURIComponent(slug));
  if (!found) return {};
  const { category, stock } = found;
  return {
    title: `${stock.name} (${category.name} ${stock.rank}위)`,
    description: `${stock.name}은(는) ${category.name} AI 추천 순위 ${stock.rank}위, GenRank 점수 ${stock.score}점이에요. 랭크장에서 순위 추세와 AI 합의도를 보고 매매하세요. 측정 주 ${weekStart}, 출처 GenRank.com.`,
    openGraph: { title: `${stock.name} | 랭크장`, description: `${category.name} ${stock.rank}위 · ${stock.score}점 · 출처 GenRank.com` },
  };
}
export default async function StockPage({ params }: { params: Promise<{ cat: string; slug: string }> }) {
  const { cat, slug } = await params;
  const found = findStock(cat, decodeURIComponent(slug));
  if (!found) notFound();
  return <StockView s={found.stock} />;
}
