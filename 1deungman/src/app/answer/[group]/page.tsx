import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Answer } from "@/components/answer";
import { findGroup, findProduct } from "@/lib/data";
import { activeKeys, decodeWeights, encodeWeights, rerank } from "@/lib/engine.mjs";
import { ASK, josa, topic, WHO, whoOf } from "@/lib/family.mjs";

type Props = { params: Promise<{ group: string }>; searchParams: Promise<{ who?: string; w?: string }> };

async function load({ params, searchParams }: Props) {
  const group = findGroup((await params).group);
  if (!group || !Object.hasOwn(ASK, group.slug)) notFound();
  const q = await searchParams;
  const keys = group.situations.map((s) => s.key);
  const weights = decodeWeights(keys, q.w);
  return { group, who: whoOf(q.who) as keyof typeof WHO, code: activeKeys(weights).length ? encodeWeights(keys, weights) : null, weights };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { group, who, code, weights } = await load(props);
  const best = findProduct(group, rerank(group.products, weights)[0].id)!;
  const title = code ? `${WHO[who]} 1등 ${topic(group.name)} ${best.name}` : `부모님께 맞는 ${group.name} 찾기`;
  const description = `부모님이 고른 말에 맞춰 AI 추천 ${josa(group.name, "을", "를")} 다시 뽑고, 이유와 가격, 가까운 매장까지 이어 줍니다.`;
  const images = [`/og?g=${group.slug}${code ? `&w=${code}` : ""}`];
  return { title, description, alternates: { canonical: `/answer/${group.slug}` }, openGraph: { title, description, images }, twitter: { card: "summary_large_image", title, description, images } };
}

export default async function AnswerPage(props: Props) {
  const { group, who, code } = await load(props);
  if (!code) return (
    <article className="product"><h1>아직 답장이 없어요</h1><p className="lead">{WHO[who]}께 먼저 여쭤보면 여기에 맞는 {josa(group.name, "이", "가")} 나와요.</p><div className="actions"><Link className="go" href={`/ask/${group.slug}?who=${who}&call=1`}>통화하면서 내가 누르기</Link><Link href="/">링크 보내러 가기</Link></div></article>
  );
  return <Answer group={group} code={code} who={who} />;
}
