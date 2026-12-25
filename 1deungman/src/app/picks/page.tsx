import type { Metadata } from "next";
import { PicksList } from "@/components/picks-list";
import { groups, weekStart } from "@/lib/data";
export const metadata: Metadata = { title: "찜한 제품", description: "찜한 제품의 순위가 이번 주에 어떻게 바뀌었는지 확인합니다.", robots: { index: false }, alternates: { canonical: "/picks" } };
export default function Picks() {
  const slim = groups.map((g) => ({ slug: g.slug, name: g.name, situations: g.situations.map(({ key, label }) => ({ key, label })), products: g.products.map(({ id, name, base, s, seen }) => ({ id, name, base, s, seen })) }));
  return <article className="product"><h1>찜한 제품</h1><p className="fine">이 브라우저에만 저장돼요. 순위 출처: <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noreferrer">GenRank.com</a>, 측정 주 {weekStart}.</p><PicksList groups={slim} /></article>;
}
