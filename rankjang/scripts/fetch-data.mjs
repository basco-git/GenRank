// Fetches GenRank data for the 20 categories into ../data/*.json using GENRANK_API_KEY.
// Usage: GENRANK_API_KEY=grk_... node scripts/fetch-data.mjs && node scripts/build-data.mjs
// Without a key it exits and the app keeps using the committed cache (src/data/market.json).
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const CATEGORIES = [
  ["software-ai", "AI 및 자동화"], ["software-social-networks", "소셜 미디어 플랫폼"],
  ["software-ecommerce", "이커머스 및 쇼핑"], ["products-fashion", "패션 및 의류"],
  ["products-beauty", "뷰티 및 퍼스널케어"], ["products-food", "식품 및 음료"],
  ["products-electronics", "전자기기 및 가젯"], ["products-vehicles", "차량 및 교통"],
  ["services-financial", "금융 서비스"], ["content-tv", "TV 및 스트리밍"],
  ["content-music", "음악 아티스트"], ["content-gaming", "게임"],
  ["content-film", "영화 및 시네마"], ["places-travel", "여행지 및 관광"],
  ["products-pets", "반려동물 용품"], ["products-health", "건강 및 웰빙 제품"],
  ["orgs-companies", "기업 및 회사"], ["places-cafes", "카페 및 베이커리"],
  ["digital-assets", "디지털 및 가상 자산"], ["services-telecom", "통신"],
];

const key = process.env.GENRANK_API_KEY;
if (!key) {
  console.error("GENRANK_API_KEY is not set. Keeping existing cache. Issue a key at https://www.genrank.com/api-key");
  process.exit(1);
}
const dataDir = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "data");
mkdirSync(dataDir, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

for (const [cat] of CATEGORIES) {
  for (const kind of ["rankings", "history", "matrix"]) {
    const url = `https://www.genrank.com/api/v2/categories/${cat}/${kind}?language=ko`;
    const res = await fetch(url, { headers: { Authorization: `Bearer ${key}` } });
    if (!res.ok) { console.error(cat, kind, res.status); continue; }
    writeFileSync(join(dataDir, `${cat}-${kind}.json`), JSON.stringify(await res.json()));
    console.log("fetched", cat, kind);
    await sleep(2200); // stay under 30 req/min
  }
}
console.log("Done. Run: node scripts/build-data.mjs");
