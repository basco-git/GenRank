import { NextRequest, NextResponse } from "next/server";
import { auth, googleLoginEnabled } from "@/lib/server/auth";
import { databaseEnabled } from "@/lib/server/db";
import {
  ensureChallengerTables, tradeChallenger, claimChallengerDividend, challengerSnapshot,
} from "@/lib/server/challenger";

export const dynamic = "force-dynamic";

// 챌린저 시장 거래: { action: "trade", stockId, side, qty } 또는 { action: "dividend" }
// 체결 가격은 서버 공유 수요로 계산하고, 체결은 수요에 반영돼 다른 유저에게도 보인다.
export async function POST(req: NextRequest) {
  if (!googleLoginEnabled || !databaseEnabled) {
    return NextResponse.json({ ok: false, code: "challenger-not-configured",
      message: "구글 로그인과 서버 저장이 아직 설정되지 않았어요. 연습 리그에서 플레이해 주세요." }, { status: 503 });
  }
  const session = await auth().catch(() => null);
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ ok: false, code: "auth-required",
    message: "로그인이 만료됐거나 로그인하지 않았어요. 다시 로그인해 주세요." }, { status: 401 });
  let body: { action?: unknown; stockId?: unknown; side?: unknown; qty?: unknown };
  try { body = await req.json(); } catch {
    return NextResponse.json({ ok: false, message: "요청 형식이 올바르지 않아요." }, { status: 400 });
  }
  try {
    await ensureChallengerTables();
    if (body.action === "dividend") {
      const result = await claimChallengerDividend(userId);
      if (!result.ok) return NextResponse.json({ ok: false, message: result.message }, { status: 400 });
      const snap = await challengerSnapshot(userId);
      return NextResponse.json({ ok: true, due: result.due, mode: "live",
        googleLoginEnabled, databaseEnabled, loggedIn: true, ...snap });
    }
    const stockId = typeof body.stockId === "string" ? body.stockId : "";
    const side = body.side === "buy" || body.side === "sell" ? body.side : null;
    const qty = typeof body.qty === "number" ? Math.floor(body.qty) : 0;
    if (!stockId || !side || qty < 1 || qty > 100_000) {
      return NextResponse.json({ ok: false, message: "거래 정보가 올바르지 않아요." }, { status: 400 });
    }
    const result = await tradeChallenger(userId, stockId, side, qty);
    if (!result.ok) return NextResponse.json({ ok: false, message: result.message }, { status: 400 });
    const snap = await challengerSnapshot(userId);
    return NextResponse.json({ ok: true, price: result.price, mode: "live",
      googleLoginEnabled, databaseEnabled, loggedIn: true, ...snap });
  } catch (e) {
    console.error("challenger trade failed", e);
    return NextResponse.json({ ok: false, code: "challenger-db-delay",
      message: "서버 처리가 늦어 거래를 마치지 못했어요. 체결됐는지 확인한 뒤 다시 시도해 주세요." }, { status: 500 });
  }
}
