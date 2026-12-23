// 챌린저 동시성 SQL을 실제 Postgres 엔진(PGlite, WASM)에서 실행해 검증한다.
// 서버가 쓰는 것과 같은 빌더(src/lib/concurrency.mjs)의 SQL을 그대로 돌린다.
//
// 실행: npm i -D @electric-sql/pglite 후 node --test scripts/test-concurrency-db.mjs
// 패키지가 없으면 건너뛴다(배포 의존성에는 넣지 않는다).
//
// 한계: PGlite는 단일 연결이라 두 트랜잭션을 진짜 병렬로 겹칠 수 없다.
// 여기서는 순차 실행으로 조건부 업데이트·멱등 선점·정리·상한의 의미를
// 검증하고, 병렬 경합의 직렬화는 Postgres 행 잠금/유니크 인덱스 의미에
// 기대한다. 실제 Neon 동시 요청 실측은 별도로 필요하다.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildTradeQueries, buildDividendQueries, priceFromAdj } from "../src/lib/concurrency.mjs";

let PGlite = null;
try {
  ({ PGlite } = await import("@electric-sql/pglite"));
} catch {
  // 패키지 없음 → 아래 테스트 전부 skip
}

const WEEK = "2026-12-21";
async function freshDb() {
  const db = new PGlite();
  await db.exec(`
    create table challenger_accounts (
      user_id text primary key, week text not null,
      nickname text not null default '랭크장유저',
      cash bigint not null default 1000000, holdings jsonb not null default '{}'::jsonb,
      trades_count int not null default 0, dividend_claims int not null default 0,
      dividend_week text, version int not null default 0,
      updated_at timestamptz not null default now());
    create table challenger_demand (
      week text not null, stock_id text not null, adj double precision not null default 0,
      updated_at timestamptz not null default now(), primary key (week, stock_id));
    create table challenger_trades (
      id bigserial primary key, week text not null, actor_id text not null,
      actor_name text not null, is_bot boolean not null default false,
      stock_id text not null, side text not null check (side in ('buy','sell')),
      qty int not null, price bigint not null,
      created_at timestamptz not null default now());
    create table challenger_idempotency (
      user_id text not null, idem_key text not null, week text not null,
      action text not null check (action in ('trade','dividend')),
      stock_id text, side text, qty int, price bigint, due bigint,
      status text not null default 'pending' check (status in ('pending','completed')),
      attempt_id text not null, created_at timestamptz not null default now(),
      primary key (user_id, idem_key));
    insert into challenger_accounts (user_id, week, nickname, cash)
      values ('u1', '${WEEK}', '테스터', 1000000);
  `);
  return db;
}

// 서버와 같은 방식: 배치 전체를 한 트랜잭션으로 실행
async function runBatch(db, queries) {
  return db.transaction(async (tx) => {
    const results = [];
    for (const q of queries) results.push((await tx.query(q.text, q.params)).rows);
    return results;
  });
}
const account = async (db) =>
  (await db.query(`select cash, holdings, trades_count, dividend_claims, dividend_week, version
    from challenger_accounts where user_id = 'u1'`)).rows[0];
const trade = (db, over = {}) => runBatch(db, buildTradeQueries({
  userId: "u1", idemKey: "key-0001", attemptId: `att-${Math.random()}`,
  week: WEEK, stockId: "s1", side: "buy", qty: 10, basePrice: 10000, signal: 2.5, ...over,
}));

test("매수 체결: 현금·보유·수요·기록이 함께 반영되고 체결가가 거울 공식과 같다",
  { skip: !PGlite && "@electric-sql/pglite 없음" }, async () => {
    const db = await freshDb();
    const results = await trade(db);
    const exec = results[1][0];
    assert.equal(Number(exec.executed), 1);
    assert.equal(Number(exec.price), priceFromAdj(10000, 2.5, 0)); // 10250
    const acct = await account(db);
    assert.equal(Number(acct.cash), 1000000 - 10250 * 10);
    assert.deepEqual(acct.holdings, { s1: { qty: 10, avg: 10250 } });
    assert.equal(acct.trades_count, 1);
    assert.equal(acct.version, 1);
    const demand = (await db.query(`select adj from challenger_demand`)).rows;
    assert.equal(demand.length, 1);
    assert.ok(Math.abs(demand[0].adj - 0.4) < 1e-9);
    const logs = (await db.query(`select side, qty, price from challenger_trades`)).rows;
    assert.deepEqual(logs.map((r) => [r.side, r.qty, Number(r.price)]), [["buy", 10, 10250]]);
    await db.close();
  });

test("같은 멱등 키 재요청: 중복 체결 없이 기존 결과, 수요·기록도 한 번만",
  { skip: !PGlite && "@electric-sql/pglite 없음" }, async () => {
    const db = await freshDb();
    await trade(db);
    const again = await trade(db); // 같은 key-0001
    assert.equal(Number(again[1][0].executed), 0);
    assert.equal(again[5][0].status, "completed");
    assert.equal(Number(again[5][0].price), 10250);
    const acct = await account(db);
    assert.equal(Number(acct.cash), 1000000 - 10250 * 10);
    assert.equal(acct.trades_count, 1);
    assert.equal((await db.query(`select count(*)::int as n from challenger_trades`)).rows[0].n, 1);
    const demand = (await db.query(`select adj from challenger_demand`)).rows[0];
    assert.ok(Math.abs(demand.adj - 0.4) < 1e-9);
    await db.close();
  });

test("포인트 부족: 체결 없이 선점이 지워져 같은 키로 다시 시도할 수 있다",
  { skip: !PGlite && "@electric-sql/pglite 없음" }, async () => {
    const db = await freshDb();
    const fail = await trade(db, { qty: 1000 }); // 10250*1000 > 잔액
    assert.equal(Number(fail[1][0].executed), 0);
    assert.equal(fail[5].length, 0); // 선점 정리됨
    assert.equal(Number((await account(db)).cash), 1000000);
    assert.equal((await db.query(`select count(*)::int as n from challenger_trades`)).rows[0].n, 0);
    assert.equal((await db.query(`select count(*)::int as n from challenger_demand`)).rows[0].n, 0);
    const ok = await trade(db, { qty: 10 }); // 같은 키, 가능한 수량
    assert.equal(Number(ok[1][0].executed), 1);
    await db.close();
  });

test("두 탭 동시 매수 흉내: 상대 업데이트라 현금·보유가 덮어써지지 않는다",
  { skip: !PGlite && "@electric-sql/pglite 없음" }, async () => {
    const db = await freshDb();
    // 탭 A: s1 10주, 탭 B: s2 5주 (서로 다른 키). 순차 실행이지만
    // 각 업데이트가 현재 행 기준 상대 계산이라 둘 다 남아야 한다.
    await trade(db, { idemKey: "key-tabA", stockId: "s1", qty: 10 });
    await trade(db, { idemKey: "key-tabB", stockId: "s2", qty: 5, basePrice: 20000, signal: 0 });
    const acct = await account(db);
    assert.equal(Number(acct.cash), 1000000 - 10250 * 10 - 20000 * 5);
    assert.deepEqual(Object.keys(acct.holdings).sort(), ["s1", "s2"]);
    assert.equal(acct.holdings.s1.qty, 10);
    assert.equal(acct.holdings.s2.qty, 5);
    assert.equal(acct.trades_count, 2);
    assert.equal(acct.version, 2);
    await db.close();
  });

test("잔액 경합: 합쳐서 잔액을 넘는 두 매수 중 뒤엣것은 조건에서 막힌다",
  { skip: !PGlite && "@electric-sql/pglite 없음" }, async () => {
    const db = await freshDb();
    await db.query(`update challenger_accounts set cash = 150000 where user_id = 'u1'`);
    const a = await trade(db, { idemKey: "key-raceA", qty: 10 }); // 102,500
    const b = await trade(db, { idemKey: "key-raceB", qty: 10 }); // 잔액 47,500 부족
    assert.equal(Number(a[1][0].executed), 1);
    assert.equal(Number(b[1][0].executed), 0);
    assert.equal(Number((await account(db)).cash), 150000 - 102500);
    await db.close();
  });

test("매도: 보유 조건·전량 매도 시 종목 제거·수요 하향",
  { skip: !PGlite && "@electric-sql/pglite 없음" }, async () => {
    const db = await freshDb();
    await trade(db);
    const over = await trade(db, { idemKey: "key-sell0", side: "sell", qty: 11 });
    assert.equal(Number(over[1][0].executed), 0); // 보유 10주 초과
    const part = await trade(db, { idemKey: "key-sell1", side: "sell", qty: 4 });
    assert.equal(Number(part[1][0].executed), 1);
    // 체결가: 수요 조정 0.4 반영 → priceFromAdj(10000, 2.5, 0.4) = 10290
    assert.equal(Number(part[1][0].price), priceFromAdj(10000, 2.5, 0.4));
    let acct = await account(db);
    assert.equal(acct.holdings.s1.qty, 6);
    assert.equal(acct.holdings.s1.avg, 10250);
    const rest = await trade(db, { idemKey: "key-sell2", side: "sell", qty: 6 });
    assert.equal(Number(rest[1][0].executed), 1);
    acct = await account(db);
    assert.deepEqual(acct.holdings, {});
    await db.close();
  });

test("배당: 같은 키 재요청·다른 키 두 번째 모두 한 번만 지급",
  { skip: !PGlite && "@electric-sql/pglite 없음" }, async () => {
    const db = await freshDb();
    const div = (idemKey, version) => runBatch(db, buildDividendQueries({
      userId: "u1", idemKey, attemptId: `att-${Math.random()}`,
      week: WEEK, due: 5000, version,
    }));
    const first = await div("key-divA", 0);
    assert.equal(Number(first[1][0].executed), 1);
    const dup = await div("key-divA", 1); // 같은 키 재전송
    assert.equal(Number(dup[1][0].executed), 0);
    assert.equal(dup[3][0].status, "completed");
    assert.equal(Number(dup[3][0].due), 5000);
    const second = await div("key-divB", 1); // 다른 탭, 다른 키
    assert.equal(Number(second[1][0].executed), 0); // dividend_week 조건에서 막힘
    assert.equal(second[3].length, 0); // 선점 정리
    const acct = await account(db);
    assert.equal(Number(acct.cash), 1005000);
    assert.equal(acct.dividend_claims, 1);
    assert.equal(acct.dividend_week, WEEK);
    await db.close();
  });

test("배당 version 경합: 읽은 뒤 거래가 끼면 실패하고 재계산 경로로 넘어간다",
  { skip: !PGlite && "@electric-sql/pglite 없음" }, async () => {
    const db = await freshDb();
    await trade(db); // version 0 → 1
    const stale = await runBatch(db, buildDividendQueries({
      userId: "u1", idemKey: "key-divC", attemptId: "att-stale",
      week: WEEK, due: 5000, version: 0, // 낡은 version
    }));
    assert.equal(Number(stale[1][0].executed), 0);
    assert.equal(stale[3].length, 0); // 선점 정리 → 같은 키 재시도 가능
    const fresh = await runBatch(db, buildDividendQueries({
      userId: "u1", idemKey: "key-divC", attemptId: "att-fresh",
      week: WEEK, due: 5000, version: 1,
    }));
    assert.equal(Number(fresh[1][0].executed), 1);
    await db.close();
  });
