import type { MetadataRoute } from "next";
import { generatedAt, groups } from "@/lib/data";
import { ASK } from "@/lib/family.mjs";
import { productPath, siteUrl, situationPath } from "@/lib/site";
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["", "/how", ...Object.keys(ASK).map((g) => `/ask/${g}`), ...groups.flatMap((g) => [`/${g.slug}`, ...g.situations.map((s) => situationPath(g.slug, s.key)), ...g.products.map((p) => productPath(g.slug, p.id))])];
  return paths.map((p) => ({ url: `${siteUrl}${p}`, lastModified: new Date(generatedAt), changeFrequency: "weekly" as const }));
}
