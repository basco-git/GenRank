import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rerank } from "../src/lib/engine.mjs";
import { REPLIES } from "../src/lib/replies.mjs";
import { ASK, CHECKS, guessScore, josa, kindQuote, priceQuote, storesFor, toggleSay, topic, whoOf } from "../src/lib/family.mjs";

const { groups } = JSON.parse(readFileSync(new URL("../src/data/products.json", import.meta.url), "utf8"));

test("부모님께 여쭤보는 말은 모두 GenRank 질문과 이어지고, 어떻게 골라도 제품이 나온다", () => {
  for (const [slug, ask] of Object.entries(ASK)) {
    const g = groups.find((x) => x.slug === slug);
    const known = new Set(g.situations.map((s) => s.key));
    const keys = Object.keys(ask.says);
    for (const k of keys) assert.ok(known.has(k), k);
    for (const a of keys) for (const b of keys) assert.ok(rerank(g.products, { [a]: 2, [b]: 2 }).length > 0);
    assert.ok(CHECKS[slug].length);
  }
});
test("‘그냥 다 귀찮아’는 혼자만 남고, 세 개까지만 고른다", () => {
  const ask = { only: "z", says: {} };
  assert.deepEqual(toggleSay(ask, ["a", "b"], "z"), ["z"]);
  assert.deepEqual(toggleSay(ask, ["z"], "a"), ["a"]);
  assert.deepEqual(toggleSay(ask, ["a", "b", "c"], "d"), ["a", "b", "c"]);
  assert.deepEqual(toggleSay(ask, ["a", "b"], "a"), ["b"]);
});
test("‘그냥 다 귀찮아’의 답은 로봇청소기다", () => {
  const g = groups.find((x) => x.slug === "vacuum");
  assert.equal(ASK.vacuum.only, "home-vacuums-best-robot-vacuum");
  assert.ok(rerank(g.products, { [ASK.vacuum.only]: 2 })[0].score === 100);
});
test("가격을 말한 문장만 고르고 없으면 비워 둔다", () => {
  assert.equal(priceQuote({ why: { a: [{ text: "가볍습니다." }, { text: "30만 원대입니다." }] }, but: [] }).text, "30만 원대입니다.");
  assert.equal(priceQuote({ why: { a: [{ text: "원룸에 좋습니다." }] }, but: [] }), null);
});
test("부모님 화면의 이유에는 돈 얘기가 없다", () => {
  const why = { a: [{ text: "30만 원대 중후반입니다." }, { text: "가성비가 좋습니다." }], b: [{ text: "가볍습니다." }] };
  assert.equal(kindQuote({ why }, ["a", "b"]).text, "가볍습니다.");
  assert.equal(kindQuote({ why }, ["a"]), null);
  for (const g of groups) for (const p of g.products) { const q = kindQuote(p, g.situations.map((s) => s.key)); assert.ok(!q || !/\d\s*만?\s*원|가격|가성비/.test(q.text), q?.text); }
});
test("매장, 호칭, 잘못된 주소 값", () => {
  assert.equal(storesFor("LG전자 코드제로 A5")[0], "LG전자 베스트샵");
  assert.equal(storesFor("Samsung S95H OLED")[0], "삼성스토어");
  assert.deepEqual(storesFor("필립스 1200 시리즈"), ["롯데하이마트", "전자랜드"]);
  assert.deepEqual([topic("엄마"), topic("부모님")], ["엄마는", "부모님은"]);
  assert.deepEqual([topic("커피머신"), topic("TV"), josa("청소기", "을", "를"), josa("커피머신", "이", "가")], ["커피머신은", "TV는", "청소기를", "커피머신이"]);
  assert.deepEqual([whoOf("f"), whoOf("<b>"), whoOf(["p"]), whoOf("toString")], ["f", "m", "m", "m"]);
});

test("부모님이 누를 수 있는 말마다 캐릭터의 대답이 있다", () => {
  const keys = Object.values(ASK).flatMap((a) => Object.keys(a.says));
  assert.deepEqual(keys.filter((k) => !REPLIES[k]), []);
  assert.deepEqual(Object.keys(REPLIES).filter((k) => !keys.includes(k)), []);
});
test("찍은 말과 고른 말 견주기", () => {
  assert.deepEqual(guessScore(["a", "b"], ["b", "c"]), { hits: ["b"], missed: ["c"] });
  assert.deepEqual(guessScore([], ["a"]), { hits: [], missed: ["a"] });
});
