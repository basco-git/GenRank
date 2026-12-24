import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GroupTabs } from "@/components/group-tabs";
import { Character } from "@/components/character";
import { PickButton } from "@/components/pick-button";
import { findGroup, findProduct, groups, situationRanks, weekStart, type Group, type Product } from "@/lib/data";
import { LINES } from "@/lib/lines";
import { encodeWeights } from "@/lib/engine.mjs";
import { genrankEntity, genrankQuestion, productPath, shoppingUrl, situationPath } from "@/lib/site";

type Props = { params: Promise<{ group: string; id: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => groups.flatMap((g) => g.products.map((p) => ({ group: g.slug, id: p.id })));

async function load(params: Props["params"]) {
  const { group: slug, id } = await params;
  const group = findGroup(slug);
  const product = group && findProduct(group, decodeURIComponent(id));
  if (!group || !product) notFound();
  return { group, product, ranks: situationRanks(group, product) };
}
const headline = (g: Group, p: Product, ranks: ReturnType<typeof situationRanks>) => {
  const best = ranks[0];
  return best.rank < p.base ? `종합 ${p.base}등, ‘${best.situation.label}’을 물으면 ${best.rank}등` : `${g.name} 종합 ${p.base}등`;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { group, product, ranks } = await load(params);
  const title = `${product.name}: ${headline(group, product, ranks)}`;
  const description = `AI가 ${product.name} 제품을 추천한 상황 ${ranks.length}가지와 이유. ${ranks.slice(0, 3).map((r) => `${r.situation.label} ${r.rank}등`).join(", ")}.`;
  const path = productPath(group.slug, product.id);
  const image = `/og?g=${group.slug}&p=${encodeURIComponent(product.id)}`;
  return { title, description, alternates: { canonical: path }, openGraph: { title, description, images: [image], url: path }, twitter: { card: "summary_large_image", title, description, images: [image] } };
}

export default async function ProductPage({ params }: Props) {
  const { group, product, ranks } = await load(params);
  const absent = group.situations.filter((s) => !product.s[s.key]);
  const keys = group.situations.map((s) => s.key);
  const best = ranks[0].situation;
  return (
    <>
      <GroupTabs current={group.slug} />
      <article className="product">
        <div className="wanted">
          <Character kind={group.slug} mood={product.base === 1 ? "smug" : ranks[0].rank === 1 ? "joy" : "shy"} color={product.base === 1 ? "#fff" : "#8fdca6"} />
          <p className="bubble">{product.base === 1 && ranks[0].rank === 1 ? "1등이라고 다 제 주인은 아니에요. 잘 보고 고르세요." : ranks[0].rank === 1 ? LINES[best.key].shout : "아직 1등은 못 해 봤어요. 그래도 주인은 있겠죠?"}</p>
        </div>
        <p className="kicker">{headline(group, product, ranks)}</p>
        <h1>{product.name}</h1>
        <p className="lead">찾는 주인: <b>{LINES[best.key].owner}</b></p>
        <div className="actions">
          <a className="go" href={shoppingUrl(product.name)} target="_blank" rel="noreferrer">가격 보러 가기</a>
          <PickButton g={group.slug} id={product.id} w={encodeWeights(keys, { [best.key]: 2 })} rank={ranks[0].rank} week={weekStart} name={product.name} />
          <Link href={situationPath(group.slug, best.key)}>‘{best.label}’ 순위 보기</Link>
        </div>

        <h2>이런 분이면 제 주인이에요</h2>
        <ul className="cases">
          {ranks.map(({ situation: s, rank }) => (
            <li key={s.key}>
              <span className="num">{rank}</span>
              <div>
                <b>{LINES[s.key].owner}</b>
                <small>AI 답변 {s.answers}개 중 {product.seen[s.key].mentions}개, AI {product.seen[s.key].ais}곳이 언급 · <a href={genrankQuestion(s.key)} target="_blank" rel="noreferrer">“{s.question}”</a></small>
                {(product.why[s.key] || []).map((q) => <blockquote key={q.text}>{q.text}<cite>{q.ai}</cite></blockquote>)}
              </div>
            </li>
          ))}
        </ul>

        {product.but.length > 0 && <><h2>저랑 살려면 이건 각오하세요</h2>{product.but.map((q) => <blockquote key={q.text}>{q.text}<cite>{q.ai}</cite></blockquote>)}</>}
        {absent.length > 0 && <><h2>이런 분은 다른 제품을 찾으세요</h2><p>{absent.map((s) => LINES[s.key].owner).join(", ")}. 나쁘다는 뜻이 아니라, 이 상황에서 AI가 꺼내지 않았다는 뜻이에요.</p></>}
        <p className="fine">
          측정 주 {weekStart}. {product.genrank ? `다른 품목과 브랜드까지 포함한 GenRank 원본 순위는 ${product.genrank}위예요.` : "GenRank 원본 순위는 100위 밖이에요."}
          {product.link && <> <a href={genrankEntity(product.link)} target="_blank" rel="noreferrer">GenRank에서 보기</a></>} 문장은 AI 답변에서 그대로 옮긴 것이라 사실과 다를 수 있어요. 가격과 사양은 판매처에서 확인하세요.
        </p>
      </article>
    </>
  );
}
