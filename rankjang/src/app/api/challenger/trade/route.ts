import { NextRequest, NextResponse } from "next/server";
import { auth, googleLoginEnabled } from "@/lib/server/auth";
import { databaseEnabled } from "@/lib/server/db";
import {
  ensureChallengerTables, tradeChallenger, claimChallengerDividend, challengerSnapshot,
} from "@/lib/server/challenger";
import { isValidIdempotencyKey } from "@/lib/concurrency.mjs";

export const dynamic = "force-dynamic";

// 챌린저 시장 거래: { action: "trade", stockId, side, qty, idempotencyKey }
// 또는 { action: "dividend", idempotencyKey }
// 클라이언트가 거래마다 멱등 키를 만들어 보내고, 같은 키 재요청은
// 중복 체결 없이 기존 결과(duplicate: true)를 돌려준다.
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
  let body: { action?: unknown; stockId?: unknown; side?: unknown; qty?: unknown;
    idempotencyKey?: unknown };
  try { body = await req.json(); } catch {
    return NextResponse.json({ ok: false, message: "요청 형식이 올바르지 않아요." }, { status: 400 });
  }
  // 멱등 키는 선택 사항(구버전 클라이언트 호환)이지만, 보냈다면 형식이 맞아야 한다
  if (body.idempotencyKey !== undefined && !isValidIdempotencyKey(body.idempotencyKey)) {
    return NextResponse.json({ ok: false, message: "멱등 키 형식이 올바르지 않아요." }, { status: 400 });
  }
  const idempotencyKey = typeof body.idempotencyKey === "string" ? body.idempotencyKey : undefined;
  try {
    await ensureChallengerTables();
    if (body.action === "dividend") {
      const result = await claimChallengerDividend(userId, idempotencyKey);
      if (!result.ok) return NextResponse.json({ ok: false, message: result.message }, { status: 400 });
      const snap = await challengerSnapshot(userId);
      return NextResponse.json({ ok: true, due: result.due, duplicate: result.duplicate,
        mode: "live", googleLoginEnabled, databaseEnabled, loggedIn: true, ...snap });
    }
    const stockId = typeof body.stockId === "string" ? body.stockId : "";
    const side = body.side === "buy" || body.side === "sell" ? body.side : null;
    const qty = typeof body.qty === "number" ? Math.floor(body.qty) : 0;
    if (!stockId || !side || qty < 1 || qty > 100_000) {
      return NextResponse.json({ ok: false, message: "거래 정보가 올바르지 않아요." }, { status: 400 });
    }
    const result = await tradeChallenger(userId, stockId, side, qty, idempotencyKey);
    if (!result.ok) return NextResponse.json({ ok: false, message: result.message }, { status: 400 });
    const snap = await challengerSnapshot(userId);
    return NextResponse.json({ ok: true, price: result.price, duplicate: result.duplicate,
      mode: "live", googleLoginEnabled, databaseEnabled, loggedIn: true, ...snap });
  } catch (e) {
    console.error("challenger trade failed", e);
    return NextResponse.json({ ok: false, code: "challenger-db-delay",
      message: "서버 처리가 늦어 거래를 마치지 못했어요. 같은 요청으로 다시 보내면 중복 체결 없이 결과를 확인할 수 있어요." }, { status: 500 });
  }
}
