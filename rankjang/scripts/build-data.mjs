// Transforms cached GenRank API responses (../data/*.json) into src/data/market.json
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = join(root, "..", "data");

export const CATEGORIES = [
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

function read(name) {
  const p = join(dataDir, name);
  if (!existsSync(p)) return null;
  return JSON.parse(readFileSync(p, "utf8"));
}

// Deterministic pseudo-random in [0,1) from a string seed (demand simulation).
function seeded(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 10000) / 10000;
}

const categories = [];
let weekStart = null;

for (const [key, label] of CATEGORIES) {
  const rankings = read(`${key}-rankings.json`);
  if (!rankings) { console.warn("missing rankings", key); continue; }
  const history = read(`${key}-history.json`);
  const matrix = read(`${key}-matrix.json`);
  weekStart = rankings.week_start || weekStart;

  const top = (rankings.rankings || []).slice(0, 20);
  const topScore = top[0]?.score || 1;

  const histByEntity = new Map();
  for (const p of history?.points || []) {
    if (!histByEntity.has(p.entity_id)) histByEntity.set(p.entity_id, []);
    histByEntity.get(p.entity_id).push({ week: p.week_start, rank: p.rank, score: p.score });
  }
  const matrixById = new Map((matrix?.rows || []).map((r) => [r.id, r]));
  const surfaces = (matrix?.surfaces || []).map((s) => ({ id: s.model_id, name: s.name }));

  const stocks = top.map((r, i) => {
    const hist = (histByEntity.get(r.id) || []).sort((a, b) => a.week.localeCompare(b.week));
    const row = matrixById.get(r.id);
    const cells = surfaces.map((s) => {
      const c = row?.cells?.find((x) => x.model_id === s.id);
      return { surface: s.name, mentions: c?.mentions ?? 0, trials: c?.trials ?? 0 };
    });
    const consensusCount = cells.filter((c) => c.mentions > 0).length;
    // Base price: rank + relative score. Rank 1 ≈ 10,000pt, decays with rank and score gap.
    const basePrice = Math.max(100, Math.round(10000 * Math.pow(r.score / topScore, 0.7) / (1 + (r.rank - 1) * 0.04)));
    const ranks = hist.map((h) => h.rank);
    const momentum = ranks.length >= 2 ? ranks[Math.max(0, ranks.length - 4)] - ranks[ranks.length - 1] : 0;
    const volatility = ranks.length >= 2
      ? Math.round((ranks.slice(1).reduce((a, v, j) => a + Math.abs(v - ranks[j]), 0) / (ranks.length - 1)) * 10) / 10 : 0;
    const above = top[i - 1], below = top[i + 1];
    const demandSeed = seeded(`${key}:${r.id}:${weekStart}`);
    return {
      id: `${key}__${r.id}`,
      entityId: r.id, slug: r.slug, name: r.name, rank: r.rank,
      previousRank: r.previous_rank ?? null, score: Math.round(r.score * 10) / 10,
      basePrice,
      demandPct: Math.round((demandSeed * 24 - 12) * 10) / 10, // initial demand within ±12%
      history: hist, cells, consensusCount,
      mentionRate: row?.total?.trials ? Math.round((row.total.mentions / row.total.trials) * 1000) / 10 : 0,
      gapAbove: above ? Math.round((above.score - r.score) * 10) / 10 : null,
      gapBelow: below ? Math.round((r.score - below.score) * 10) / 10 : null,
      momentum, volatility,
      holders: 120 + Math.floor(seeded(r.id + "holders") * 4800),
      watchers: 80 + Math.floor(seeded(r.id + "watch") * 3200),
      buyRatio: 35 + Math.floor(seeded(r.id + "buy") * 45),
    };
  });

  categories.push({
    key, name: rankings.category?.name_ko || label,
    weekStart: rankings.week_start, total: rankings.total,
    genrankUrl: `https://www.genrank.com/ko-kr/c/${key}`,
    stocks,
  });
}

// 검증: 불완전한 수집 결과로 기존 캐시를 덮지 않는다.
const problems = [];
if (categories.length !== CATEGORIES.length) problems.push(`categories ${categories.length} != ${CATEGORIES.length}`);
for (const c of categories) {
  if (c.stocks.length !== 20) problems.push(`${c.key} stocks ${c.stocks.length} != 20`);
  if (c.weekStart !== weekStart) problems.push(`${c.key} weekStart ${c.weekStart} != ${weekStart}`);
}
if (!weekStart) problems.push("weekStart missing");
const expectedWeek = process.env.EXPECTED_WEEK || null;
if (expectedWeek && weekStart !== expectedWeek) problems.push(`weekStart ${weekStart} != EXPECTED_WEEK ${expectedWeek}`);
const marketPath = join(root, "src/data/market.json");
if (existsSync(marketPath) && process.env.ALLOW_SAME_WEEK !== "1") {
  const prevWeek = JSON.parse(readFileSync(marketPath, "utf8")).weekStart;
  if (prevWeek && weekStart <= prevWeek) {
    problems.push(`weekStart ${weekStart} is not newer than cache ${prevWeek} (set ALLOW_SAME_WEEK=1 to rebuild same week)`);
  }
}
if (problems.length) {
  console.error("build-data validation failed, market.json unchanged:\n- " + problems.join("\n- "));
  process.exit(1);
}

const out = { weekStart, generatedAt: new Date().toISOString(), source: "GenRank.com", categories };
writeFileSync(marketPath, JSON.stringify(out));
console.log(`market.json: ${categories.length} categories, ${categories.reduce((a, c) => a + c.stocks.length, 0)} stocks, week ${weekStart}`);
