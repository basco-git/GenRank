import { NextResponse } from "next/server";
import { sql, databaseEnabled } from "@/lib/server/db";
import { weekStart } from "@/lib/market";

export const dynamic = "force-dynamic";

// 실제 유저 리그. DB가 없으면 게스트/시뮬레이션 모드임을 알린다.
export async function GET() {
  if (!databaseEnabled || !sql) {
    return NextResponse.json({ mode: "simulation", week: weekStart, entries: [] });
  }
  try {
    const entries = await sql`
      select user_id as "userId", nickname, profit_pct as "profitPct", total_value as "totalValue"
      from season_entries where week = ${weekStart}
      order by profit_pct desc limit 200`;
    return NextResponse.json({ mode: "live", week: weekStart, entries });
  } catch {
    return NextResponse.json({ mode: "simulation", week: weekStart, entries: [], error: "league-query-failed" });
  }
}
