import { NextResponse } from "next/server";
import { sql, databaseEnabled } from "@/lib/server/db";
import { googleLoginEnabled, auth } from "@/lib/server/auth";
import { weekStart } from "@/lib/market";

export const dynamic = "force-dynamic";

// 실제 유저 리그. DB가 없으면 게스트/시뮬레이션 모드임을 알린다.
export async function GET() {
  if (!databaseEnabled || !sql) {
    return NextResponse.json({ mode: "simulation", week: weekStart, entries: [], googleLoginEnabled, databaseEnabled, loggedIn: false });
  }
  try {
    const session = googleLoginEnabled ? await auth().catch(() => null) : null;
    const myId = session?.user?.id ?? null;
    const rows = await sql`
      select user_id as "userId", nickname, profit_pct as "profitPct", total_value as "totalValue"
      from season_entries where week = ${weekStart}
      order by profit_pct desc limit 200`;
    const entries = rows.map((r: any) => ({ ...r, me: myId !== null && r.userId === myId }));
    return NextResponse.json({ mode: "live", week: weekStart, entries, googleLoginEnabled, databaseEnabled, loggedIn: Boolean(myId) });
  } catch {
    return NextResponse.json({ mode: "simulation", week: weekStart, entries: [], error: "league-query-failed", googleLoginEnabled, databaseEnabled });
  }
}
