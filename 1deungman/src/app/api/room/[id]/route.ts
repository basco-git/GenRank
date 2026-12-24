import { findGroup } from "@/lib/data";
import { CODE, fitCode, ROOM_ID } from "@/lib/rooms.mjs";
import { rooms } from "@/lib/rooms-db";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ id: string }> };
const reply = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(_req: Request, { params }: Props) {
  const { id } = await params;
  if (!rooms) return reply({ reason: "no-store" }, 503);
  if (!ROOM_ID.test(id)) return reply({ reason: "not-found" }, 404);
  try {
    const room = await rooms.get(id);
    return room ? reply({ code: fitCode(room.code, findGroup(room.grp)?.situations.length ?? 0) }) : reply({ reason: "not-found" }, 404);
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
