import type { Metadata } from "next";
import Link from "next/link";
import { cache } from "react";
import { DuelView } from "@/components/duel-view";
import { findGroup } from "@/lib/data";
import { saidOf } from "@/lib/duels.mjs";
import type { Who } from "@/lib/faces";
import { ASK, josa, WHO, whoOf } from "@/lib/family.mjs";
import { fitCode, ROOM_ID } from "@/lib/rooms.mjs";
import { duels } from "@/lib/rooms-db";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ id: string }> };
const load = cache(async (id: string) => (duels && ROOM_ID.test(id) ? await duels.get(id).catch(() => null) : null));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const duel = await load((await params).id);
  const who = whoOf(duel?.who) as Who;
  const title = `너는 ${josa(WHO[who], "을", "를")} 얼마나 알아?`, description = `${WHO[who]} 속말을 맞혀 보세요.`, images = [`/og?vs=1&who=${who}`];
  return { title, description, openGraph: { title, description, images }, twitter: { card: "summary_large_image", title, description, images }, robots: { index: false }, referrer: "no-referrer" };
}

export default async function VsPage({ params }: Props) {
  const { id } = await params;
  const duel = await load(id);
  const group = duel && findGroup(duel.grp);
  const code = duel && group && fitCode(duel.code, group.situations.length);
  if (!duel || !group || !code) return <article className="product"><h1>{duels ? "없거나 오래된 대결이에요" : "지금은 열 수 없어요"}</h1><p className="lead">{duels ? "180일이 지나면 사라져요. 다시 보내 달라고 해 주세요." : "잠시 뒤 다시 열어 주세요."}</p><div className="actions"><Link className="go" href="/">처음으로</Link></div></article>;
  const says = ASK[group.slug as keyof typeof ASK].says as Record<string, string>;
  return <DuelView id={id} who={whoOf(duel.who) as Who} thing={josa(group.name, "을", "를").slice(0, -1)} says={says} total={saidOf(group.situations, code, says).length} first={duel.first !== null} />;
}
