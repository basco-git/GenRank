// Fetches GenRank data for the 20 categories into ../../data/*.json using GENRANK_API_KEY.
// Usage: GENRANK_API_KEY=grk_... node scripts/fetch-data.mjs && node scripts/build-data.mjs
// Without a key it exits and the app keeps using the committed cache (src/data/market.json).
// EXPECTED_WEEK=YYYY-MM-DD 를 주면 rankings의 week_start가 그 주와 다를 때 실패한다
// (주간 자동 갱신에서 옛 주 데이터로 덮어쓰는 사고 방지). 하나라도 실패하면 종료 코드 1.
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
const expectedWeek = process.env.EXPECTED_WEEK || null;
// 일반 키 한도는 분당 10회(일요일 측정일도 동일). 기본 간격 6.5초로 그 아래를 지킨다.
const intervalMs = Number(process.env.FETCH_INTERVAL_MS || 6500);
const dataDir = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "data");
mkdirSync(dataDir, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchJson(url) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${key}` } });
    if (res.ok) return res.json();
    if ((res.status === 429 || res.status === 503) && attempt < 2) {
      const wait = Math.min(Number(res.headers.get("retry-after") || 30), 120);
      console.warn(`rate limited (${res.status}), waiting ${wait}s: ${url}`);
      await sleep(wait * 1000);
      continue;
    }
    throw new Error(`${res.status} ${url}`);
  }
  throw new Error(`gave up ${url}`);
}

let failures = 0;
for (const [cat] of CATEGORIES) {
  for (const kind of ["rankings", "history", "matrix"]) {
    const url = `https://www.genrank.com/api/v2/categories/${cat}/${kind}?language=ko`;
    try {
      const body = await fetchJson(url);
      if (kind === "rankings" && expectedWeek && body.week_start !== expectedWeek) {
        throw new Error(`${cat} week_start ${body.week_start} != expected ${expectedWeek}`);
      }
      writeFileSync(join(dataDir, `${cat}-${kind}.json`), JSON.stringify(body));
      console.log("fetched", cat, kind);
    } catch (e) {
      failures++;
      console.error("FAILED", cat, kind, e.message);
    }
    await sleep(intervalMs);
  }
}
if (failures > 0) {
  console.error(`${failures} fetch(es) failed. Do not run build-data; existing cache kept.`);
  process.exit(1);
}
console.log("Done. Run: node scripts/build-data.mjs");
