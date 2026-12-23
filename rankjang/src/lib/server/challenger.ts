// 챌린저 리그 전용 시장 (서버)
//
// 설계 원칙: 챌린저 리그는 연습 리그 점수를 반영하는 순위표가 아니다.
// - 로그인 유저와 봇이 같은 서버 시장에서 거래하고, 모든 거래가 공유 수요
//   변동(challenger_demand)에 반영돼 다른 유저 화면 가격에도 나타난다.
// - 챌린저 포트폴리오는 연습 리그(게스트 로컬)와 완전히 분리된다.
//   참가 시 별도 시작 포인트 1,000,000점을 받고, 연습 기록은 넘어오지 않는다.
// - 봇도 실제 포트폴리오(현금·보유 종목)를 갖고 같은 시장에서 거래한다.
//   전체 51명을 유지하고, 사람이 한 명 늘 때마다 봇이 한 명씩 빠진다.
// - 봇 거래는 폴링 요청이 들어올 때 서버에서 전진시킨다(별도 크론 없음).
//   동시 요청이 겹쳐도 한 요청만 봇 틱을 실행하도록 원자적으로 선점한다.
// - 가격 공식은 연습 시장과 같다: 현재가 = 기준가 × (1 + 수요 변동),
//   수요 변동 = clamp(브리핑 신호 ±6%p + 공유 체결 조정, -20%, +20%).
//   체결 한 건의 수요 영향 = 방향 × clamp(수량 × 0.04, 0.1, 1.5)%p.
// - 측정 주(weekStart)가 바뀌면 새 시즌: 계정·봇 포트폴리오가 시작 포인트로
//   초기화되고 수요 조정도 0부터 다시 쌓인다.
// - 거래 동시성: Neon HTTP 드라이버는 대화형 트랜잭션이 없어
//   sql.transaction 배치 트랜잭션 안에서 멱등 키 선점
//   (challenger_idempotency) + 조건부·상대 업데이트로 확정한다.
//   두 탭/연타 동시 거래는 계정 행 잠금으로 직렬화되고, 같은 멱등 키
//   재요청은 중복 체결 없이 저장된 기존 결과를 돌려준다. 배당은
//   version 조건부 업데이트로 한 번만 지급한다. 상세 설계와 SQL 빌더는
//   src/lib/concurrency.mjs 참고.
// - 시즌 기록(challenger_season_results): 시즌 진행 중에는 스냅샷마다 사람
//   전원의 현재 순위·수익률을 미리보기 기록으로 남기고(30초 간격 제한),
//   측정 주가 바뀌면 지난 시즌 기록을 최종 기록으로 확정한다. 확정은
//   시즌 전환 후 첫 스냅샷/참가 때 자동 실행되며, 확정된 기록은 다시
//   덮어쓰지 않는다. 새 주 가격으로 옛 시즌을 재계산하지 않으므로 최종
//   기록은 전환 직전 마지막 스냅샷 기준이다.
import { sql, databaseEnabled } from "./db";
import { allStocks, stockById, weekStart, Stock } from "@/lib/market";
import {
  impactPct, demandBounds, accumulateDemandAdj, priceFromAdj,
  isValidIdempotencyKey, newIdempotencyKey, classifyStoredIdempotency,
  buildTradeQueries, buildDividendQueries, StoredIdempotency,
} from "@/lib/concurrency.mjs";
import { briefingSignalPct, signalBuyBias } from "@/lib/signal";
import { PLAYERS, Player, botName } from "@/lib/players";
import { gradeScore, gradeFor } from "@/lib/grade";

export const CHALLENGER_START = 1_000_000;
export const LEAGUE_SIZE = 51;
const BOT_TICK_MS = 15_000; // 봇 시장이 움직이는 최소 간격

export type Holding = { qty: number; avg: number };
export type Account = {
  userId: string; nickname: string; cash: number; holdings: Record<string, Holding>;
  tradesCount: number; dividendClaims: number; dividendWeek: string | null;
  version: number; // 동시성 제어용: 거래·배당·참가 때마다 1씩 증가
};
type BotRow = {
  botId: number; cash: number; holdings: Record<string, Holding>;
  tradesCount: number; dividendClaims: number;
};

const ready = () => databaseEnabled && sql;
let tablesReady: Promise<void> | null = null;

// 챌린저 테이블은 첫 사용 때 자동 생성한다. 사용자가 스키마를 다시 실행할 필요가 없다.
// (db/schema.sql에도 같은 정의를 남겨 둔다)
export function ensureChallengerTables(): Promise<void> {
  if (!ready()) return Promise.resolve();
  if (!tablesReady) {
    tablesReady = (async () => {
      await sql!`create table if not exists challenger_meta (
        week text primary key, last_bot_tick timestamptz not null default 'epoch')`;
      await sql!`create table if not exists challenger_accounts (
        user_id text primary key, week text not null, nickname text not null default '랭크장유저',
        cash bigint not null default 1000000, holdings jsonb not null default '{}'::jsonb,
        trades_count int not null default 0, dividend_claims int not null default 0,
        dividend_week text, updated_at timestamptz not null default now())`;
      await sql!`create table if not exists challenger_bots (
        week text not null, bot_id int not null,
        cash bigint not null default 1000000, holdings jsonb not null default '{}'::jsonb,
        trades_count int not null default 0, dividend_claims int not null default 0,
        updated_at timestamptz not null default now(), primary key (week, bot_id))`;
      await sql!`create table if not exists challenger_demand (
        week text not null, stock_id text not null, adj double precision not null default 0,
        updated_at timestamptz not null default now(), primary key (week, stock_id))`;
      await sql!`create table if not exists challenger_trades (
        id bigserial primary key, week text not null, actor_id text not null,
        actor_name text not null, is_bot boolean not null default false,
        stock_id text not null, side text not null check (side in ('buy','sell')),
        qty int not null, price bigint not null, created_at timestamptz not null default now())`;
      await sql!`create index if not exists challenger_trades_week_idx
        on challenger_trades (week, created_at desc)`;
      await sql!`create table if not exists challenger_season_results (
        week text not null, user_id text not null, nickname text not null,
        final_rank int, league_size int,
        profit_pct double precision, total_value bigint, cash bigint,
        trades_count int not null default 0, dividend_claims int not null default 0,
        finalized boolean not null default false, finalized_at timestamptz,
        updated_at timestamptz not null default now(),
        primary key (week, user_id))`;
      await sql!`create index if not exists challenger_season_results_week_idx
        on challenger_season_results (week, final_rank)`;
      // 동시성: 계정 version(배당 조건부 업데이트)과 멱등 키 선점 테이블
      await sql!`alter table challenger_accounts
        add column if not exists version int not null default 0`;
      await sql!`create table if not exists challenger_idempotency (
        user_id text not null, idem_key text not null,
        week text not null, action text not null check (action in ('trade','dividend')),
        stock_id text, side text, qty int, price bigint, due bigint,
        status text not null default 'pending' check (status in ('pending','completed')),
        attempt_id text not null,
        created_at timestamptz not null default now(),
        primary key (user_id, idem_key))`;
      await sql!`create index if not exists challenger_idempotency_created_idx
        on challenger_idempotency (created_at)`;
      // 오래된 멱등 키는 정리한다. 30일 지난 같은 키 재요청은 새 거래로 본다.
      await sql!`delete from challenger_idempotency
        where created_at < now() - interval '30 days'`;
    })().catch((e) => { tablesReady = null; throw e; });
  }
  return tablesReady;
}

// 공유 수요 조정을 원자적으로 누적한다(upsert 한 문장). 총 수요 변동이
// ±20%를 넘지 않게 종목별 브리핑 신호를 감안한 조정 범위로 SQL 안에서
// 제한하므로 동시 누적에도 상한을 넘거나 덮어써지지 않는다.
// 사람 거래는 같은 누적을 멱등 선점 가드와 함께 배치 트랜잭션에 넣는다
// (concurrency.mjs buildTradeQueries), 봇 거래는 이 함수를 쓴다.
async function applyDemand(stock: Stock, side: "buy" | "sell", qty: number) {
  const signal = briefingSignalPct(stock);
  const delta = impactPct(qty) * (side === "buy" ? 1 : -1);
  const { lo, hi } = demandBounds(signal);
  await sql!`insert into challenger_demand (week, stock_id, adj)
    values (${weekStart}, ${stock.id}, ${accumulateDemandAdj(signal, 0, delta)})
    on conflict (week, stock_id) do update
    set adj = least(${hi}, greatest(${lo}, challenger_demand.adj + ${delta})),
        updated_at = now()`;
}

export async function demandMap(): Promise<Record<string, number>> {
  const rows = await sql!`select stock_id as "stockId", adj from challenger_demand where week = ${weekStart}`;
  return Object.fromEntries(rows.map((r: any) => [r.stockId, Number(r.adj)]));
}

// priceFromAdj는 SQL 체결가 식의 JS 거울이라 화면 가격과 체결가가 같은 공식을 쓴다
const priceWith = (s: Stock, adj: Record<string, number>) =>
  priceFromAdj(s.basePrice, briefingSignalPct(s), adj[s.id] || 0);
const valueOf = (cash: number, holdings: Record<string, Holding>, adj: Record<string, number>) =>
  cash + Object.entries(holdings).reduce((sum, [id, h]) => {
    const s = stockById.get(id);
    return s ? sum + priceWith(s, adj) * h.qty : sum;
  }, 0);
const profitOf = (total: number) => ((total - CHALLENGER_START) / CHALLENGER_START) * 100;

function cleanHoldings(raw: unknown): Record<string, Holding> {
  const out: Record<string, Holding> = {};
  if (raw && typeof raw === "object") {
    for (const [id, h] of Object.entries(raw as Record<string, any>)) {
      if (stockById.has(id) && h && Number(h.qty) > 0) {
        out[id] = { qty: Math.floor(Number(h.qty)), avg: Math.max(0, Number(h.avg) || 0) };
      }
    }
  }
  return out;
}

// ---- 챌린저 시즌 기록: 진행 중 미리보기 저장 + 시즌 전환 시 확정 ----
export type SeasonResult = {
  week: string; nickname: string; finalRank: number | null; leagueSize: number | null;
  profitPct: number | null; totalValue: number | null; finalized: boolean;
};
type Standing = {
  userId: string; nickname: string; rank: number; leagueSize: number;
  profitPct: number; totalValue: number; cash: number;
  tradesCount: number; dividendClaims: number;
};

let lastStandingsWriteAt = 0;
let lastFinalizeCheckAt = 0;

// 지난 시즌 기록을 최종 기록으로 확정한다. 미리보기 기록이 없는 지난 시즌
// 계정(기록 기능 도입 전 등)은 순위·수익률을 지어내지 않고 참가 사실만
// 남긴다(final_rank/profit_pct null). 계정이 새 시즌 참가로 덮어써지기
// 전에 불러야 하므로 joinChallenger에서도 강제 실행한다.
export async function finalizePastSeasons(force = false): Promise<void> {
  const now = Date.now();
  if (!force && now - lastFinalizeCheckAt < 60_000) return;
  lastFinalizeCheckAt = now;
  await sql!`insert into challenger_season_results (week, user_id, nickname, finalized, finalized_at)
    select week, user_id, nickname, true, now()
    from challenger_accounts where week <> ${weekStart}
    on conflict (week, user_id) do nothing`;
  await sql!`update challenger_season_results
    set finalized = true, finalized_at = now(), updated_at = now()
    where week <> ${weekStart} and not finalized`;
}

// 현재 시즌 사람 전원의 순위·수익률을 미리보기 기록으로 남긴다.
// 폴링(5초)마다 쓰지 않도록 인스턴스당 30초 간격으로 제한하고,
// 확정된 기록은 덮어쓰지 않는다.
async function recordProvisionalStandings(standings: Standing[]): Promise<void> {
  const now = Date.now();
  if (!standings.length || now - lastStandingsWriteAt < 30_000) return;
  lastStandingsWriteAt = now;
  for (const s of standings) {
    await sql!`insert into challenger_season_results
      (week, user_id, nickname, final_rank, league_size, profit_pct, total_value,
       cash, trades_count, dividend_claims)
      values (${weekStart}, ${s.userId}, ${s.nickname}, ${s.rank}, ${s.leagueSize},
        ${s.profitPct}, ${s.totalValue}, ${s.cash}, ${s.tradesCount}, ${s.dividendClaims})
      on conflict (week, user_id) do update set
        nickname = excluded.nickname, final_rank = excluded.final_rank,
        league_size = excluded.league_size, profit_pct = excluded.profit_pct,
        total_value = excluded.total_value, cash = excluded.cash,
        trades_count = excluded.trades_count,
        dividend_claims = excluded.dividend_claims, updated_at = now()
      where not challenger_season_results.finalized`;
  }
}

export async function mySeasonHistory(userId: string): Promise<SeasonResult[]> {
  const rows = await sql!`select week, nickname, final_rank as "finalRank",
    league_size as "leagueSize", profit_pct as "profitPct",
    total_value as "totalValue", finalized
    from challenger_season_results where user_id = ${userId}
    order by week desc limit 24`;
  return rows.map((r: any) => ({
    week: r.week, nickname: r.nickname,
    finalRank: r.finalRank == null ? null : Number(r.finalRank),
    leagueSize: r.leagueSize == null ? null : Number(r.leagueSize),
    profitPct: r.profitPct == null ? null : Math.round(Number(r.profitPct) * 10) / 10,
    totalValue: r.totalValue == null ? null : Number(r.totalValue),
    finalized: Boolean(r.finalized),
  }));
}

// ---- 사람 계정 ----
function accountFromRow(userId: string, r: any): Account {
  return { userId, nickname: r.nickname, cash: Number(r.cash),
    holdings: cleanHoldings(r.holdings), tradesCount: Number(r.tradesCount),
    dividendClaims: Number(r.dividendClaims), dividendWeek: r.dividendWeek,
    version: Number(r.version ?? 0) };
}

export async function getAccount(userId: string): Promise<Account | null> {
  const rows = await sql!`select user_id as "userId", week, nickname, cash, holdings,
    trades_count as "tradesCount", dividend_claims as "dividendClaims",
    dividend_week as "dividendWeek", version
    from challenger_accounts where user_id = ${userId}`;
  if (!rows.length) return null;
  const r: any = rows[0];
  if (r.week !== weekStart) return null; // 지난 시즌 계정은 새 시즌 참가 전 상태
  return accountFromRow(r.userId, r);
}

export async function joinChallenger(userId: string, email: string | null, nickname: string): Promise<Account> {
  // 새 시즌 참가가 지난 시즌 계정을 덮어쓰기 전에 지난 시즌 기록을 확정한다
  await finalizePastSeasons(true);
  await sql!`insert into users (id, email, nickname) values (${userId}, ${email}, ${nickname})
    on conflict (id) do update set email = excluded.email, nickname = excluded.nickname`;
  // 새 시즌이면 시작 포인트로 초기화, 같은 시즌 재참가는 기존 포트폴리오 유지
  await sql!`insert into challenger_accounts (user_id, week, nickname)
    values (${userId}, ${weekStart}, ${nickname})
    on conflict (user_id) do update set
      nickname = excluded.nickname,
      cash = case when challenger_accounts.week = ${weekStart} then challenger_accounts.cash else ${CHALLENGER_START} end,
      holdings = case when challenger_accounts.week = ${weekStart} then challenger_accounts.holdings else '{}'::jsonb end,
      trades_count = case when challenger_accounts.week = ${weekStart} then challenger_accounts.trades_count else 0 end,
      dividend_claims = case when challenger_accounts.week = ${weekStart} then challenger_accounts.dividend_claims else 0 end,
      dividend_week = case when challenger_accounts.week = ${weekStart} then challenger_accounts.dividend_week else null end,
      version = challenger_accounts.version + 1,
      week = ${weekStart}, updated_at = now()`;
  return (await getAccount(userId))!;
}

async function humanCount(): Promise<number> {
  const rows = await sql!`select count(*)::int as n from challenger_accounts where week = ${weekStart}`;
  return Number(rows[0].n);
}
// 봇 풀은 50명이라 사람 0명일 때는 봇 50명, 사람이 1명 이상이면 합계 51명을 유지한다.
export const botCountFor = (humans: number) => Math.min(PLAYERS.length, Math.max(0, LEAGUE_SIZE - humans));

// ---- 봇 포트폴리오 ----
// 봇은 시즌 시작 때 선호 카테고리 중심으로 초기 포트폴리오를 사 둔다.
// 그래서 봇 수익률도 같은 시장 가격으로 실제로 움직인다.
function seedBotHoldings(p: Player, adj: Record<string, number>): BotRow {
  let seed = 0;
  for (const ch of `${weekStart}-${p.name}`) seed = (seed * 31 + ch.charCodeAt(0)) % 9973;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const fav = allStocks.filter((s) => s.categoryKey === p.favCategoryKey);
  const picks: Stock[] = [];
  const pool = [...fav.sort((a, b) => a.rank - b.rank).slice(0, 6),
    ...allStocks.filter((s) => s.rank === 1 && rnd() < 0.25)];
  for (const s of pool) if (picks.length < 4 && !picks.includes(s)) picks.push(s);
  const investRatio = p.style === "공격형" ? 0.85 : p.style === "안정형" ? 0.55 : 0.7;
  let cash = CHALLENGER_START;
  const holdings: Record<string, Holding> = {};
  for (const s of picks) {
    const budget = (CHALLENGER_START * investRatio) / picks.length;
    const price = priceWith(s, adj);
    const qty = Math.max(1, Math.floor(budget / price));
    if (qty * price > cash) continue;
    cash -= qty * price;
    holdings[s.id] = { qty, avg: price };
  }
  return { botId: p.id, cash, holdings, tradesCount: Object.keys(holdings).length, dividendClaims: 0 };
}

async function loadBots(count: number, adj: Record<string, number>): Promise<BotRow[]> {
  if (count <= 0) return [];
  const rows = await sql!`select bot_id as "botId", cash, holdings,
    trades_count as "tradesCount", dividend_claims as "dividendClaims"
    from challenger_bots where week = ${weekStart} and bot_id < ${count} order by bot_id`;
  const byId = new Map(rows.map((r: any) => [Number(r.botId), {
    botId: Number(r.botId), cash: Number(r.cash), holdings: cleanHoldings(r.holdings),
    tradesCount: Number(r.tradesCount), dividendClaims: Number(r.dividendClaims),
  } as BotRow]));
  const bots: BotRow[] = [];
  for (let i = 0; i < count; i++) {
    const existing = byId.get(i);
    if (existing) { bots.push(existing); continue; }
    const seeded = seedBotHoldings(PLAYERS[i], adj);
    await sql!`insert into challenger_bots (week, bot_id, cash, holdings, trades_count)
      values (${weekStart}, ${i}, ${seeded.cash}, ${JSON.stringify(seeded.holdings)}::jsonb, ${seeded.tradesCount})
      on conflict (week, bot_id) do nothing`;
    bots.push(seeded);
  }
  return bots;
}

function stockForBot(p: Player, bot: BotRow): Stock {
  let pool = allStocks;
  if (Math.random() < 0.55) pool = pool.filter((s) => s.categoryKey === p.favCategoryKey);
  if (p.style === "공격형" && Math.random() < 0.6) pool = pool.filter((s) => s.rank >= 4 || s.volatility >= 1);
  if (p.style === "안정형" && Math.random() < 0.7) pool = pool.filter((s) => s.rank <= 3 && s.consensusCount >= 4);
  if (p.style === "추세추종" && Math.random() < 0.65) pool = pool.filter((s) => s.momentum > 0);
  if (p.style === "역발상" && Math.random() < 0.65) pool = pool.filter((s) => s.momentum < 0);
  if (p.style === "배당형" && Math.random() < 0.7) pool = pool.filter((s) => s.rank <= 2);
  if (!pool.length) pool = allStocks;
  if (Math.random() < 0.45) { const top = pool.filter((s) => s.rank <= 5); if (top.length) pool = top; }
  // 보유 종목 매도 기회도 섞는다
  const held = Object.keys(bot.holdings);
  if (held.length && Math.random() < 0.35) return stockById.get(held[Math.floor(Math.random() * held.length)])!;
  return pool[Math.floor(Math.random() * pool.length)];
}

// 봇 시장 전진: 마지막 틱에서 BOT_TICK_MS가 지났을 때만, 한 요청이 선점해 실행한다.
// 선점은 조건부 업데이트 한 문장이라 동시 폴링 중 한 요청만 returning 행을 받는다.
// 봇 포트폴리오를 쓰는 쪽은 이 선점자뿐이라 봇 현금·보유 덮어쓰기 경합이 없다
// (단, 틱 실행이 BOT_TICK_MS를 넘기면 다음 틱과 겹칠 수 있어 틱당 체결 수를
// 6건으로 제한해 실행 시간을 간격보다 훨씬 짧게 유지한다).
export async function advanceBots(): Promise<void> {
  const humans = await humanCount();
  const count = botCountFor(humans);
  if (count <= 0) return;
  await sql!`insert into challenger_meta (week) values (${weekStart}) on conflict (week) do nothing`;
  const claimed = await sql!`update challenger_meta set last_bot_tick = now()
    where week = ${weekStart} and last_bot_tick < now() - (${BOT_TICK_MS} || ' milliseconds')::interval
    returning week`;
  if (!claimed.length) return; // 다른 요청이 이미 전진시키는 중이거나 아직 때가 아님

  const adj = await demandMap();
  const bots = await loadBots(count, adj);
  const trades: { bot: BotRow; stock: Stock; side: "buy" | "sell"; qty: number; price: number }[] = [];
  const n = 6; // 틱당 봇 체결 수
  for (let i = 0; i < n; i++) {
    // 활동 빈도 가중으로 봇 선택 (활성 봇 범위 안에서만)
    const active = PLAYERS.slice(0, count);
    const total = active.reduce((sum, p) => sum + p.activity, 0);
    let roll = Math.random() * total, p = active[0];
    for (const cand of active) { roll -= cand.activity; if (roll <= 0) { p = cand; break; } }
    const bot = bots[p.id];
    const s = stockForBot(p, bot);
    let buyBias = 0.56;
    if (p.style === "추세추종") buyBias = s.momentum > 0 ? 0.72 : 0.4;
    if (p.style === "역발상") buyBias = s.momentum < 0 ? 0.7 : 0.42;
    if (p.style === "배당형") buyBias = s.rank === 1 ? 0.75 : 0.5;
    if (p.style === "안정형") buyBias = 0.6;
    buyBias = Math.max(0.15, Math.min(0.85, buyBias + signalBuyBias(s)));
    let side: "buy" | "sell" = Math.random() < buyBias ? "buy" : "sell";
    const price = priceWith(s, adj);
    const held = bot.holdings[s.id]?.qty || 0;
    if (side === "sell" && held <= 0) side = "buy";
    if (side === "buy" && bot.cash < price) {
      if (!held) continue;
      side = "sell";
    }
    const maxQty = p.style === "공격형" ? 30 : p.style === "안정형" ? 10 : 20;
    let qty = 1 + Math.floor(Math.random() * maxQty);
    if (side === "buy") qty = Math.min(qty, Math.floor(bot.cash / price));
    else qty = Math.min(qty, held);
    if (qty <= 0) continue;
    // 봇 포트폴리오와 공유 수요에 즉시 반영 (같은 틱 안에서도 가격이 이어진다)
    if (side === "buy") {
      const h = bot.holdings[s.id] || { qty: 0, avg: 0 };
      bot.holdings[s.id] = { qty: h.qty + qty, avg: (h.avg * h.qty + price * qty) / (h.qty + qty) };
      bot.cash -= price * qty;
    } else {
      const h = bot.holdings[s.id];
      if (h.qty - qty <= 0) delete bot.holdings[s.id];
      else bot.holdings[s.id] = { ...h, qty: h.qty - qty };
      bot.cash += price * qty;
    }
    bot.tradesCount += 1;
    adj[s.id] = accumulateDemandAdj(briefingSignalPct(s), adj[s.id] || 0,
      impactPct(qty) * (side === "buy" ? 1 : -1));
    trades.push({ bot, stock: s, side, qty, price });
  }
  if (!trades.length) return;
  for (const t of trades) await applyDemand(t.stock, t.side, t.qty);
  const changedBots = [...new Map(trades.map((t) => [t.bot.botId, t.bot])).values()];
  for (const b of changedBots) {
    await sql!`update challenger_bots set cash = ${b.cash},
      holdings = ${JSON.stringify(b.holdings)}::jsonb, trades_count = ${b.tradesCount}, updated_at = now()
      where week = ${weekStart} and bot_id = ${b.botId}`;
  }
  for (const t of trades) {
    await sql!`insert into challenger_trades (week, actor_id, actor_name, is_bot, stock_id, side, qty, price)
      values (${weekStart}, ${`bot-${t.bot.botId}`}, ${botName(PLAYERS[t.bot.botId].name)}, true,
        ${t.stock.id}, ${t.side}, ${t.qty}, ${t.price})`;
  }
}

// ---- 사람 거래 (원자화 + 멱등 키) ----
// 클라이언트가 거래마다 멱등 키를 만들어 보낸다. 같은 키 재요청(타임아웃
// 후 재전송 등)은 중복 체결 없이 저장된 기존 체결가를 돌려준다.
// 키가 없거나 형식이 틀리면 서버가 새 키를 만들어 원자 경로만 보장한다
// (라우트는 형식 오류 키를 400으로 먼저 거른다).
async function storedIdempotency(userId: string, idemKey: string): Promise<StoredIdempotency | null> {
  const rows = await sql!`select action, stock_id as "stockId", side, qty, price, due,
    status, attempt_id as "attemptId", week
    from challenger_idempotency where user_id = ${userId} and idem_key = ${idemKey}`;
  return rows.length ? (rows[0] as StoredIdempotency) : null;
}

const IDEMPOTENCY_CONFLICT = "같은 멱등 키로 다른 요청이 이미 처리됐어요. 새로고침한 뒤 다시 시도해 주세요.";
const MAX_ATTEMPTS = 3;

export async function tradeChallenger(userId: string, stockId: string, side: "buy" | "sell",
  qty: number, idempotencyKey?: string) {
  const stock = stockById.get(stockId);
  if (!stock) return { ok: false as const, message: "종목을 찾을 수 없어요." };
  const idemKey = isValidIdempotencyKey(idempotencyKey) ? idempotencyKey : newIdempotencyKey();
  const request = { action: "trade" as const, stockId, side, qty };
  // 이미 완료된 같은 키면 트랜잭션 없이 기존 결과 반환 (시즌이 바뀌었어도)
  const priorStored = await storedIdempotency(userId, idemKey);
  const prior = classifyStoredIdempotency(priorStored, request);
  if (prior === "duplicate") {
    return { ok: true as const, price: Number(priorStored!.price), duplicate: true,
      account: await getAccount(userId) };
  }
  if (prior === "conflict") return { ok: false as const, message: IDEMPOTENCY_CONFLICT };

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const queries = buildTradeQueries({
      userId, idemKey, attemptId: newIdempotencyKey(), week: weekStart,
      stockId, side, qty, basePrice: stock.basePrice, signal: briefingSignalPct(stock),
    });
    // 선점 → 조건부 계정 업데이트 → 수요 누적 → 체결 기록 → 정리 → 저장 행 조회.
    // 한 배치 트랜잭션이라 전부 확정되거나 전부 롤백된다.
    const results = await sql!.transaction(queries.map((q) => sql!.query(q.text, q.params)));
    const execRow: any = results[1][0];
    if (Number(execRow?.executed) === 1) {
      return { ok: true as const, price: Number(execRow.price), duplicate: false,
        account: accountFromRow(userId, execRow) };
    }
    const stored = (results[5][0] ?? null) as StoredIdempotency | null;
    const outcome = classifyStoredIdempotency(stored, request);
    if (outcome === "duplicate") {
      return { ok: true as const, price: Number(stored!.price), duplicate: true,
        account: await getAccount(userId) };
    }
    if (outcome === "conflict") return { ok: false as const, message: IDEMPOTENCY_CONFLICT };
    if (outcome === "pending") continue; // 다른 시도가 확정 중이면 같은 키로 재시도
    // none: 검증 실패로 선점이 지워진 상태. 최신 계정으로 이유를 안내한다.
    const account = await getAccount(userId);
    if (!account) return { ok: false as const, message: "먼저 챌린저 리그에 참가해 주세요." };
    if (side === "sell") return { ok: false as const, message: "보유 수량보다 많이 팔 수 없어요." };
    const price = priceWith(stock, await demandMap());
    const cost = price * qty;
    return { ok: false as const,
      message: `챌린저 포인트가 ${Math.max(0, cost - account.cash).toLocaleString("ko-KR")}점 부족해요. 최대 ${Math.floor(account.cash / price)}주까지 매수할 수 있어요.` };
  }
  return { ok: false as const,
    message: "동시에 들어온 거래와 겹쳐 처리하지 못했어요. 체결됐는지 확인한 뒤 다시 시도해 주세요." };
}

export async function claimChallengerDividend(userId: string, idempotencyKey?: string) {
  const idemKey = isValidIdempotencyKey(idempotencyKey) ? idempotencyKey : newIdempotencyKey();
  const request = { action: "dividend" as const };
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    // 같은 키로 이미 지급됐으면 중복 지급 없이 기존 지급액 반환
    const priorStored = await storedIdempotency(userId, idemKey);
    const prior = classifyStoredIdempotency(priorStored, request);
    if (prior === "duplicate") {
      return { ok: true as const, due: Number(priorStored!.due), duplicate: true,
        account: await getAccount(userId) };
    }
    if (prior === "conflict") return { ok: false as const, message: IDEMPOTENCY_CONFLICT };
    const account = await getAccount(userId);
    if (!account) return { ok: false as const, message: "먼저 챌린저 리그에 참가해 주세요." };
    if (account.dividendWeek === weekStart) {
      return { ok: false as const, message: "이번 주 배당은 이미 받았어요." };
    }
    const adj = await demandMap();
    const due = Object.entries(account.holdings).reduce((sum, [id, h]) => {
      const s = stockById.get(id);
      return s && s.rank === 1 && s.previousRank === 1 ? sum + Math.round(priceWith(s, adj) * h.qty * 0.02) : sum;
    }, 0);
    if (due <= 0) return { ok: false as const, message: "받을 배당이 없어요. 1위를 유지한 종목 보유자에게 지급돼요." };
    // version 조건부 업데이트: 읽은 뒤 동시 거래/배당이 끼면 실패하고,
    // 선점이 지워진 상태로 다음 시도에서 다시 읽어 재계산한다.
    const queries = buildDividendQueries({
      userId, idemKey, attemptId: newIdempotencyKey(), week: weekStart,
      due, version: account.version,
    });
    const results = await sql!.transaction(queries.map((q) => sql!.query(q.text, q.params)));
    const execRow: any = results[1][0];
    if (Number(execRow?.executed) === 1) {
      return { ok: true as const, due, duplicate: false, account: accountFromRow(userId, execRow) };
    }
    const stored = (results[3][0] ?? null) as StoredIdempotency | null;
    const outcome = classifyStoredIdempotency(stored, request);
    if (outcome === "duplicate") {
      return { ok: true as const, due: Number(stored!.due), duplicate: true,
        account: await getAccount(userId) };
    }
    if (outcome === "conflict") return { ok: false as const, message: IDEMPOTENCY_CONFLICT };
    // pending/none: 상태가 바뀌었으므로 다시 읽어 판단한다
  }
  const account = await getAccount(userId);
  if (account?.dividendWeek === weekStart) {
    return { ok: false as const, message: "이번 주 배당은 이미 받았어요." };
  }
  return { ok: false as const,
    message: "동시에 들어온 거래와 겹쳐 배당을 처리하지 못했어요. 잠시 후 다시 시도해 주세요." };
}

// ---- 시장 스냅샷: 수요, 체결 피드, 순위, 내 계정, 시즌 기록 ----
export async function challengerSnapshot(userId: string | null) {
  // 시즌이 바뀌었으면 지난 시즌 기록부터 확정한다 (실패해도 스냅샷은 반환)
  await finalizePastSeasons().catch((e) => console.error("season finalize failed", e));
  const adj = await demandMap();
  const humans = await humanCount();
  const count = botCountFor(humans);
  const bots = await loadBots(count, adj);
  const accountRows = await sql!`select user_id as "userId", nickname, cash, holdings,
    trades_count as "tradesCount", dividend_claims as "dividendClaims"
    from challenger_accounts where week = ${weekStart}`;
  const entry = (id: string | null, name: string, bot: boolean, me: boolean, cash: number,
    holdings: Record<string, Holding>, trades: number, dividends: number, style = "", fav = "") => {
    const total = valueOf(cash, holdings, adj);
    const profitPct = profitOf(total);
    const score = gradeScore({ profitPct, trades, holdings: Object.keys(holdings).length, dividendClaims: dividends });
    const grade = gradeFor(score.total);
    return { id, cash, trades, dividends, name, bot, me, style, fav,
      profitPct: Math.round(profitPct * 10) / 10,
      totalValue: Math.round(total), gradeName: grade.name, gradeTitle: grade.title,
      gradeColor: grade.color, gradeBg: grade.bg, gradeFrame: grade.frame, score: score.total };
  };
  const ranked = [
    ...accountRows.map((r: any) => entry(r.userId, r.nickname, false,
      userId !== null && r.userId === userId,
      Number(r.cash), cleanHoldings(r.holdings), Number(r.tradesCount), Number(r.dividendClaims))),
    ...bots.map((b) => entry(null, botName(PLAYERS[b.botId].name), true, false, b.cash, b.holdings,
      b.tradesCount, b.dividendClaims, PLAYERS[b.botId].style, PLAYERS[b.botId].favCategoryName)),
  ].sort((a, b) => b.profitPct - a.profitPct || b.totalValue - a.totalValue);
  // 유저 ID·현금 등 내부 필드는 클라이언트 응답에서 제외한다
  const entries = ranked.map(({ id: _id, cash: _cash, trades: _trades, dividends: _div, ...rest }) => rest);
  // 현재 시즌 순위·수익률을 시즌 기록 미리보기로 서버에 남긴다
  const standings: Standing[] = ranked.flatMap((e, i) => e.id ? [{
    userId: e.id, nickname: e.name, rank: i + 1, leagueSize: ranked.length,
    profitPct: e.profitPct, totalValue: e.totalValue, cash: e.cash,
    tradesCount: e.trades, dividendClaims: e.dividends,
  }] : []);
  await recordProvisionalStandings(standings)
    .catch((e) => console.error("season standings record failed", e));

  const feedRows = await sql!`select actor_name as "who", is_bot as "isBot", stock_id as "stockId",
    side, qty, price, extract(epoch from created_at) * 1000 as at
    from challenger_trades where week = ${weekStart} order by created_at desc, id desc limit 30`;
  const feed = feedRows.map((r: any) => {
    const s = stockById.get(r.stockId);
    return { who: r.who, isBot: Boolean(r.isBot), stockId: r.stockId,
      name: s?.name ?? r.stockId, category: s?.categoryName ?? "",
      side: r.side, qty: Number(r.qty), price: Number(r.price), at: Number(r.at) };
  });

  const me = userId ? await getAccount(userId) : null;
  const myTotal = me ? valueOf(me.cash, me.holdings, adj) : null;
  const dividendDue = me && me.dividendWeek !== weekStart
    ? Object.entries(me.holdings).reduce((sum, [id, h]) => {
        const s = stockById.get(id);
        return s && s.rank === 1 && s.previousRank === 1 ? sum + Math.round(priceWith(s, adj) * h.qty * 0.02) : sum;
      }, 0)
    : 0;
  const history = userId
    ? await mySeasonHistory(userId).catch((e) => {
        console.error("season history failed", e); return [] as SeasonResult[]; })
    : [];
  return {
    week: weekStart, humanCount: humans, botCount: count, demandAdj: adj, entries, feed,
    history,
    me: me ? { nickname: me.nickname, cash: me.cash, holdings: me.holdings,
      tradesCount: me.tradesCount, dividendClaims: me.dividendClaims,
      dividendWeek: me.dividendWeek,
      totalValue: Math.round(myTotal!), profitPct: Math.round(profitOf(myTotal!) * 10) / 10,
      dividendDue } : null,
  };
}
