-- 랭크장 서버 스키마 (Neon Postgres). DATABASE_URL 설정 후 한 번 실행한다.
-- 게스트 기록 이전은 game_states 스냅샷으로 받고, 리그 경쟁은 season_entries로 집계한다.
create table if not exists users (
  id text primary key,              -- 구글 계정 sub
  email text,
  nickname text not null default '랭크장유저',
  created_at timestamptz not null default now()
);

-- 게스트에서 이전한 전체 게임 상태 스냅샷 (포트폴리오·방·기록 포함)
create table if not exists game_states (
  user_id text primary key references users(id) on delete cascade,
  state jsonb not null,
  updated_at timestamptz not null default now()
);

-- 정규화 테이블: 서버 검증·집계용 (스냅샷에서 파생해 채운다)
create table if not exists portfolios (
  user_id text primary key references users(id) on delete cascade,
  cash bigint not null default 1000000,
  holdings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists trades (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  stock_id text not null,
  side text not null check (side in ('buy', 'sell')),
  qty int not null check (qty > 0),
  price bigint not null check (price > 0),
  created_at timestamptz not null default now()
);
create index if not exists trades_user_idx on trades (user_id, created_at desc);

create table if not exists rooms (
  user_id text primary key references users(id) on delete cascade,
  items jsonb not null default '[]'::jsonb,
  placed jsonb not null default '{}'::jsonb,
  background text not null default 'room',
  owned_backgrounds jsonb not null default '["room"]'::jsonb,
  room_size int not null default 0,
  spent bigint not null default 0,
  updated_at timestamptz not null default now()
);

-- 실제 유저 리그: 주차별 수익률 순위
create table if not exists season_entries (
  user_id text not null references users(id) on delete cascade,
  week text not null,
  nickname text not null,
  profit_pct double precision not null default 0,
  total_value bigint not null default 1000000,
  updated_at timestamptz not null default now(),
  primary key (user_id, week)
);
create index if not exists season_entries_week_idx on season_entries (week, profit_pct desc);

-- 챌린저 리그 전용 시장: 연습 리그와 분리된 서버 포트폴리오·공유 수요·체결.
-- 앱이 첫 사용 때 자동 생성하므로 다시 실행하지 않아도 된다.
create table if not exists challenger_meta (
  week text primary key,
  last_bot_tick timestamptz not null default 'epoch'
);
create table if not exists challenger_accounts (
  user_id text primary key,
  week text not null,
  nickname text not null default '랭크장유저',
  cash bigint not null default 1000000,
  holdings jsonb not null default '{}'::jsonb,
  trades_count int not null default 0,
  dividend_claims int not null default 0,
  dividend_week text,
  version int not null default 0,  -- 동시성 제어: 거래·배당·참가 때마다 증가
  updated_at timestamptz not null default now()
);
-- 기존 DB에는 앱이 첫 사용 때 alter table로 version 컬럼을 추가한다.
create table if not exists challenger_bots (
  week text not null,
  bot_id int not null,
  cash bigint not null default 1000000,
  holdings jsonb not null default '{}'::jsonb,
  trades_count int not null default 0,
  dividend_claims int not null default 0,
  updated_at timestamptz not null default now(),
  primary key (week, bot_id)
);
create table if not exists challenger_demand (
  week text not null,
  stock_id text not null,
  adj double precision not null default 0,
  updated_at timestamptz not null default now(),
  primary key (week, stock_id)
);
create table if not exists challenger_trades (
  id bigserial primary key,
  week text not null,
  actor_id text not null,
  actor_name text not null,
  is_bot boolean not null default false,
  stock_id text not null,
  side text not null check (side in ('buy','sell')),
  qty int not null,
  price bigint not null,
  created_at timestamptz not null default now()
);
create index if not exists challenger_trades_week_idx on challenger_trades (week, created_at desc);

-- 챌린저 시즌 기록: 진행 중에는 현재 순위·수익률 미리보기를 남기고,
-- 측정 주가 바뀌면 지난 시즌 행을 finalized=true로 확정한다.
-- 앱이 첫 사용 때 자동 생성하므로 다시 실행하지 않아도 된다.
create table if not exists challenger_season_results (
  week text not null,
  user_id text not null,
  nickname text not null,
  final_rank int,
  league_size int,
  profit_pct double precision,
  total_value bigint,
  cash bigint,
  trades_count int not null default 0,
  dividend_claims int not null default 0,
  finalized boolean not null default false,
  finalized_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (week, user_id)
);
create index if not exists challenger_season_results_week_idx
  on challenger_season_results (week, final_rank);

-- 챌린저 거래 멱등 키 선점: 같은 키 재요청은 중복 체결 없이 기존 결과를
-- 돌려준다. 검증 실패 시 선점 행은 같은 트랜잭션에서 지워지고, 완료 행은
-- 30일 뒤 앱이 정리한다. 앱이 첫 사용 때 자동 생성한다.
create table if not exists challenger_idempotency (
  user_id text not null,
  idem_key text not null,
  week text not null,
  action text not null check (action in ('trade','dividend')),
  stock_id text,
  side text,
  qty int,
  price bigint,
  due bigint,
  status text not null default 'pending' check (status in ('pending','completed')),
  attempt_id text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, idem_key)
);
create index if not exists challenger_idempotency_created_idx
  on challenger_idempotency (created_at);
