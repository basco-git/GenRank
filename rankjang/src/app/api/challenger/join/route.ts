import { NextRequest, NextResponse } from "next/server";
import { auth, googleLoginEnabled } from "@/lib/server/auth";
import { databaseEnabled } from "@/lib/server/db";
import { ensureChallengerTables, joinChallenger, challengerSnapshot } from "@/lib/server/challenger";
import { PLAYERS } from "@/lib/players";

export const dynamic = "force-dynamic";

// 챌린저 리그 참가: 연습 리그와 분리된 시작 포인트 1,000,000점으로 계정을 만든다.
// 이미 참가한 시즌이면 기존 포트폴리오를 유지하고 닉네임만 갱신한다.
export async function POST(req: NextRequest) {
  if (!googleLoginEnabled || !databaseEnabled) {
    return NextResponse.json({ ok: false, code: "challenger-not-configured",
      message: "구글 로그인과 서버 저장이 아직 설정되지 않았어요. 연습 리그에서 플레이해 주세요." }, { status: 503 });
  }
  const session = await auth().catch(() => null);
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ ok: false, code: "auth-required",
    message: "로그인이 만료됐거나 로그인하지 않았어요. 다시 로그인해 주세요." }, { status: 401 });
  let body: { nickname?: unknown } = {};
  try { body = await req.json(); } catch {}
  const nickname = typeof body.nickname === "string" ? body.nickname.trim().slice(0, 12) : "";
  if (nickname.length < 2) return NextResponse.json({ ok: false, message: "닉네임은 2자 이상으로 해주세요." }, { status: 400 });
  if (PLAYERS.some((p) => p.name === nickname)) {
    return NextResponse.json({ ok: false, message: "봇과 같은 닉네임은 쓸 수 없어요." }, { status: 400 });
  }
  try {
    await ensureChallengerTables();
    await joinChallenger(userId, session.user?.email ?? null, nickname);
    const snap = await challengerSnapshot(userId);
    return NextResponse.json({ ok: true, mode: "live", googleLoginEnabled, databaseEnabled, loggedIn: true, ...snap });
  } catch (e) {
    console.error("challenger join failed", e);
    return NextResponse.json({ ok: false, code: "challenger-db-delay",
      message: "서버 처리가 늦어 참가를 마치지 못했어요. 잠시 후 다시 시도해 주세요." }, { status: 500 });
  }
}
