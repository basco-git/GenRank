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
