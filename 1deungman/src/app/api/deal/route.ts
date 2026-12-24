import { findGroup, findProduct } from "@/lib/data";
import { DEAL_ID } from "@/lib/deal.mjs";
import { ASK, WHO } from "@/lib/family.mjs";
import { deals } from "@/lib/rooms-db";
import { fitCode } from "@/lib/rooms.mjs";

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
    const id = await deals.create({ grp: group.slug, who: body.who, code, items, key: body.key });
    return id ? reply({ id }) : reply({ reason: "busy" }, 429);
  } catch (e) {
    console.error("가족 결정:", (e as Error).message);
    return reply({ reason: "failed" }, 503);
  }
}
