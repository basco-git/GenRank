import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { AgainView } from "@/components/again-view";
import { AskForm } from "@/components/ask-form";
import { SeeView } from "@/components/see-view";
import { againOf } from "@/lib/again";
import { findGroup, findProduct } from "@/lib/data";
import { saidOf } from "@/lib/duels.mjs";
import { activeKeys, decodeWeights } from "@/lib/engine.mjs";
import { ASK, kindQuote, WHO, whoOf } from "@/lib/family.mjs";
import { fitCode, ROOM_ID } from "@/lib/rooms.mjs";
import { deals, rooms } from "@/lib/rooms-db";

type Props = { params: Promise<{ group: string }>; searchParams: Promise<{ who?: string; call?: string; r?: string }> };

async function load({ params, searchParams }: Props) {
  const group = findGroup((await params).group);
  if (!group || !Object.hasOwn(ASK, group.slug)) notFound();
  const { who, call, r } = await searchParams;
  return { group, slug: group.slug as keyof typeof ASK, who: whoOf(who) as keyof typeof WHO, call: call === "1", room: typeof r === "string" && ROOM_ID.test(r) ? r : null };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { group, slug, who } = await load(props);
  const title = `${WHO[who]}, ${group.name} 고르기 전에 하나만요`;
  const description = `${ASK[slug].question} 맞는 말만 눌러 주세요.`;
  const images = [`/og?ask=${slug}&who=${who}`];
  return { title, description, alternates: { canonical: `/ask/${slug}` }, openGraph: { title, description, images }, twitter: { card: "summary_large_image", title, description, images } };
}

// 부모님 링크는 이것 하나다. 속말 고르기 → 제품 보기 → (살 날이 지나면) 써 본 소감과 사진까지, 다시 열면 지금 할 화면이 나온다.
export default async function AskPage(props: Props) {
  const { group, slug, who, call, room } = await load(props);
  await connection();
  const saved = rooms && room ? await rooms.get(room).catch(() => null) : null;
  const mine = saved?.grp === slug ? saved : null;
  const code = mine && fitCode(mine.code, group.situations.length);
  if (room && mine && !call) {
    if (mine.bought_at && new Date(mine.bought_at).getTime() < Date.now()) { const again = await againOf(room, mine); if (again) return <AgainView {...again} />; }
    const deal = mine.deal && deals ? await deals.get(mine.deal).catch(() => null) : null;
    if (deal?.role === "family" && deal.code === mine.code && !deal.parent) {
      const { pid, grp, who, code, items, pick, parent } = deal, keys = activeKeys(decodeWeights(group.situations.map((s) => s.key), code));
      return <SeeView id={pid} first={{ role: "parent", grp, who, code, items, pick, parent }} name={group.name} quotes={items.map((i) => { const p = findProduct(group, i.id); return p ? kindQuote(p, keys) : null; })} />;
    }
  }
  const says = ASK[slug].says as Record<string, string>;
  return (
    <div className="ask-page">
      <p className="ask-to">{call ? `${WHO[who]}께 이렇게 여쭤보세요` : `${WHO[who]}, ${group.name} 알아보고 있어요.`}</p>
      <h1>{ASK[slug].question}</h1>
      <AskForm slug={slug} group={group} name={group.name} keys={group.situations.map((s) => s.key)} who={who} call={call} room={room} said={code ? saidOf(group.situations, code, says) : []} liked={mine?.pick ?? null} />
    </div>
  );
}
