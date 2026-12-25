import { findGroup } from "@/lib/data";
import { saidOf } from "@/lib/duels.mjs";
import { ASK } from "@/lib/family.mjs";
import { duelScore } from "@/lib/score.mjs";
import { fitCode, ROOM_ID } from "@/lib/rooms.mjs";
import { duels, rooms } from "@/lib/rooms-db";

export const dynamic = "force-dynamic";
const reply = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

// 자녀가 대결을 연다. 자녀가 찍은 말은 점수만 세고 저장하지 않는다.
export async function POST(req: Request) {
  if (!rooms || !duels) return reply({ reason: "no-store" }, 503);
  const body = await req.json().catch(() => null);
  if (typeof body?.room !== "string" || !ROOM_ID.test(body.room) || !Array.isArray(body.guess)) return reply({ reason: "bad-request" }, 400);
  try {
    const room = await rooms.get(body.room);
    const group = room && findGroup(room.grp);
    const code = room && group && fitCode(room.code, group.situations.length);
    if (!room || !group || !code) return reply({ reason: "not-found" }, 404);
    const said = saidOf(group.situations, code, ASK[group.slug as keyof typeof ASK].says);
    return reply({ id: await duels.open({ room: body.room, grp: room.grp, who: room.who, code, first: body.guess.length ? duelScore(body.guess, said) : null }) });
  } catch (e) {
    console.error("대결 저장소:", (e as Error).message);
    return reply({ reason: "failed" }, 503);
  }
}

export async function GET(req: Request) {
  const room = new URL(req.url).searchParams.get("room") ?? "";
  if (!duels) return reply({ reason: "no-store" }, 503);
  if (!ROOM_ID.test(room)) return reply({ reason: "bad-request" }, 400);
  try { return reply({ plays: await duels.plays(room) }); } catch (e) {
    console.error("대결 저장소:", (e as Error).message);
    return reply({ reason: "failed" }, 503);
  }
}
