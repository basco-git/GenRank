import type { MetadataRoute } from "next";
import { categories } from "@/lib/market";
export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  return [
    { url: base }, { url: `${base}/portfolio` }, { url: `${base}/league` }, { url: `${base}/achievements` }, { url: `${base}/room` }, { url: `${base}/feed` }, { url: `${base}/guide` },
    ...categories.map((c) => ({ url: `${base}/?cat=${c.key}` })),
    ...categories.flatMap((c) => c.stocks.map((s) => ({ url: `${base}/stock/${c.key}/${encodeURIComponent(s.slug)}` }))),
  ];
}
