// 주간 결산 판정·손익·공유 텍스트 단위 테스트.
// 실행: node --test scripts/test-settlement.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { verdictOf, buildSettlement, settlementShareText } from "../src/lib/settlement.mjs";

const stock = (name, rank, previousRank, categoryName = "테스트") =>
  ({ id: name, name, categoryName, rank, previousRank });

test("판정: 상승 적중, 하락 빗나감, 유지, 신규, 1위 유지 배당", () => {
  assert.equal(verdictOf(stock("a", 3, 7)).kind, "hit");
  assert.equal(verdictOf(stock("a", 3, 7)).rankChange, 4);
  assert.equal(verdictOf(stock("b", 9, 4)).kind, "miss");
  assert.equal(verdictOf(stock("c", 5, 5)).kind, "flat");
  assert.equal(verdictOf(stock("d", 12, null)).kind, "new");
  assert.equal(verdictOf(stock("e", 1, 1)).kind, "dividend");
  // 2위에서 1위로 오른 건 배당이 아니라 적중이다
  assert.equal(verdictOf(stock("f", 1, 2)).kind, "hit");
});

test("결산 합계: 손익 정렬, 배당 2%, 적중률 분모에서 유지·신규 제외", () => {
  const s = buildSettlement([
    { stock: stock("상승", 2, 6), qty: 10, avg: 8000, price: 9000 },   // +10,000
    { stock: stock("하락", 8, 3), qty: 5, avg: 6000, price: 5000 },    // -5,000
    { stock: stock("유지", 4, 4), qty: 2, avg: 7000, price: 7000 },    // 0
    { stock: stock("신규", 15, null), qty: 1, avg: 1000, price: 1100 },// +100
    { stock: stock("왕좌", 1, 1), qty: 10, avg: 10000, price: 10000 }, // 배당 2,000
  ]);
  assert.deepEqual(s.rows.map((r) => r.stock.name), ["상승", "신규", "유지", "왕좌", "하락"]);
  assert.equal(s.hits, 2); // 상승 + 1위 유지
  assert.equal(s.misses, 1);
  assert.equal(s.flats, 1);
  assert.equal(s.news, 1);
  assert.equal(s.dividendCount, 1);
  assert.equal(s.dividendAmount, 2000);
  assert.equal(s.holdingsProfit, 5100);
  assert.ok(Math.abs(s.hitRate - (2 / 3) * 100) < 1e-9);
});

test("보유 없음·판정 대상 없음이면 적중률은 null", () => {
  const empty = buildSettlement([]);
  assert.equal(empty.rows.length, 0);
  assert.equal(empty.hitRate, null);
  const flatOnly = buildSettlement([{ stock: stock("유지", 4, 4), qty: 1, avg: 100, price: 100 }]);
  assert.equal(flatOnly.hitRate, null);
});

test("공유 텍스트에 순위·적중·배당·종목 손익이 실제 수치로 들어간다", () => {
  const settlement = buildSettlement([
    { stock: stock("왕좌", 1, 1, "AI"), qty: 10, avg: 9000, price: 10000 },
    { stock: stock("하락", 8, 3, "AI"), qty: 5, avg: 6000, price: 5000 },
  ]);
  const text = settlementShareText({
    leagueLabel: "챌린저 리그", nickname: "테스터", week: "2026-12-20",
    leagueRank: 3, leagueSize: 51, totalValue: 1_020_000, profitPct: 2,
    settlement, dividendClaimed: false, url: "https://rankjang.vercel.app",
  });
  assert.match(text, /최종 순위\(미리보기\) 3위 \/ 51명/);
  assert.match(text, /예측 적중 1\/2 \(50%\)/);
  assert.match(text, /1위 유지 배당 1종목 · 2,000점 \(수령 가능\)/);
  assert.match(text, /왕좌 \(AI 1위 → 1위, 1위 유지 · 배당\) 10주 · 손익 10,000점 \(\+11\.1%\)/);
  assert.match(text, /출처: GenRank\.com/);
});
