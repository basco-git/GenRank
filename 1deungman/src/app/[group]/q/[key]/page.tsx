import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GroupTabs } from "@/components/group-tabs";
import { Ranker } from "@/components/ranker";
import { findGroup, groups, upsets, weekStart } from "@/lib/data";
import { encodeWeights } from "@/lib/engine.mjs";
import { genrankQuestion, situationPath } from "@/lib/site";

type Props = { params: Promise<{ group: string; key: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => groups.flatMap((g) => g.situations.map((s) => ({ group: g.slug, key: s.key })));

async function load(params: Props["params"]) {
  const { group: slug, key } = await params;
  const group = findGroup(slug);
  const upset = upsets.find((u) => u.group.slug === slug && u.situation.key === key);
  if (!group || !upset) notFound();
  return { ...upset, code: encodeWeights(group.situations.map((s) => s.key), { [key]: 2 }) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { group, situation, winner, code } = await load(params);
  const title = `“${situation.question}” AI 답 1등은 ${winner.name}`;
  const description = `AI ${situation.ais}곳의 최근 4주 답변 ${situation.answers}개를 모았습니다. 이 질문의 1등은 ${group.name} 종합 ${winner.base}등 ${winner.name}입니다.`;
  const path = situationPath(group.slug, situation.key);
  const image = `/og?g=${group.slug}&w=${code}`;
  return { title, description, alternates: { canonical: path }, openGraph: { title, description, images: [image], url: path }, twitter: { card: "summary_large_image", title, description, images: [image] } };
}

export default async function SituationPage({ params }: Props) {
  const { group, situation, code } = await load(params);
  return (
    <>
      <GroupTabs current={group.slug} />
      <h1 className="page-title">{situation.question}</h1>
      <p className="lead">AI {situation.ais}곳이 최근 4주 동안 한 답변 {situation.answers}개를 모았어요. 측정 주 {weekStart}. <a href={genrankQuestion(situation.key)} target="_blank" rel="noreferrer">GenRank에서 원문 보기</a></p>
      <Ranker key={situation.key} group={group} initial={code} />
    </>
  );
}
