// .raw/의 GenRank 응답을 화면용 src/data/products.json으로 정리한다.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { RULES, ALIASES } from "./product-rules.mjs";
import { aliasesOf, extractEvidence } from "./evidence.mjs";
import { situationScore } from "../src/lib/engine.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "src/data/products.json");
const MIN_MENTIONS = 3; // 4주 동안 3번 미만으로 나온 제품은 우연일 수 있어 뺀다.
const round = (n, d = 4) => Number(n.toFixed(d));
const slugify = (s) => s.toLowerCase().replace(/[^0-9a-z가-힣]+/g, "-").replace(/^-|-$/g, "");

function buildGroup(key, rule) {
  const { rankings, results } = JSON.parse(readFileSync(join(ROOT, ".raw", `${key}.json`), "utf8"));
  const canon = new Map();
  for (const [to, froms] of Object.entries(rule.merge)) for (const f of froms) canon.set(f, to);
  const excluded = new Set(rule.exclude);
  const rankByName = new Map();
  for (const r of rankings.rankings) {
    const n = canon.get(r.name) || r.name;
    if (!rankByName.has(n)) rankByName.set(n, { rank: r.rank, slug: r.slug });
  }

  const products = new Map();
  const situations = [];
  for (const [qslug, [label, need]] of Object.entries(rule.situations)) {
    const r = results.results.find((x) => x.question.slug === qslug);
    if (!r) throw new Error(`${key}: 질문이 없습니다 ${qslug}`);
    const weights = Object.fromEntries(r.models.map((m) => [m.model_id, m.weight]));
    const nameOf = new Map(r.entities.map((e) => [e.id, e.name]));
    const slugOf = new Map(r.entities.map((e) => [e.name, e.slug]));
    const byProduct = new Map();
    for (const c of r.cells_4w.cells) {
      const raw = nameOf.get(c.entity_id);
      if (!raw || excluded.has(raw) || !c.mentions) continue;
      const name = canon.get(raw) || raw;
      const cells = byProduct.get(name) || new Map();
      const old = cells.get(c.model_id);
      // 같은 제품의 다른 이름이 합쳐지면 언급은 더하되 시도 횟수를 넘지 않게 한다.
      const mentions = Math.min(c.trials, (old?.mentions || 0) + c.mentions);
      const rank = old ? (old.rank * old.mentions + c.mean_rank * c.mentions) / (old.mentions + c.mentions) : c.mean_rank;
      cells.set(c.model_id, { model: c.model_id, trials: c.trials, mentions, rank });
      byProduct.set(name, cells);
      const p = products.get(name) || { name, names: new Set([name]), mentions: 0, raw: {}, seen: {}, evidence: {} };
      p.names.add(raw);
      p.link ??= slugOf.get(raw);
      products.set(name, p);
    }
    const trials = {};
    for (const c of r.cells_4w.cells) trials[c.model_id] = c.trials;
    for (const [name, cells] of byProduct) {
      const p = products.get(name);
      const list = [...cells.values()];
      p.raw[qslug] = situationScore(list, weights);
      p.seen[qslug] = { mentions: list.reduce((a, c) => a + c.mentions, 0), ais: list.length };
      p.mentions += p.seen[qslug].mentions;
    }
    situations.push({
      key: qslug, label, need, question: r.question.text,
      answers: Object.values(trials).reduce((a, b) => a + b, 0), ais: Object.keys(trials).length,
    });

    const aliasMap = new Map([...products.values()].map((p) => [p.name, [...p.names, ...(ALIASES[p.name] || [])].flatMap(aliasesOf)]));
    const modelName = Object.fromEntries(r.models.map((m) => [m.model_id, m.name]));
    for (const res of r.responses) {
      if (res.status !== "ok") continue;
      const inAnswer = new Set(res.entities.map((e) => canon.get(e.name) || e.name));
      const scoped = new Map([...aliasMap].filter(([n]) => inAnswer.has(n)));
      for (const [name, list] of extractEvidence(res.response_text, scoped)) {
        (products.get(name).evidence[qslug] ??= []).push(...list.map((x) => ({ ...x, ai: modelName[res.model_id] || res.model_id })));
      }
    }
  }

  const kept = [...products.values()].filter((p) => p.mentions >= MIN_MENTIONS);
  const max = Object.fromEntries(situations.map((s) => [s.key, Math.max(...kept.map((p) => p.raw[s.key] || 0))]));
  const overall = (p) => Object.values(p.raw).reduce((a, b) => a + b, 0);
  kept.sort((a, b) => (rankByName.get(a.name)?.rank ?? 999) - (rankByName.get(b.name)?.rank ?? 999) || overall(b) - overall(a));

  // 한 AI의 말만 모이지 않게 AI마다 한 문장씩 먼저 고른다.
  const pick = (list, n) => {
    const out = [];
    const used = new Set();
    for (const x of list) if (out.length < n && !used.has(x.ai)) { out.push(x); used.add(x.ai); }
    return out.map(({ text, ai }) => ({ text, ai }));
  };
  const slugs = new Set();
  return {
    key, slug: rule.slug, name: rule.name, shopping: rule.shopping,
    situations,
    products: kept.map((p, i) => {
      let slug = slugify(p.name);
      while (slugs.has(slug)) slug += "-2";
      slugs.add(slug);
      return {
        id: slug, name: p.name, base: i + 1,
        genrank: rankByName.get(p.name)?.rank ?? null,
        link: rankByName.get(p.name)?.slug || p.link,
        s: Object.fromEntries(Object.entries(p.raw).filter(([k, v]) => v > 0 && max[k]).map(([k, v]) => [k, round(v / max[k])])),
        seen: p.seen,
        why: Object.fromEntries(Object.entries(p.evidence).map(([k, l]) => [k, pick(l.filter((x) => !x.con), 2)]).filter(([, l]) => l.length)),
        but: pick(Object.values(p.evidence).flat().filter((x) => x.con), 2),
      };
    }),
    weekStart: rankings.week_start,
  };
}

const groups = Object.entries(RULES).map(([k, r]) => buildGroup(k, r));
const weeks = new Set(groups.map((g) => g.weekStart));
if (weeks.size !== 1) throw new Error(`측정 주가 섞였습니다: ${[...weeks].join(", ")}`);
const [weekStart] = weeks;
if (process.env.EXPECTED_WEEK && process.env.EXPECTED_WEEK !== weekStart) throw new Error(`측정 주 ${weekStart}가 기대한 ${process.env.EXPECTED_WEEK}와 다릅니다`);
if (existsSync(OUT) && JSON.parse(readFileSync(OUT, "utf8")).weekStart > weekStart) throw new Error("더 오래된 주로 덮어쓸 수 없습니다");
writeFileSync(OUT, JSON.stringify({ weekStart, generatedAt: new Date().toISOString(), groups: groups.map(({ weekStart: _w, ...g }) => g) }, null, 1) + "\n");
// 브라우저 묶음에 전체 데이터를 넣지 않으려고 측정 주만 따로 둔다.
writeFileSync(join(ROOT, "src/data/meta.json"), JSON.stringify({ weekStart }) + "\n");
for (const g of groups) {
  const withWhy = g.products.filter((p) => Object.keys(p.why).length).length;
  console.log(`${g.name}: 제품 ${g.products.length}개(이유 문장 있음 ${withWhy}), 상황 ${g.situations.length}개`);
}
