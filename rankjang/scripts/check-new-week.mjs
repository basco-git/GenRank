// GenRank /runs?language=ko 로 새 측정 주 완료 여부를 확인한다.
// 완료(completed)된 가장 최근 주의 week_start가 현재 캐시(src/data/products.json)의
// weekStart보다 뒤면 has_new=true. 새 주가 없으면 아무것도 바꾸지 않고 종료한다.
// 사용법:
//   GENRANK_API_KEY=... node scripts/check-new-week.mjs
//   node scripts/check-new-week.mjs --dry-run --fixture runs.json [--current-week 2026-12-20]
// GitHub Actions에서는 GITHUB_OUTPUT에 has_new / latest_week / current_week를 쓴다.
import { readFileSync, appendFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// /runs 응답에서 완료된 전국(national) 한국어 측정의 가장 최근 week_start를 고른다.
export function latestCompletedWeek(runs) {
  const weeks = (Array.isArray(runs) ? runs : [])
    .filter((r) => r && r.status === "completed")
    .filter((r) => !r.scope || r.scope === "national")
    .filter((r) => !r.language || r.language === "ko")
    .map((r) => r.week_start)
    .filter((w) => typeof w === "string" && DATE_RE.test(w));
  return weeks.length ? weeks.sort().at(-1) : null;
}

export function decideUpdate(currentWeek, runs) {
  const latestWeek = latestCompletedWeek(runs);
  return {
    currentWeek: currentWeek || null,
    latestWeek,
    hasNew: Boolean(latestWeek && (!currentWeek || latestWeek > currentWeek)),
  };
}

function currentCacheWeek() {
  const root = join(dirname(fileURLToPath(import.meta.url)), "..");
  const data = JSON.parse(readFileSync(join(root, "src/data/products.json"), "utf8"));
  return data.weekStart || null;
}

async function fetchRuns(key) {
  const url = "https://www.genrank.com/api/v2/runs?language=ko&weeks=4";
  const res = await fetch(url, { headers: { Authorization: `Bearer ${key}` } });
  if (!res.ok) throw new Error(`GET /runs failed: ${res.status}`);
  const body = await res.json();
  return body.runs || [];
}

async function main(argv) {
  const arg = (name) => {
    const i = argv.indexOf(name);
    return i >= 0 ? argv[i + 1] : null;
  };
  const dryRun = argv.includes("--dry-run");
  const fixture = arg("--fixture");
  const currentWeek = arg("--current-week") || currentCacheWeek();

  let runs;
  if (fixture) {
    const body = JSON.parse(readFileSync(fixture, "utf8"));
    runs = body.runs || body;
  } else {
    const key = process.env.GENRANK_API_KEY;
    if (!key) {
      console.error("GENRANK_API_KEY is not set. Cannot check /runs; nothing changed.");
      process.exit(1);
    }
    runs = await fetchRuns(key);
  }

  const result = decideUpdate(currentWeek, runs);
  console.log(JSON.stringify({ ...result, dryRun }));
  if (result.hasNew) {
    console.log(`New completed week ${result.latestWeek} (cache: ${result.currentWeek}). Update needed.`);
  } else {
    console.log(`No new completed week (latest: ${result.latestWeek}, cache: ${result.currentWeek}). Nothing to do.`);
  }
  if (!dryRun && process.env.GITHUB_OUTPUT) {
    appendFileSync(
      process.env.GITHUB_OUTPUT,
      `has_new=${result.hasNew}\nlatest_week=${result.latestWeek || ""}\ncurrent_week=${result.currentWeek || ""}\n`,
    );
  }
  if (!result.latestWeek) {
    console.error("No completed run found in /runs response.");
    process.exit(1);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch((e) => {
    console.error(e.message || e);
    process.exit(1);
  });
}
