import { findGroup } from "@/lib/data";
import { DEAL_ID } from "@/lib/deal.mjs";
import { WHO, whoOf } from "@/lib/family.mjs";
import { deals } from "@/lib/rooms-db";
import { calendar, tripEvent } from "@/lib/sequel.mjs";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";
// 형제용: 같이 사러 가는 날만 담는다. 여쭤볼 날은 넣지 않는다.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const deal = deals && DEAL_ID.test(id) ? await deals.get(id).catch(() => null) : null;
  if (deal?.role !== "family" || !deal.trip) return new Response("없는 일정이에요.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  const event = tripEvent({ id, at: deal.trip.at, who: WHO[whoOf(deal.who) as keyof typeof WHO], thing: findGroup(deal.grp)?.name ?? "가전", url: `${siteUrl}/deal/${id}` });
  return new Response(calendar([event]), { headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'inline; filename="1deungman.ics"', "Cache-Control": "no-store" } });
}
