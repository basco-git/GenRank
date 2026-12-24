import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AskForm } from "@/components/ask-form";
import { findGroup } from "@/lib/data";
import { ASK, WHO, whoOf } from "@/lib/family.mjs";
import { ROOM_ID } from "@/lib/rooms.mjs";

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

export default async function AskPage(props: Props) {
  const { group, slug, who, call, room } = await load(props);
  return (
    <div className="ask-page">
      <p className="ask-to">{call ? `${WHO[who]}께 이렇게 여쭤보세요` : `${WHO[who]}, ${group.name} 알아보고 있어요.`}</p>
      <h1>{ASK[slug].question}</h1>
      <AskForm slug={slug} group={group} name={group.name} keys={group.situations.map((s) => s.key)} who={who} call={call} room={room} />
    </div>
  );
}
