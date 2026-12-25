import { findGroup, findProduct } from "@/lib/data";
import { CODE, fitCode, ROOM_ID, sequelOf } from "@/lib/rooms.mjs";
import { rooms } from "@/lib/rooms-db";
import { AFTER } from "@/lib/sequel.mjs";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ id: string }> };
const reply = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(_req: Request, { params }: Props) {
  const { id } = await params;
  if (!rooms) return reply({ reason: "no-store" }, 503);
  if (!ROOM_ID.test(id)) return reply({ reason: "not-found" }, 404);
  try {
    const room = await rooms.get(id);
    return room ? reply({ code: fitCode(room.code, findGroup(room.grp)?.situations.length ?? 0), sequel: sequelOf(room) }) : reply({ reason: "not-found" }, 404);
  } catch (e) {
    console.error("답 저장소:", (e as Error).message);
    return reply({ reason: "failed" }, 503);
  }
}

export async function POST(req: Request, { params }: Props) {
  const { id } = await params;
  if (!rooms) return reply({ reason: "no-store" }, 503);
  if (!ROOM_ID.test(id)) return reply({ reason: "not-found" }, 404);
  const body = await req.json().catch(() => null);
  // 제2화: 자녀가 살 날을 잡거나 취소하고, 부모님이 써 본 소감을 누른다.
  if (body?.do === "buy" || body?.do === "say") try {
    const room = await rooms.get(id);
    if (!room) return reply({ reason: "not-found" }, 404);
    const group = findGroup(room.grp);
    if (body.do === "buy" ? !(body.product === null || (typeof body.product === "string" && Number.isInteger(body.days) && body.days >= 0 && body.days <= 14 && group && findProduct(group, body.product))) : typeof body.word !== "string" || !Object.hasOwn(AFTER, body.word)) return reply({ reason: "bad-request" }, 400);
    const done = body.do === "buy" ? await rooms.buy(id, body.product, body.days) : await rooms.say(id, body.word);
    const next = done && await rooms.get(id);
    return next ? reply({ sequel: sequelOf(next) }) : reply({ reason: "bad-request" }, 400);
  } catch (e) {
    console.error("답 저장소:", (e as Error).message);
    return reply({ reason: "failed" }, 503);
  }
  if (typeof body?.code !== "string" || !CODE.test(body.code) || !/[1-3]/.test(body.code)) return reply({ reason: "bad-request" }, 400);
  try {
    const room = await rooms.get(id);
    if (!room) return reply({ reason: "not-found" }, 404);
    if (findGroup(room.grp)?.situations.length !== body.code.length) return reply({ reason: "bad-request" }, 400);
    return (await rooms.answer(id, body.code)) ? reply({ ok: true }) : reply({ reason: "not-found" }, 404);
  } catch (e) {
    console.error("답 저장소:", (e as Error).message);
    return reply({ reason: "failed" }, 503);
  }
}
