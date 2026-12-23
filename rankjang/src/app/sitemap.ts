import type { MetadataRoute } from "next";
import { categories, generatedAt } from "@/lib/market";
import { siteUrl, categoryPath, stockPath } from "@/lib/site";

// 전용 주소 기준 sitemap: 주요 페이지 + 카테고리 20 + 종목 400.
export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date(generatedAt);
  const main = ["", "/portfolio", "/league", "/achievements", "/room", "/feed", "/guide"];
  return [
    ...main.map((p) => ({
      url: `${siteUrl}${p}`, lastModified,
      changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.6,
    })),
    ...categories.map((c) => ({
      url: `${siteUrl}${categoryPath(c.key)}`, lastModified,
      changeFrequency: "weekly" as const, priority: 0.9,
    })),
    ...categories.flatMap((c) => c.stocks.map((s) => ({
      url: `${siteUrl}${stockPath(c.key, s.slug)}`, lastModified,
      changeFrequency: "weekly" as const, priority: 0.7,
    }))),
  ];
}
