// 부모님께 여쭤보는 질문의 지난 주 AI 답변을 받아 .raw/history/에 저장한다(커밋하지 않음). 되묻기를 셀 때만 쓴다.
// 사용: GENRANK_API_KEY=... GROUP=vacuum WEEKS=8 node scripts/fetch-history.mjs
// 한 주, 한 질문이 1건이다. 배포된 앱과 하루 한도(100건)를 나눠 쓰므로 KEEP건이 남으면 멈춘다.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { ASK } from "../src/lib/family.mjs";

const BASE = "https://www.genrank.com/api/v2", DIR = new URL("../.raw/history/", import.meta.url);
const KEEP = Number(process.env.KEEP || 25), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const headers = { Authorization: `Bearer ${process.env.GENRANK_API_KEY}` };
if (!process.env.GENRANK_API_KEY) throw new Error("GENRANK_API_KEY가 없습니다.");
mkdirSync(DIR, { recursive: true });
let left = Infinity, got = 0;
const read = async (path) => {
  const res = await fetch(BASE + path, { headers, signal: AbortSignal.timeout(60_000) });
  // 남은 한도를 알 수 없으면 60건까지만 받는다.
  const h = res.headers.get("x-quota-remaining");
  left = h === null ? KEEP + 60 - got : Number(h);
  if (!got++) console.log("한도 머리글:", JSON.stringify(Object.fromEntries([...res.headers].filter(([k]) => /quota|ratelimit/.test(k)))));
  if (!res.ok) throw new Error(`${res.status} ${path}`);
  await sleep(6500);
  return res.json();
};
const runs = await read(`/runs?language=ko&weeks=${Number(process.env.WEEKS || 8) + 1}`);
const weeks = [...new Set((runs.runs ?? runs.weeks).filter((r) => (r.status ?? "completed").startsWith("complete")).map((r) => r.week_start))].sort().reverse().slice(1); // 이번 주는 .raw에 이미 있다
console.log("측정 주:", weeks.join(", "));
outer: for (const week of weeks) for (const slug of Object.keys(ASK[process.env.GROUP || "vacuum"].says)) {
  const file = new URL(`${week}_${slug}.json`, DIR);
  if (existsSync(file)) continue;
  if (left <= KEEP) { console.log(`하루 한도가 ${left}건 남아 멈춥니다. 내일 이어서 받으세요.`); break outer; }
  try { writeFileSync(file, JSON.stringify(await read(`/questions/${encodeURIComponent(slug)}/results?language=ko&week=${week}`))); }
  catch (e) { console.warn(e.message); if (/^429/.test(e.message)) break outer; await sleep(6500); }
}
console.log(`요청 ${got}건, 남은 한도 ${left}`);
