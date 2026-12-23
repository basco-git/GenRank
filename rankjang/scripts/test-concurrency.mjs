// 챌린저 동시성·멱등성 순수 로직 단위 테스트.
// 실행: node --test scripts/test-concurrency.mjs (npm run test-concurrency)
// 실제 SQL 실행 검증은 scripts/test-concurrency-db.mjs 참고.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  isValidIdempotencyKey, newIdempotencyKey, impactPct, demandBounds,
  accumulateDemandAdj, priceFromAdj, classifyStoredIdempotency,
  buildTradeQueries, buildDividendQueries,
} from "../src/lib/concurrency.mjs";

test("멱등 키: 생성 키는 항상 유효하고 서로 다르다", () => {
  const keys = new Set(Array.from({ length: 200 }, () => newIdempotencyKey()));
  assert.equal(keys.size, 200);
  for (const k of keys) assert.ok(isValidIdempotencyKey(k), k);
});

test("멱등 키 검증: 짧거나 특수문자가 있으면 거른다", () => {
  assert.equal(isValidIdempotencyKey("12345678"), true);
  assert.equal(isValidIdempotencyKey("a".repeat(128)), true);
  assert.equal(isValidIdempotencyKey("short"), false);
  assert.equal(isValidIdempotencyKey("a".repeat(129)), false);
  assert.equal(isValidIdempotencyKey("has space in key"), false);
  assert.equal(isValidIdempotencyKey("key/with/slash"), false);
  assert.equal(isValidIdempotencyKey("-leading-dash"), false);
  assert.equal(isValidIdempotencyKey(""), false);
  assert.equal(isValidIdempotencyKey(null), false);
  assert.equal(isValidIdempotencyKey(12345678), false);
});

test("수요 영향과 누적 상한: 신호를 감안해 총 변동 ±20%를 넘지 않는다", () => {
  assert.equal(impactPct(1), 0.1);
  assert.equal(impactPct(10), 0.4);
  assert.equal(impactPct(100), 1.5);
  assert.deepEqual(demandBounds(6), { lo: -26, hi: 14 });
  assert.deepEqual(demandBounds(-6), { lo: -14, hi: 26 });
  // 매수 연타로 누적해도 hi에서 멈춘다
  let adj = 0;
  for (let i = 0; i < 100; i++) adj = accumulateDemandAdj(6, adj, impactPct(10));
  assert.equal(adj, 14);
  for (let i = 0; i < 200; i++) adj = accumulateDemandAdj(6, adj, -impactPct(10));
  assert.equal(adj, -26);
});

test("체결가 거울 공식: clamp와 최소 10점", () => {
  assert.equal(priceFromAdj(10000, 0, 0), 10000);
  assert.equal(priceFromAdj(10000, 6, 14), 12000); // 총 +20% 상한
  assert.equal(priceFromAdj(10000, 6, 100), 12000);
  assert.equal(priceFromAdj(10000, -6, -100), 8000); // 총 -20% 하한
  assert.equal(priceFromAdj(10000, 2.5, 0.4), 10290);
  assert.equal(priceFromAdj(10, -20, 0), 10); // 최소 가격
});

test("저장 행 분류: 없음/중복/충돌/진행 중", () => {
  const trade = { action: "trade", stockId: "s1", side: "buy", qty: 10 };
  assert.equal(classifyStoredIdempotency(null, trade), "none");
  const done = { action: "trade", stockId: "s1", side: "buy", qty: 10, status: "completed", price: 100 };
  assert.equal(classifyStoredIdempotency(done, trade), "duplicate");
  assert.equal(classifyStoredIdempotency({ ...done, qty: "10" }, trade), "duplicate"); // DB bigint 문자열
  assert.equal(classifyStoredIdempotency(done, { ...trade, qty: 11 }), "conflict");
  assert.equal(classifyStoredIdempotency(done, { ...trade, side: "sell" }), "conflict");
  assert.equal(classifyStoredIdempotency(done, { action: "dividend" }), "conflict");
  assert.equal(classifyStoredIdempotency({ ...done, status: "pending" }, trade), "pending");
  const div = { action: "dividend", stockId: null, side: null, qty: null, status: "completed", due: 500 };
  assert.equal(classifyStoredIdempotency(div, { action: "dividend" }), "duplicate");
  assert.equal(classifyStoredIdempotency(div, trade), "conflict");
});

test("거래 SQL 빌더: 선점→조건부 업데이트→수요→기록→정리→조회 순서와 가드", () => {
  const buy = buildTradeQueries({
    userId: "u1", idemKey: "key-1234", attemptId: "att-1", week: "2026-12-21",
    stockId: "s1", side: "buy", qty: 10, basePrice: 10000, signal: 2.5,
  });
  assert.equal(buy.length, 6);
  assert.match(buy[0].text, /on conflict \(user_id, idem_key\) do nothing/);
  assert.match(buy[1].text, /a\.cash >= \(select price from p\)/); // 잔액 조건
  assert.match(buy[1].text, /cash = a\.cash \+/); // 상대 업데이트 (덮어쓰기 아님)
  assert.match(buy[1].text, /version = a\.version \+ 1/);
  assert.match(buy[1].text, /status = 'pending'/); // 선점자만 실행
  assert.match(buy[2].text, /status = 'completed'/); // 수요는 체결 확정 시에만
  assert.match(buy[2].text, /least\(/); // 수요 상한 SQL 안에서
  assert.match(buy[3].text, /insert into challenger_trades/);
  assert.match(buy[4].text, /delete from challenger_idempotency/); // 실패 시 선점 정리
  assert.match(buy[5].text, /from challenger_idempotency/);
  // 수요 초기값·범위 파라미터가 거울 함수와 일치
  assert.equal(buy[2].params[5], accumulateDemandAdj(2.5, 0, impactPct(10)));
  assert.deepEqual(buy[2].params.slice(6, 8), [-22.5, 17.5]);

  const sell = buildTradeQueries({
    userId: "u1", idemKey: "key-5678", attemptId: "att-2", week: "2026-12-21",
    stockId: "s1", side: "sell", qty: 3, basePrice: 10000, signal: 2.5,
  });
  assert.match(sell[1].text, />= \$6::int/); // 보유수량 조건
  assert.match(sell[1].text, /a\.holdings - \$5::text/); // 전량 매도 시 종목 제거
  assert.equal(sell[1].params[8], 1); // 매도는 현금 +
  assert.equal(buy[1].params[8], -1); // 매수는 현금 -
});

test("배당 SQL 빌더: version + dividend_week 조건으로 한 번만", () => {
  const q = buildDividendQueries({
    userId: "u1", idemKey: "key-div1", attemptId: "att-3",
    week: "2026-12-21", due: 12345, version: 7,
  });
  assert.equal(q.length, 4);
  assert.match(q[0].text, /'dividend'/);
  assert.match(q[1].text, /a\.version = \$6::int/);
  assert.match(q[1].text, /a\.dividend_week is distinct from \$4/);
  assert.match(q[1].text, /cash = a\.cash \+ \$5::bigint/); // 상대 가산
  assert.match(q[2].text, /delete from challenger_idempotency/);
});
