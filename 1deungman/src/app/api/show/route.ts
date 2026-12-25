import { ROOM_ID } from "@/lib/rooms.mjs";
import { rooms, shows } from "@/lib/rooms-db";
import { jpegOf } from "@/lib/shows.mjs";

export const dynamic = "force-dynamic";
const reply = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

// 부모님이 고른 사진 한 장을 맡는다. photo가 null이면 지운다. 방 번호를 아는 부모님과 자녀만 할 수 있다.
export async function POST(req: Request) {
  if (!rooms || !shows) return reply({ reason: "no-store" }, 503);
  const body = await req.json().catch(() => null);
  if (typeof body?.room !== "string" || !ROOM_ID.test(body.room)) return reply({ reason: "bad-request" }, 400);
  try {
    const room = await rooms.get(body.room);
    if (!room?.bought) return reply({ reason: "not-found" }, 404);
    if (body.photo === null) { await shows.drop(body.room); return reply({ id: null }); }
    const photo = jpegOf(body.photo);
    if (!photo) return reply({ reason: "bad-photo" }, 400);
    const id = await shows.put({ room: body.room, grp: room.grp, who: room.who, product: room.bought, photo });
    return id ? reply({ id }) : reply({ reason: "busy" }, 429);
  } catch (e) {
    console.error("자랑 사진:", (e as Error).message);
    return reply({ reason: "failed" }, 503);
  }
}
