import type { Metadata } from "next";
import { PicksList } from "@/components/picks-list";
import { groups } from "@/lib/data";
export const metadata: Metadata = { title: "찜한 가전", description: "찜한 가전의 순위가 이번 주에 어떻게 바뀌었는지 확인합니다.", robots: { index: false }, alternates: { canonical: "/picks" } };
export default function Picks() {
  const slim = groups.map((g) => ({ slug: g.slug, name: g.name, situations: g.situations.map(({ key, label }) => ({ key, label })), products: g.products.map(({ id, name, base, s }) => ({ id, name, base, s })) }));
  return <article className="product"><h1>찜한 가전</h1><p className="fine">이 브라우저에만 저장돼요.</p><PicksList groups={slim} /></article>;
}
