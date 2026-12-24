import { DEAL_ID } from "@/lib/deal.mjs";
import { deals } from "@/lib/rooms-db";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ id: string }> };
const reply = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const keyOf = (req: Request) => { const k = req.headers.get("x-deal-key"); return k && DEAL_ID.test(k) ? k : null; };
const STATUS: Record<string, number> = { "not-found": 404, "bad-request": 400, "not-owner": 403 };

export async function GET(req: Request, { params }: Props) {
  const { id } = await params;
  if (!deals) return reply({ reason: "no-store" }, 503);
  if (!DEAL_ID.test(id)) return reply({ reason: "not-found" }, 404);
  try {
    const deal = await deals.get(id, keyOf(req));
    return deal ? reply({ deal }) : reply({ reason: "not-found" }, 404);
  } catch (e) {
    console.error("가족 결정:", (e as Error).message);
    return reply({ reason: "failed" }, 503);
  }
}

export async function POST(req: Request, { params }: Props) {
  const { id } = await params;
  if (!deals) return reply({ reason: "no-store" }, 503);
  if (!DEAL_ID.test(id)) return reply({ reason: "not-found" }, 404);
  const body = await req.json().catch(() => null);
  const key = keyOf(req);
  if (!body || typeof body !== "object" || (body.do === "vote" && !key)) return reply({ reason: "bad-request" }, 400);
  try {
    const { deal, reason } = await deals.act(id, body, key);
    return deal ? reply({ deal }) : reply({ reason }, STATUS[reason!] ?? 409);
  } catch (e) {
    console.error("가족 결정:", (e as Error).message);
    return reply({ reason: "failed" }, 503);
  }
}
