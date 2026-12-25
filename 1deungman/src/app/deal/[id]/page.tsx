import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { DealView } from "@/components/deal-view";
import { findGroup } from "@/lib/data";
import { DEAL_ID } from "@/lib/deal.mjs";
import type { FamilyDeal, ParentDeal } from "@/lib/deal-types";
import { deals } from "@/lib/rooms-db";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "부모님 선물, 같이 정하기", description: "언제 사러 갈지, 비용을 어떻게 나눌지 눌러 주세요.", openGraph: { title: "부모님 선물, 같이 정하기", description: "언제 사러 갈지, 비용을 어떻게 나눌지 눌러 주세요.", images: ["/og"] }, robots: { index: false }, referrer: "no-referrer" };

export default async function DealPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let deal: ParentDeal | FamilyDeal | null = null;
  let broken = !deals;
  if (deals && DEAL_ID.test(id)) try { deal = await deals.get(id); } catch { broken = true; }
  if (deal?.role === "parent") redirect(`/see/${id}`);
  const group = deal && findGroup(deal.grp);
  if (!deal || !group) return (
    <article className="product"><h1>{broken ? "지금은 열 수 없어요" : "없거나 오래된 화면이에요"}</h1><p className="lead">{broken ? "잠시 뒤 다시 열어 주세요." : "마지막으로 바뀐 날부터 180일 동안 맡아 둬요."}</p><div className="actions"><Link className="go" href="/">처음으로</Link></div></article>
  );
  return <DealView id={id} first={deal} name={group.name} />;
}
