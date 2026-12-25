import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { decodeWeights, encodeWeights, fit, rerank, situationScore, tippingPoint } from "../src/lib/engine.mjs";
import { aliasesOf, cleanLine, extractEvidence } from "./evidence.mjs";

const P = [
  { id: "a", base: 1, s: { x: 0.2 } },
  { id: "b", base: 2, s: { x: 1, y: 0.1 } },
  { id: "c", base: 3, s: { y: 1 } },
];

test("조건이 없으면 종합 순위 그대로다", () => assert.deepEqual(rerank(P, { x: 0, y: 0 }).map((r) => r.id), ["a", "b", "c"]));
test("조건을 고르면 그 상황 점수로 다시 매기고, 언급이 없는 제품은 뺀다", () => {
  assert.deepEqual(rerank(P, { x: 2, y: 0 }).map((r) => r.id), ["b", "a"]);
  assert.equal(rerank(P, { x: 2, y: 0 })[0].score, 100);
});
test("중요도를 올리면 순위가 뒤집힌다", () => {
  assert.equal(rerank(P, { x: 2, y: 2 })[0].id, "b");
  assert.equal(rerank(P, { x: 1, y: 3 })[0].id, "c");
});
test("뒤집히는 조건으로 바꾸면 실제로 그 제품이 1등이 된다", () => {
  const w = { x: 2, y: 2 };
  const t = tippingPoint(P, w);
  assert.equal(rerank(P, { ...w, [t.key]: t.to })[0].id, t.id);
  assert.notEqual(t.id, "b");
});
test("언급률은 1을 넘지 않고 먼저 나올수록 점수가 높다", () => {
  const cell = (mentions, rank) => [{ model: "m", trials: 4, mentions, rank }];
  assert.equal(situationScore(cell(9, 1), { m: 1 }), 1);
  assert.ok(situationScore(cell(2, 1), { m: 1 }) > situationScore(cell(2, 4), { m: 1 }));
  assert.equal(situationScore(cell(2, 1), {}), 0);
});
test("공유 주소는 되돌릴 수 있고 잘못된 값은 무시한다", () => {
  assert.deepEqual(decodeWeights(["x", "y"], encodeWeights(["x", "y"], { x: 3, y: 1 })), { x: 3, y: 1 });
  for (const bad of ["9", "4 ", "<b>", null, ["1", "2"], "123"]) assert.deepEqual(decodeWeights(["x", "y"], bad), { x: 0, y: 0 });
});
test("다른 제품을 함께 말한 문장은 이유로 쓰지 않는다", () => {
  const map = new Map([["a", aliasesOf("파나소닉 MC-DC10W")], ["b", aliasesOf("한경희 HEVS-D100")]]);
  const r = extractEvidence("- **파나소닉 MC-DC10W**: 열풍 기능이 있어 이불을 말리기 좋습니다.\n- 파나소닉 MC-DC10W는 한경희 HEVS-D100보다 흡입력이 강합니다.", map);
  assert.equal(r.get("a").length, 1);
  assert.equal(r.has("b"), false);
});
test("제목 바로 아래 줄만 그 제품 설명으로 본다", () => {
  const map = new Map([["a", aliasesOf("쿠쿠 트리플케어8")]]);
  const get = (t) => extractEvidence(t, map).get("a")?.length ?? 0;
  assert.equal(get("**1. 쿠쿠 트리플케어8 비데**\n전해수로 노즐과 도기를 자동으로 살균합니다."), 1);
  assert.equal(get("**1. 쿠쿠 트리플케어8 비데**\n\n전해수로 노즐과 도기를 자동으로 살균합니다."), 0);
});
test("부담을 줄인다는 말은 아쉬운 점이 아니다", () => {
  const map = new Map([["a", aliasesOf("LG전자 코드제로 A5")]]);
  const r = extractEvidence("- LG전자 코드제로 A5: 무게를 줄여 손목 부담을 최소화한 모델입니다.\n  - 비슷한 다른 제품보다 가격이 높은 편입니다.", map).get("a");
  assert.deepEqual(r.map((x) => x.con), [false, true]);
});
test("화면 데이터: 모든 상황에 1등이 있고 문장은 AI 이름을 달고 있다", () => {
  const d = JSON.parse(readFileSync(new URL("../src/data/products.json", import.meta.url), "utf8"));
  for (const g of d.groups) {
    assert.equal(new Set(g.products.map((p) => p.id)).size, g.products.length);
    for (const s of g.situations) assert.equal(rerank(g.products, { [s.key]: 1 })[0].score, 100);
    for (const p of g.products) for (const q of [...Object.values(p.why).flat(), ...p.but]) assert.ok(q.text && q.ai);
  }
});
test("모든 상황에 푸념·주인·대사가 있다", () => {
  const d = JSON.parse(readFileSync(new URL("../src/data/products.json", import.meta.url), "utf8"));
  const lines = readFileSync(new URL("../src/lib/lines.ts", import.meta.url), "utf8");
  for (const s of d.groups.flatMap((g) => g.situations)) assert.ok(lines.includes(`"${s.key}": { me: "`), s.key);
});
test("소수점 숫자를 목록 번호로 착각해 자르지 않는다", () => {
  assert.equal(cleanLine("- 1.55kg의 가벼운 노트북입니다."), "1.55kg의 가벼운 노트북입니다.");
  assert.equal(cleanLine("2. 가벼운 노트북입니다."), "가벼운 노트북입니다.");
});

test("같은 무게로 고른 말에 모두 맞는 제품을 먼저 놓고, 한 번 스친 이름은 치지 않는다", () => {
  const p = (id, base, x, y, n = 5) => ({ id, base, s: { x, y }, seen: { x: { mentions: n }, y: { mentions: n } } });
  const only = p("한쪽만", 1, 1, 0), both = p("둘 다", 2, 0.3, 0.3);
  assert.equal(rerank([only, both], { x: 2, y: 2 })[0].id, "둘 다");
  assert.equal(rerank([only, both], { x: 3, y: 1 })[0].id, "한쪽만");
  assert.equal(rerank([only, p("둘 다", 2, 0.3, 0.3, 1)], { x: 2, y: 2 })[0].id, "한쪽만");
  assert.equal(rerank([only, p("둘 다", 2, 0.05, 0.3)], { x: 2, y: 2 })[0].id, "한쪽만");
});
test("값을 함께 물은 질문의 답은 '비싼 건 싫어'에도 맞는 것으로 본다", () => {
  const g = JSON.parse(readFileSync(new URL("../src/data/products.json", import.meta.url)));
  const v = (Array.isArray(g) ? g : g.groups ?? Object.values(g).find(Array.isArray)).find((x) => x.slug === "vacuum");
  const keys = ["home-vacuums-transactional-cordless-stick", "budget-friendly-vacuum-cleaners-ko"];
  const best = v.products.find((p) => p.id === rerank(v.products, { [keys[0]]: 2, [keys[1]]: 2 })[0].id);
  assert.ok(keys.every((k) => fit(best, k, keys) > 0));
  assert.equal(fit(best, keys[1], [keys[1]]), best.s[keys[1]] || 0); // 혼자 고르면 원래 점수 그대로
});
