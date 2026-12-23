import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { categories, findStock, weekStart } from "@/lib/market";
import { stockPath } from "@/lib/site";
import { StockView } from "@/components/views";

export function generateStaticParams() {
  return categories.flatMap((c) => c.stocks.map((s) => ({ cat: c.key, slug: s.slug })));
}
export async function generateMetadata({ params }: { params: Promise<{ cat: string; slug: string }> }): Promise<Metadata> {
  const { cat, slug } = await params;
  const found = findStock(cat, decodeURIComponent(slug));
  if (!found) return {};
  const { category, stock } = found;
  const title = `${stock.name} (${category.name} AI 추천 ${stock.rank}위)`;
  const description = `${stock.name}은(는) ${category.name} AI 추천 순위 ${stock.rank}위, GenRank 점수 ${stock.score}점이에요. 랭크장에서 순위 추세와 AI 합의도를 보고 매매하세요. 측정 주 ${weekStart}, 출처 GenRank.com.`;
  const canonical = stockPath(category.key, stock.slug);
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title: `${stock.name} | 랭크장`,
      description: `${category.name} AI 추천 ${stock.rank}위 · ${stock.score}점 · 측정 주 ${weekStart} · 출처 GenRank.com`,
      type: "website", locale: "ko_KR", siteName: "랭크장", url: canonical,
    },
    twitter: { card: "summary_large_image", title: `${stock.name} | 랭크장`, description },
  };
}
export default async function StockPage({ params }: { params: Promise<{ cat: string; slug: string }> }) {
  const { cat, slug } = await params;
  const found = findStock(cat, decodeURIComponent(slug));
  if (!found) notFound();
  return <StockView s={found.stock} />;
}
