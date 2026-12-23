import { NextResponse } from "next/server";
import { databaseEnabled } from "@/lib/server/db";
import { googleLoginEnabled, auth } from "@/lib/server/auth";
import { weekStart } from "@/lib/market";
import { ensureChallengerTables, advanceBots, challengerSnapshot } from "@/lib/server/challenger";

export const dynamic = "force-dynamic";

// 실제 유저 리그 순위. 챌린저 전용 시장에서 집계하며 연습 리그 점수는 반영되지 않는다.
// 전체 스냅샷(수요·체결·내 계정)은 /api/challenger를 쓴다.
export async function GET() {
  if (!databaseEnabled) {
    return NextResponse.json({ mode: "simulation", week: weekStart, entries: [], googleLoginEnabled, databaseEnabled, loggedIn: false });
  }
  try {
    await ensureChallengerTables();
    const session = googleLoginEnabled ? await auth().catch(() => null) : null;
    const userId = session?.user?.id ?? null;
    await advanceBots();
    const snap = await challengerSnapshot(userId);
    return NextResponse.json({ mode: "live", week: snap.week,
      entries: snap.entries.filter((e) => !e.bot).map((e) => ({
        nickname: e.name, profitPct: e.profitPct, totalValue: e.totalValue, me: e.me })),
      googleLoginEnabled, databaseEnabled, loggedIn: Boolean(userId) });
  } catch {
    return NextResponse.json({ mode: "simulation", week: weekStart, entries: [], error: "league-query-failed", googleLoginEnabled, databaseEnabled });
  }
}
