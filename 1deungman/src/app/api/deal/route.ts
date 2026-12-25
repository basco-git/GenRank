import { findGroup, findProduct } from "@/lib/data";
import { DEAL_ID } from "@/lib/deal.mjs";
import { ASK, WHO } from "@/lib/family.mjs";
import { deals, rooms } from "@/lib/rooms-db";
import { fitCode, ROOM_ID } from "@/lib/rooms.mjs";

const reply = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(req: Request) {
  if (!deals) return reply({ reason: "no-store" }, 503);
  const body = await req.json().catch(() => null);
  const group = typeof body?.group === "string" && Object.hasOwn(ASK, body.group) ? findGroup(body.group) : null;
  const code = group && fitCode(body.code, group.situations.length);
  if (!group || !code || typeof body.who !== "string" || !Object.hasOwn(WHO, body.who) || typeof body.key !== "string" || !DEAL_ID.test(body.key) || !Array.isArray(body.ids)) return reply({ reason: "bad-request" }, 400);
  // 제품 이름은 우리 데이터에서만 가져온다. 링크에 아무 글이나 실을 수 없게 한다.
  const items = [...new Set<string>(body.ids.slice(0, 3))].map((id) => findProduct(group, id)).filter((p) => p !== undefined).map(({ id, name }) => ({ id, name }));
  if (!items.length || items[0].id !== body.ids[0]) return reply({ reason: "unknown-product" }, 409);
  try {
    // 방에서 열었으면 방 하나에 결정 화면 하나만 둔다. 이미 있으면 새로 만들지 않고 이어 쓴다.
    const room = rooms && typeof body.room === "string" && ROOM_ID.test(body.room) ? await rooms.get(body.room) : null;
    const linked = room && room.grp === group.slug && room.code === code ? (body.room as string) : null;
    const input = { grp: group.slug, who: linked ? room!.who : body.who, code, items, key: body.key, room: linked, liked: linked && room!.pick };
    const old = linked && room!.deal ? await deals.renew(room!.deal, input) : null;
    if (old) {
      if (old.sync?.trip) await rooms!.buy(old.sync.room, old.sync.product, old.sync.trip.at, old.sync.trip.ask);
      return reply({ id: room!.deal });
    }
    const id = await deals.create(input);
    if (id && linked) await rooms!.join(linked, id);
    return id ? reply({ id }) : reply({ reason: "busy" }, 429);
  } catch (e) {
    console.error("가족 결정:", (e as Error).message);
    return reply({ reason: "failed" }, 503);
  }
}
