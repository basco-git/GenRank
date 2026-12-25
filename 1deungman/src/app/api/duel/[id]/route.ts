import { findGroup } from "@/lib/data";
import { saidOf } from "@/lib/duels.mjs";
import { ASK, MAX_SAYS } from "@/lib/family.mjs";
import { duelScore } from "@/lib/score.mjs";
import { fitCode, ROOM_ID } from "@/lib/rooms.mjs";
import { duels } from "@/lib/rooms-db";

const reply = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

// 형제가 찍은 말을 채점한다. 부모님 말은 찍은 뒤에만 돌려준다.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!duels) return reply({ reason: "no-store" }, 503);
  if (!ROOM_ID.test(id)) return reply({ reason: "not-found" }, 404);
  const body = await req.json().catch(() => null);
  try {
    const duel = await duels.get(id);
    const group = duel && findGroup(duel.grp);
    if (!duel || !group || !fitCode(duel.code, group.situations.length)) return reply({ reason: "not-found" }, 404);
    const says = ASK[group.slug as keyof typeof ASK].says as Record<string, string>;
    const guess: unknown[] = Array.isArray(body?.guess) ? [...new Set(body.guess)] : [];
    if (!guess.length || guess.length > MAX_SAYS || !guess.every((k) => typeof k === "string" && Object.hasOwn(says, k))) return reply({ reason: "bad-request" }, 400);
    const said = saidOf(group.situations, duel.code, says);
    const mine = duelScore(guess, said);
    await duels.play(id, mine);
    return reply({ mine, said, first: duel.first });
  } catch (e) {
    console.error("대결 저장소:", (e as Error).message);
    return reply({ reason: "failed" }, 503);
  }
}
