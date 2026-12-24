import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GroupTabs } from "@/components/group-tabs";
import { Ranker } from "@/components/ranker";
import { UpsetList } from "@/components/upset-list";
import { findGroup, findProduct, upsets, weekStart } from "@/lib/data";
import { activeKeys, decodeWeights, encodeWeights, rerank } from "@/lib/engine.mjs";
import { genrankCategory } from "@/lib/site";

type Props = { params: Promise<{ group: string }>; searchParams: Promise<{ w?: string | string[] }> };

async function load({ params, searchParams }: Props) {
  const group = findGroup((await params).group);
  if (!group) notFound();
  const keys = group.situations.map((s) => s.key);
  const weights = decodeWeights(keys, (await searchParams).w);
  const active = activeKeys(weights);
  return { group, weights, active, code: active.length ? encodeWeights(keys, weights) : undefined };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { group, weights, active, code } = await load(props);
  const base = `${group.name} 순위, 내 조건으로 다시 매기기`;
  const winner = findProduct(group, rerank(group.products, weights)[0].id)!;
  const labels = active.map((k) => group.situations.find((s) => s.key === k)!.label).join(", ");
  const title = code ? `${labels} 기준 ${group.name} 1등은 종합 ${winner.base}등 ${winner.name}` : base;
  const description = `${group.situations.map((s) => s.label).join(", ")} 중 중요한 조건을 고르면 AI 추천 ${group.name} ${group.products.length}개의 순위를 다시 계산합니다.`;
  const image = `/og?g=${group.slug}${code ? `&w=${code}` : ""}`;
  return {
    title, description, alternates: { canonical: `/${group.slug}` },
    openGraph: { title, description, images: [image], url: `/${group.slug}` },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function GroupPage(props: Props) {
  const { group, code } = await load(props);
  return (
    <>
      <GroupTabs current={group.slug} />
      <h1 className="page-title">1등 {group.name}, 정말 당신 거예요?</h1>
      <p className="lead">결제하기 전에 요즘 짜증 나는 상황을 누르세요. AI가 그 상황에서 더 자주 추천한 제품을 찾아 드려요.</p>
      <Ranker key={group.slug} group={group} initial={code} />
      <section className="finding">
        <h2>{group.name}들이 주인을 찾습니다</h2>
        <p>종합 순위는 <a href={genrankCategory(group.key)} target="_blank" rel="noreferrer">GenRank 원본 순위</a>에서 브랜드 이름과 다른 품목을 빼고 다시 센 거예요. 측정 주 {weekStart}.</p>
        <UpsetList items={upsets.filter((u) => u.group.slug === group.slug)} />
      </section>
    </>
  );
}
