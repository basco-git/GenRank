// .raw의 청소기 답변에서 되물은 것을 주마다 세어 src/data/asks.json에 더한다. 원문은 남기지 않고 개수만 적는다.
// 이미 센 주는 그대로 두고 받은 주만 새로 센다. 지난 주 원문은 fetch-history.mjs로 받는다.
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { countAsks, sumWeeks } from "../src/lib/asks.mjs";
import { ASK } from "../src/lib/family.mjs";

const RAW = new URL("../.raw/", import.meta.url), OUT = new URL("../src/data/asks.json", import.meta.url);
const read = (u) => JSON.parse(readFileSync(u, "utf8")), said = ASK.vacuum.says, texts = {};
const add = (r, week) => { if (Object.hasOwn(said, r.question.slug)) (texts[week] ??= []).push(...r.responses.map((x) => x.response_text).filter(Boolean)); };
const now = new URL("products-home-vacuums.json", RAW), old = new URL("history/", RAW);
if (existsSync(now)) for (const r of read(now).results.results) add(r, r.week_start);
if (existsSync(old)) for (const f of readdirSync(old)) { const r = read(new URL(f, old)); add(r.results?.[0] ?? r, f.slice(0, 10)); }
const weeks = existsSync(OUT) ? read(OUT) : {};
for (const [w, t] of Object.entries(texts)) weeks[w] = countAsks(t);
writeFileSync(OUT, JSON.stringify(Object.fromEntries(Object.entries(weeks).sort()), null, 1) + "\n");
console.log(sumWeeks(weeks));
