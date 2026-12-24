import type { Metadata } from "next";
import { SeeView } from "@/components/see-view";
import { findGroup, findProduct } from "@/lib/data";
import { DEAL_ID } from "@/lib/deal.mjs";
import type { FamilyDeal, ParentDeal } from "@/lib/deal-types";
import { activeKeys, decodeWeights } from "@/lib/engine.mjs";
import { kindQuote } from "@/lib/family.mjs";
import { deals } from "@/lib/rooms-db";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "이거 어때요?", description: "보고 한 번만 눌러 주세요.", openGraph: { title: "이거 어때요?", description: "보고 한 번만 눌러 주세요.", images: ["/og"] }, robots: { index: false }, referrer: "no-referrer" };

export default async function SeePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let deal: ParentDeal | FamilyDeal | null = null;
  let broken = !deals;
  if (deals && DEAL_ID.test(id)) try { deal = await deals.get(id); } catch { broken = true; }
  const group = deal && findGroup(deal.grp);
  if (!deal || deal.role !== "parent" || !group) return <article className="ask-page"><h1>{broken ? "지금은 열 수 없어요" : "없거나 오래된 링크예요"}</h1><p className="ask-hint">{broken ? "잠시 뒤 다시 열어 주세요." : "자녀분께 다시 보내 달라고 해 주세요."}</p></article>;
  const keys = activeKeys(decodeWeights(group.situations.map((s) => s.key), deal.code));
  const quotes = deal.items.map((i) => { const p = findProduct(group, i.id); return p ? kindQuote(p, keys) : null; });
  return <SeeView id={id} first={deal} name={group.name} quotes={quotes} />;
}
