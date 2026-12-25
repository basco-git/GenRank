import type { Metadata } from "next";
import Link from "next/link";
import { cache } from "react";
import { findGroup, findProduct } from "@/lib/data";
import { WHO, whoOf } from "@/lib/family.mjs";
import { ROOM_ID } from "@/lib/rooms.mjs";
import { shows } from "@/lib/rooms-db";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ id: string }> };
const load = cache(async (id: string) => (shows && ROOM_ID.test(id) ? await shows.get(id).catch(() => null) : null));
const NEW = (who: string, thing: string) => `${WHO[whoOf(who) as keyof typeof WHO]} 새 ${thing} 왔어요`;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params, show = await load(id);
  const title = show ? NEW(show.who, findGroup(show.grp)?.name ?? "가전") : "새 가전 자랑", description = "직접 찍은 사진이에요.", images = [show ? `/api/show/${id}` : "/og"];
  return { title, description, openGraph: { title, description, images }, twitter: { card: "summary_large_image", title, description, images }, robots: { index: false }, referrer: "no-referrer" };
}
// 부모님이 친구에게 보내는 자랑 화면. 고르신 말과 값은 보여 주지 않는다.
export default async function ShowPage({ params }: Props) {
  const { id } = await params, show = await load(id), group = show && findGroup(show.grp);
  if (!show || !group) return <article className="product"><h1>{shows ? "없거나 지운 사진이에요" : "지금은 열 수 없어요"}</h1><div className="actions"><Link className="go" href="/">처음으로</Link></div></article>;
  return (
    <article className="vs show">
      <h1>{NEW(show.who, group.name)}</h1>
      <img src={`/api/show/${id}`} alt={`직접 찍은 새 ${group.name}`} />
      <p className="vs-sub">{findProduct(group, show.product)?.name ?? `새 ${group.name}`}</p>
      <p>자식이 “괜찮다” 말고 속말을 물어보고 같이 골랐어요.</p>
      <Link className="cc" href="/#send">우리 집도 여쭤보기</Link>
    </article>
  );
}
