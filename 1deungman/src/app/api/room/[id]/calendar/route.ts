import { findGroup } from "@/lib/data";
import { WHO, whoOf } from "@/lib/family.mjs";
import { ROOM_ID, sequelOf } from "@/lib/rooms.mjs";
import { rooms } from "@/lib/rooms-db";
import { askEvent, calendar, tripEvent } from "@/lib/sequel.mjs";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";
// 자녀용: 사러 가는 날(only=trip)이나 안부 묻는 날(only=ask)을 담는다. 안 적으면 둘 다 담는다. 휴대폰 달력이 바로 열도록 파일 주소로 준다.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const room = rooms && ROOM_ID.test(id) ? await rooms.get(id).catch(() => null) : null;
  const sequel = room && sequelOf(room);
  if (!sequel) return new Response("없는 일정이에요.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  const who = WHO[whoOf(room.who) as keyof typeof WHO], url = `${siteUrl}/room/${id}`;
  const only = new URL(req.url).searchParams.get("only");
  return new Response(calendar([...(only === "ask" ? [] : [tripEvent({ id, at: sequel.at, who, thing: findGroup(room.grp)?.name ?? "가전", url })]), ...(only === "trip" ? [] : [askEvent({ id, ask: sequel.ask, who, url })])]), { headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'inline; filename="1deungman.ics"', "Cache-Control": "no-store" } });
}
