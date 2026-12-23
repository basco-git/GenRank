import { NextResponse } from "next/server";
import { auth, googleLoginEnabled } from "@/lib/server/auth";
import { databaseEnabled } from "@/lib/server/db";
import { weekStart } from "@/lib/market";
import { ensureChallengerTables, advanceBots, challengerSnapshot } from "@/lib/server/challenger";

export const dynamic = "force-dynamic";

// 챌린저 리그 전용 시장 스냅샷. 폴링할 때마다 봇 시장을 전진시키고
// 공유 수요·체결 피드·순위·내 계정을 돌려준다. 연습 리그 점수는 반영되지 않는다.
export async function GET() {
  if (!databaseEnabled) {
    return NextResponse.json({ mode: "simulation", week: weekStart, googleLoginEnabled,
      databaseEnabled, loggedIn: false, entries: [], feed: [], demandAdj: {}, me: null, history: [] });
  }
  try {
    await ensureChallengerTables();
    const session = googleLoginEnabled ? await auth().catch(() => null) : null;
    const userId = session?.user?.id ?? null;
    await advanceBots();
    const snap = await challengerSnapshot(userId);
    return NextResponse.json({ mode: "live", googleLoginEnabled, databaseEnabled,
      loggedIn: Boolean(userId), ...snap });
  } catch (e) {
    console.error("challenger snapshot failed", e);
    return NextResponse.json({ mode: "error", week: weekStart, googleLoginEnabled,
      databaseEnabled, loggedIn: false, entries: [], feed: [], demandAdj: {}, me: null, history: [],
      error: "challenger-market-failed" }, { status: 500 });
  }
}
