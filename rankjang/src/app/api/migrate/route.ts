import { NextRequest, NextResponse } from "next/server";
import { auth, googleLoginEnabled } from "@/lib/server/auth";
import { sql, databaseEnabled } from "@/lib/server/db";
import { weekStart } from "@/lib/market";

export const dynamic = "force-dynamic";

// 게스트 기록을 로그인 계정으로 이전한다. 로그인+DB가 모두 있을 때만 동작한다.
// 본문: { state: 게임 상태, profitPct: number, totalValue: number }
export async function POST(req: NextRequest) {
  if (!googleLoginEnabled || !databaseEnabled || !sql) {
    return NextResponse.json({ ok: false, mode: "guest", message: "구글 로그인과 서버 저장이 아직 설정되지 않았어요." }, { status: 200 });
  }
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ ok: false, message: "로그인이 필요해요." }, { status: 401 });

  let body: { state?: Record<string, unknown>; profitPct?: number; totalValue?: number };
  try { body = await req.json(); } catch { return NextResponse.json({ ok: false, message: "요청 형식이 올바르지 않아요." }, { status: 400 }); }
  const state = body.state;
  if (!state || typeof state !== "object" || Array.isArray(state)) {
    return NextResponse.json({ ok: false, message: "게임 기록이 비어 있어요." }, { status: 400 });
  }
  const nickname = typeof state.nickname === "string" && state.nickname.trim() ? state.nickname.slice(0, 12) : "랭크장유저";
  const cash = typeof state.cash === "number" && Number.isFinite(state.cash) ? Math.max(0, Math.round(state.cash)) : 1_000_000;
  const profitPct = typeof body.profitPct === "number" && Number.isFinite(body.profitPct) ? body.profitPct : 0;
  const totalValue = typeof body.totalValue === "number" && Number.isFinite(body.totalValue) ? Math.round(body.totalValue) : cash;

  await sql`insert into users (id, email, nickname) values (${userId}, ${session.user?.email ?? null}, ${nickname})
    on conflict (id) do update set email = excluded.email, nickname = excluded.nickname`;
  await sql`insert into game_states (user_id, state, updated_at) values (${userId}, ${JSON.stringify(state)}::jsonb, now())
    on conflict (user_id) do update set state = excluded.state, updated_at = now()`;
  await sql`insert into portfolios (user_id, cash, holdings, updated_at)
    values (${userId}, ${cash}, ${JSON.stringify(state.holdings ?? {})}::jsonb, now())
    on conflict (user_id) do update set cash = excluded.cash, holdings = excluded.holdings, updated_at = now()`;
  await sql`insert into rooms (user_id, items, placed, background, owned_backgrounds, room_size, spent, updated_at)
    values (${userId}, ${JSON.stringify(state.roomItems ?? [])}::jsonb, ${JSON.stringify(state.roomPlaced ?? {})}::jsonb,
      ${typeof state.roomBackground === "string" ? state.roomBackground : "room"},
      ${JSON.stringify(state.ownedBackgrounds ?? ["room"])}::jsonb,
      ${typeof state.roomSize === "number" ? state.roomSize : 0},
      ${typeof state.roomSpent === "number" ? Math.round(state.roomSpent) : 0}, now())
    on conflict (user_id) do update set items = excluded.items, placed = excluded.placed,
      background = excluded.background, owned_backgrounds = excluded.owned_backgrounds,
      room_size = excluded.room_size, spent = excluded.spent, updated_at = now()`;
  await sql`insert into season_entries (user_id, week, nickname, profit_pct, total_value, updated_at)
    values (${userId}, ${weekStart}, ${nickname}, ${profitPct}, ${totalValue}, now())
    on conflict (user_id, week) do update set nickname = excluded.nickname,
      profit_pct = excluded.profit_pct, total_value = excluded.total_value, updated_at = now()`;

  return NextResponse.json({ ok: true, mode: "live", week: weekStart });
}
