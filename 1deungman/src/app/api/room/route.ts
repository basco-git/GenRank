import { ASK, WHO } from "@/lib/family.mjs";
import { rooms } from "@/lib/rooms-db";

export async function POST(req: Request) {
  if (!rooms) return Response.json({ reason: "no-store" }, { status: 503 });
  const body = await req.json().catch(() => null);
  if (typeof body?.group !== "string" || typeof body?.who !== "string" || !Object.hasOwn(ASK, body.group) || !Object.hasOwn(WHO, body.who)) return Response.json({ reason: "bad-request" }, { status: 400 });
  try {
    const id = await rooms.create(body.group, body.who);
    return id ? Response.json({ id }) : Response.json({ reason: "busy" }, { status: 429 });
  } catch (e) {
    console.error("답 저장소:", (e as Error).message);
    return Response.json({ reason: "failed" }, { status: 503 });
  }
}
