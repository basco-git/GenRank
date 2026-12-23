import { categories } from "@/lib/market";
import { categoryOgImage, ogSize, ogContentType } from "@/lib/og";

export const size = ogSize;
export const contentType = ogContentType;
export const alt = "카테고리 AI 추천 순위 1위 — 랭크장";

export function generateStaticParams() {
  return categories.map((c) => ({ key: c.key }));
}

export default async function OgImage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  return categoryOgImage(key);
}
