import { WHO, whoOf } from "@/lib/family.mjs";
import { ROOM_ID, sequelOf } from "@/lib/rooms.mjs";
import { rooms } from "@/lib/rooms-db";
import { calendar, sequelTitle } from "@/lib/sequel.mjs";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";
// 휴대폰 달력이 바로 열도록 파일 주소로 준다.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const room = rooms && ROOM_ID.test(id) ? await rooms.get(id).catch(() => null) : null;
  const sequel = room && sequelOf(room);
  if (!sequel) return new Response("없는 일정이에요.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  const title = sequelTitle(WHO[whoOf(room.who) as keyof typeof WHO]);
  return new Response(calendar({ id, at: sequel.at, title, url: `${siteUrl}/room/${id}` }), { headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `${new URL(req.url).searchParams.has("open") ? "inline" : "attachment"}; filename="episode2.ics"`, "Cache-Control": "no-store" } });
}
