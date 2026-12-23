// 챌린저 거래 동시성·멱등성 순수 로직과 원자 SQL 빌더.
//
// 설계 (서버 실행은 src/lib/server/challenger.ts):
// - Neon serverless HTTP 드라이버는 세션(대화형 트랜잭션)이 없고,
//   sql.transaction([...]) 비대화형 배치 트랜잭션만 지원한다. 그래서
//   "읽기 → JS 계산 → 덮어쓰기" 대신, 한 배치 트랜잭션 안에서
//   조건부·상대 업데이트만으로 거래를 확정한다.
// - 멱등 키 선점 행(challenger_idempotency, PK user_id+idem_key)을 먼저
//   insert ... on conflict do nothing 한다. 같은 키 재요청은 선점에
//   실패해 이후 문장이 전부 no-op이 되고, 저장된 기존 결과를 돌려준다.
//   검증 실패(포인트 부족 등)로 체결이 안 되면 선점 행을 같은
//   트랜잭션에서 지워, 같은 키 재시도가 다시 실행될 수 있게 한다.
// - 계정 업데이트는 현금·보유(jsonb)를 DB 안에서 현재 행 값 기준으로
//   상대 계산하고, 매수는 cash >= 체결금액, 매도는 보유수량 >= 수량을
//   WHERE 조건으로 건다. 두 탭 동시 거래는 계정 행 잠금으로 직렬화되고,
//   뒤 거래는 앞 거래 반영 후 값으로 조건을 다시 평가하므로
//   덮어쓰기·이중 지출이 생기지 않는다.
// - 체결가는 수요 조정(challenger_demand)을 읽어 SQL 안에서 계산해
//   가격·잔액 검사가 같은 문장 스냅샷을 쓴다. JS 거울 함수는
//   priceFromAdj이며 테스트로 공식 일치를 확인한다.
// - 수요 누적·체결 기록은 선점 행이 completed일 때만 실행되는
//   insert ... select 가드로 묶어, 계정·수요·기록이 한 트랜잭션으로
//   함께 확정되거나 함께 롤백된다.
// - 배당은 지급액 계산이 보유 종목 가격 합산이라 JS에서 계산하되,
//   계정 version 조건부 업데이트로 한 번만 지급한다. 동시 거래로
//   version이 바뀌면 선점을 지우고 다시 읽어 재계산한다(최대 3회).
// - 봇 틱 선점(challenger_meta 조건부 업데이트)과 수요 누적 upsert는
//   기존 원자 방식을 유지한다.
//
// 이 파일의 SQL 빌더는 { text, params }를 돌려준다. 서버는
// sql.transaction(queries.map(q => sql.query(q.text, q.params)))로 실행하고,
// scripts/test-concurrency-db.mjs는 같은 SQL을 로컬 Postgres(PGlite)에서
// 그대로 실행해 검증한다.

const IDEMPOTENCY_KEY_RE = /^[A-Za-z0-9][A-Za-z0-9_-]{7,127}$/;

export function isValidIdempotencyKey(key) {
  return typeof key === "string" && IDEMPOTENCY_KEY_RE.test(key);
}

// 거래 한 건마다 클라이언트가 새로 만드는 멱등 키. 같은 요청 재전송
// (타임아웃 후 재시도)에는 같은 키를 다시 써야 중복 체결이 막힌다.
export function newIdempotencyKey() {
  const uuid = globalThis.crypto?.randomUUID?.();
  if (uuid) return uuid;
  // randomUUID가 없는 구형 브라우저 폴백 (형식은 검증 규칙을 만족)
  let out = "";
  for (let i = 0; i < 32; i++) out += Math.floor(Math.random() * 16).toString(16);
  return `${out.slice(0, 8)}-${out.slice(8, 12)}-4${out.slice(13, 16)}-a${out.slice(17, 20)}-${out.slice(20)}`;
}

// 체결 한 건의 수요 영향(%p): 방향 × clamp(수량 × 0.04, 0.1, 1.5)
export const impactPct = (qty) => Math.max(0.1, Math.min(1.5, qty * 0.04));

// 총 수요 변동(브리핑 신호 + 체결 조정)이 ±20%를 넘지 않는 조정 범위
export function demandBounds(signal) {
  return { lo: -20 - signal, hi: 20 - signal };
}

// 수요 조정 누적의 JS 거울: SQL least(hi, greatest(lo, adj + delta))와 같다.
export function accumulateDemandAdj(signal, adj, delta) {
  const { lo, hi } = demandBounds(signal);
  return Math.min(hi, Math.max(lo, adj + delta));
}

// 현재가의 JS 거울: SQL 체결가 식과 같은 공식.
// 현재가 = max(10, round(기준가 × (1 + clamp(신호 + 조정, -20, 20) / 100)))
export function priceFromAdj(basePrice, signal, adj) {
  const demand = Math.max(-20, Math.min(20, signal + adj));
  return Math.max(10, Math.round(basePrice * (1 + demand / 100)));
}

// 저장된 멱등 행과 이번 요청을 비교해 다음 행동을 정한다.
// - none: 저장 행 없음 → 실행 가능(또는 검증 실패로 선점이 지워진 상태)
// - duplicate: 같은 키·같은 내용으로 이미 완료 → 기존 결과 반환
// - conflict: 같은 키인데 내용이 다름 → 오류 (키 재사용 실수)
// - pending: 다른 시도가 아직 확정 전 → 잠시 후 같은 키로 재시도
export function classifyStoredIdempotency(stored, request) {
  if (!stored) return "none";
  if (stored.status !== "completed") return "pending";
  if (stored.action !== request.action) return "conflict";
  if (request.action === "trade") {
    const same = stored.stockId === request.stockId
      && stored.side === request.side
      && Number(stored.qty) === Number(request.qty);
    return same ? "duplicate" : "conflict";
  }
  return "duplicate"; // dividend는 내용이 하나뿐
}

const STORED_SELECT = `select action, stock_id as "stockId", side, qty, price, due,
  status, attempt_id as "attemptId", week
  from challenger_idempotency where user_id = $1 and idem_key = $2`;

const CLEANUP_PENDING = `delete from challenger_idempotency
  where user_id = $1 and idem_key = $2 and attempt_id = $3 and status = 'pending'
  returning idem_key`;

// 거래 배치 트랜잭션 문장들. 순서: 선점 → 계정 조건부 업데이트+완료 표시
// → 수요 누적 → 체결 기록 → 실패 시 선점 정리 → 저장 행 조회.
// 어느 문장이 실패해도 전체가 롤백된다.
export function buildTradeQueries({ userId, idemKey, attemptId, week, stockId, side, qty, basePrice, signal }) {
  const delta = impactPct(qty) * (side === "buy" ? 1 : -1);
  const { lo, hi } = demandBounds(signal);
  const initialAdj = accumulateDemandAdj(signal, 0, delta);
  const heldQty = `coalesce(((a.holdings -> $5::text) ->> 'qty')::int, 0)`;
  const heldAvg = `coalesce(((a.holdings -> $5::text) ->> 'avg')::double precision, 0)`;
  const holdingsExpr = side === "buy"
    ? `jsonb_set(a.holdings, array[$5::text], jsonb_build_object(
        'qty', ${heldQty} + $6::int,
        'avg', (${heldAvg} * ${heldQty} + (select price from p) * $6::bigint)::double precision
               / (${heldQty} + $6::int)))`
    : `case when ${heldQty} - $6::int <= 0
        then a.holdings - $5::text
        else jsonb_set(a.holdings, array[$5::text], jsonb_build_object(
          'qty', ((a.holdings -> $5::text) ->> 'qty')::int - $6::int,
          'avg', ${heldAvg}))
      end`;
  const fundsCond = side === "buy"
    ? `a.cash >= (select price from p) * $6::bigint`
    : `${heldQty} >= $6::int`;
  return [
    {
      text: `insert into challenger_idempotency
          (user_id, idem_key, week, action, stock_id, side, qty, status, attempt_id)
        values ($1, $2, $3, 'trade', $4, $5, $6, 'pending', $7)
        on conflict (user_id, idem_key) do nothing
        returning idem_key`,
      params: [userId, idemKey, week, stockId, side, qty, attemptId],
    },
    {
      // 체결가는 수요 조정을 읽어 이 문장 안에서 계산한다(priceFromAdj와 동일 공식).
      // 계정 행 잠금으로 동시 거래가 직렬화되고, 뒤 거래는 갱신된 현금·보유로
      // 조건을 다시 평가한다(READ COMMITTED 재평가).
      text: `with p as (
          select greatest(10, round($7::double precision * (1 + least(20::double precision,
            greatest(-20::double precision, $8::double precision + coalesce(
              (select adj from challenger_demand where week = $4 and stock_id = $5),
              0::double precision))) / 100::double precision)))::bigint as price
        ),
        acct as (
          update challenger_accounts a set
            cash = a.cash + $9::bigint * (select price from p) * $6::bigint,
            holdings = ${holdingsExpr},
            trades_count = a.trades_count + 1,
            version = a.version + 1,
            updated_at = now()
          where a.user_id = $1 and a.week = $4
            and exists (select 1 from challenger_idempotency i
              where i.user_id = $1 and i.idem_key = $2
                and i.attempt_id = $3 and i.status = 'pending')
            and ${fundsCond}
          returning a.nickname, a.cash, a.holdings, a.trades_count,
            a.dividend_claims, a.dividend_week, a.version
        ),
        mark as (
          update challenger_idempotency i
          set status = 'completed', price = (select price from p)
          where i.user_id = $1 and i.idem_key = $2 and i.attempt_id = $3
            and exists (select 1 from acct)
          returning i.price
        )
        select (select price from p) as price,
          (select count(*)::int from acct) as executed,
          (select nickname from acct) as nickname,
          (select cash from acct) as cash,
          (select holdings from acct) as holdings,
          (select trades_count from acct) as "tradesCount",
          (select dividend_claims from acct) as "dividendClaims",
          (select dividend_week from acct) as "dividendWeek",
          (select version from acct) as version`,
      params: [userId, idemKey, attemptId, week, stockId, qty, basePrice, signal, side === "buy" ? -1 : 1],
    },
    {
      // 수요 누적: 체결이 확정된 경우에만, 범위 제한을 SQL 안에서 적용해 원자 누적
      text: `insert into challenger_demand (week, stock_id, adj)
        select $4, $5, $6::double precision
        from challenger_idempotency i
        where i.user_id = $1 and i.idem_key = $2
          and i.attempt_id = $3 and i.status = 'completed'
        on conflict (week, stock_id) do update
        set adj = least($8::double precision,
              greatest($7::double precision, challenger_demand.adj + $9::double precision)),
            updated_at = now()
        returning stock_id`,
      params: [userId, idemKey, attemptId, week, stockId, initialAdj, lo, hi, delta],
    },
    {
      text: `insert into challenger_trades
          (week, actor_id, actor_name, is_bot, stock_id, side, qty, price)
        select $4, $1, a.nickname, false, $5, $6, $7::int, i.price
        from challenger_idempotency i
        join challenger_accounts a on a.user_id = i.user_id
        where i.user_id = $1 and i.idem_key = $2
          and i.attempt_id = $3 and i.status = 'completed'
        returning id`,
      params: [userId, idemKey, attemptId, week, stockId, side, qty],
    },
    { text: CLEANUP_PENDING, params: [userId, idemKey, attemptId] },
    { text: STORED_SELECT, params: [userId, idemKey] },
  ];
}

// 배당 배치 트랜잭션 문장들. 지급액(due)은 JS에서 계산해 넘기고,
// version + dividend_week 조건부 업데이트로 한 번만 지급한다.
export function buildDividendQueries({ userId, idemKey, attemptId, week, due, version }) {
  return [
    {
      text: `insert into challenger_idempotency
          (user_id, idem_key, week, action, due, status, attempt_id)
        values ($1, $2, $3, 'dividend', $4, 'pending', $5)
        on conflict (user_id, idem_key) do nothing
        returning idem_key`,
      params: [userId, idemKey, week, due, attemptId],
    },
    {
      text: `with acct as (
          update challenger_accounts a set
            cash = a.cash + $5::bigint,
            dividend_claims = a.dividend_claims + 1,
            dividend_week = $4,
            version = a.version + 1,
            updated_at = now()
          where a.user_id = $1 and a.week = $4 and a.version = $6::int
            and a.dividend_week is distinct from $4
            and exists (select 1 from challenger_idempotency i
              where i.user_id = $1 and i.idem_key = $2
                and i.attempt_id = $3 and i.status = 'pending')
          returning a.nickname, a.cash, a.holdings, a.trades_count,
            a.dividend_claims, a.dividend_week, a.version
        ),
        mark as (
          update challenger_idempotency i set status = 'completed'
          where i.user_id = $1 and i.idem_key = $2 and i.attempt_id = $3
            and exists (select 1 from acct)
          returning i.due
        )
        select (select count(*)::int from acct) as executed,
          (select nickname from acct) as nickname,
          (select cash from acct) as cash,
          (select holdings from acct) as holdings,
          (select trades_count from acct) as "tradesCount",
          (select dividend_claims from acct) as "dividendClaims",
          (select dividend_week from acct) as "dividendWeek",
          (select version from acct) as version`,
      params: [userId, idemKey, attemptId, week, due, version],
    },
    { text: CLEANUP_PENDING, params: [userId, idemKey, attemptId] },
    { text: STORED_SELECT, params: [userId, idemKey] },
  ];
}
