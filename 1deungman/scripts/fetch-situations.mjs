// 제품군별 종합 순위와 상황 질문의 AI 답변을 받아 .raw/에 저장한다(커밋하지 않음).
// 사용: GENRANK_API_KEY=... node scripts/fetch-situations.mjs
// 호출량: 제품군마다 순위 1건 + 질문 목록 1건, 답변은 질문 수만큼 일일 한도에서 차감된다.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const GROUPS = [
  { key: "products-home-vacuums", name: "청소기" },
  { key: "products-home-coffee-machines", name: "커피머신" },
  { key: "products-home-water-purifiers", name: "정수기" },
  { key: "products-home-air", name: "공기청정기" },
  { key: "products-electronics-tvs", name: "TV" },
  { key: "products-electronics-computers", name: "노트북" },
  { key: "products-electronics-audio", name: "이어폰" },
  { key: "products-electronics-phones", name: "휴대폰" },
  { key: "products-home-bidets", name: "비데" },
  { key: "products-health-massage", name: "안마기" },
];

const BASE = "https://www.genrank.com/api/v2";
const RAW = join(dirname(fileURLToPath(import.meta.url)), "..", ".raw");
const INTERVAL_MS = Number(process.env.FETCH_INTERVAL_MS || 6500);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(path) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    const res = await fetch(BASE + path, {
      headers: { Authorization: `Bearer ${process.env.GENRANK_API_KEY}` },
      signal: AbortSignal.timeout(60_000),
    });
    if (res.ok) { await sleep(INTERVAL_MS); return res.json(); }
    const wait = Number(res.headers.get("retry-after") || 30);
    if (![429, 503].includes(res.status) || wait > 120 || attempt === 3) throw new Error(`${res.status} ${path}`);
    console.warn(`${res.status}, ${wait}초 뒤 다시 시도: ${path}`);
    await sleep(wait * 1000);
  }
}

async function main() {
  if (!process.env.GENRANK_API_KEY) throw new Error("GENRANK_API_KEY가 없습니다.");
  mkdirSync(RAW, { recursive: true });
  const expected = process.env.EXPECTED_WEEK || null;
  // ONLY를 주면 그 제품군만 받는다(새 제품군을 시험할 때 호출량 절약).
  const only = (process.env.ONLY || "").split(",").filter(Boolean);
  for (const g of GROUPS.filter((x) => !only.length || only.includes(x.name))) {
    const rankings = await get(`/categories/${g.key}/rankings?language=ko&limit=100`);
    if (expected && rankings.week_start !== expected) throw new Error(`${g.key}: ${rankings.week_start} != ${expected}`);
    const questions = await get(`/categories/${g.key}/questions?language=ko`);
    const slugs = questions.questions.filter((q) => q.status === "active").map((q) => q.slug);
    const results = await get(`/questions/results?language=ko&slugs=${slugs.map(encodeURIComponent).join(",")}`);
    if (results.missing?.length) throw new Error(`${g.key} 누락 질문: ${results.missing.join(", ")}`);
    writeFileSync(join(RAW, `${g.key}.json`), JSON.stringify({ group: g, rankings, questions, results }));
    console.log(`${g.name}: 순위 ${rankings.rankings.length}개, 질문 ${slugs.length}개`);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((e) => { console.error(e.message); process.exit(1); });
}
