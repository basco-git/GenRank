import { ROOM_ID } from "@/lib/rooms.mjs";
import { shows } from "@/lib/rooms-db";

export const dynamic = "force-dynamic";
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const photo = shows && ROOM_ID.test(id) ? await shows.photo(id).catch(() => null) : null;
  if (!photo) return new Response("없는 사진이에요.", { status: 404 });
  return new Response(new Uint8Array(Buffer.from(photo, "base64")), { headers: { "Content-Type": "image/jpeg", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex", "Cache-Control": "private, no-store" } });
}
