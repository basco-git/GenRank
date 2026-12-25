import type { Metadata } from "next";
import { AgainView } from "@/components/again-view";
import { findGroup, findProduct, upsets } from "@/lib/data";
import { ASK, WHO, whoOf } from "@/lib/family.mjs";
import { saidOf } from "@/lib/duels.mjs";
import { fitCode, ROOM_ID, sequelOf } from "@/lib/rooms.mjs";
import { rooms, type Room } from "@/lib/rooms-db";

export const dynamic = "force-dynamic";
const title = "써 보니까 어떠세요?", description = "한 번만 눌러 주세요.";
type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ who?: string }> };
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const images = [`/og?again=1&who=${whoOf((await searchParams).who)}`];
  return { title, description, openGraph: { title, description, images }, twitter: { card: "summary_large_image", title, description, images }, robots: { index: false }, referrer: "no-referrer" };
}
const WRIST = "home-vacuums-best-cordless-stick-2";

export default async function AgainPage({ params }: Props) {
  const { id } = await params;
  if (id === "example") {
    const u = upsets.find((x) => x.situation.key === WRIST)!;
    return <AgainView id={null} who="m" keys={[WRIST]} product={u.winner.name} said={ASK.vacuum.says[WRIST]} first={null} />;
  }
  let room: Room | null = null;
  let broken = !rooms;
  if (rooms && ROOM_ID.test(id)) try { room = await rooms.get(id); } catch { broken = true; }
  const group = room && findGroup(room.grp);
  const sequel = room && sequelOf(room);
  const code = room && group && fitCode(room.code, group.situations.length);
  if (!room || !group || !sequel) return <article className="ask-page"><h1>{broken ? "지금은 열 수 없어요" : "없거나 오래된 링크예요"}</h1><p className="ask-hint">{broken ? "잠시 뒤 다시 열어 주세요." : "자녀분께 다시 보내 달라고 해 주세요."}</p></article>;
  const says = ASK[group.slug as keyof typeof ASK].says as Record<string, string>;
  const keys = code ? saidOf(group.situations, code, says) : [];
  const said = keys.map((k: string) => says[k]).join(", ");
  return <AgainView id={id} who={whoOf(room.who) as keyof typeof WHO} keys={keys} product={findProduct(group, sequel.product)?.name ?? `새 ${group.name}`} said={said} first={sequel.after} />;
}
