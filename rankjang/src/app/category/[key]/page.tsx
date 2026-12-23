import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { categories, weekStart, generatedAt, fmt } from "@/lib/market";
import { categoryPath, stockPath } from "@/lib/site";
import { DataFreshness } from "@/components/data-freshness";
import { HomeView } from "@/components/views";

// 카테고리 전용 주소(/category/<key>). 공유·검색 유입의 기준 주소(canonical)이며,
// 첫 HTML(SSR)에 카테고리명·1위 등 실제 순위 데이터와 GenRank 원본 링크가 들어간다.
// 기존 /?cat=<key> 주소도 동작하지만 canonical이 이 전용 주소를 가리킨다.
export function generateStaticParams() {
  return categories.map((c) => ({ key: c.key }));
}
export const dynamicParams = false;

const findCategory = (key: string) => categories.find((c) => c.key === key);

export async function generateMetadata({ params }: { params: Promise<{ key: string }> }): Promise<Metadata> {
  const { key } = await params;
  const c = findCategory(key);
  if (!c) return {};
  const top = c.stocks[0];
  const title = `${c.name} AI 추천 순위 — 1위 ${top.name}`;
  const description = `${c.name} AI 추천 순위 1위 ${top.name}(${top.score}점), 2위 ${c.stocks[1]?.name}, 3위 ${c.stocks[2]?.name}. 랭크장에서 상위 20개 브랜드를 주식처럼 사고팔며 다음 주 순위를 예측하세요. 측정 주 ${weekStart}, 출처 GenRank.com.`;
  return {
    title,
    description,
    alternates: { canonical: categoryPath(c.key) },
    openGraph: { title: `${title} | 랭크장`, description, type: "website", locale: "ko_KR", siteName: "랭크장", url: categoryPath(c.key) },
    twitter: { card: "summary_large_image", title: `${title} | 랭크장`, description },
  };
}

const rankDelta = (rank: number, prev: number | null | undefined) =>
  prev == null ? "신규" : prev === rank ? "—" : prev > rank ? `▲${prev - rank}` : `▼${rank - prev}`;

export default async function CategoryPage({ params, searchParams }: {
  params: Promise<{ key: string }>;
  searchParams: Promise<{ market?: string }>;
}) {
  const { key } = await params;
  const { market } = await searchParams;
  const c = findCategory(key);
  if (!c) notFound();
  const top = c.stocks[0];
  const initialTab = market === "practice" ? "practice" : market === "challenger" ? "challenger" : undefined;
  return (
    <>
      <section className="hero">
        <h1>{c.name} AI 추천 순위</h1>
        <p>
          이번 측정 주 <b>1위 {top.name}</b>({top.score}점)
          {c.stocks[1] && <>, 2위 {c.stocks[1].name}</>}
          {c.stocks[2] && <>, 3위 {c.stocks[2].name}</>}.
          아래 시장에서 상위 20개 브랜드를 주식처럼 사고팔며 다음 주 순위를 예측하세요.
          가상 포인트 100만 점으로 가입 없이 바로 시작하고, 실돈은 오가지 않아요.
        </p>
        <p className="meta-line">
          <DataFreshness weekStart={weekStart} generatedAt={generatedAt} /> · 전체 {c.total.toLocaleString("ko-KR")}개 브랜드 중 상위 20개 상장 ·{" "}
          <a href={c.genrankUrl} target="_blank" rel="noreferrer">GenRank 원본 순위 보기</a> · 출처: GenRank.com
        </p>
      </section>

      <section className="panel" aria-label={`${c.name} AI 추천 순위 상위 20개`}>
        <h2>{c.name} 순위 상위 20개 (측정 주 {weekStart})</h2>
        <div className="table-wrap">
          <table className="stocks">
            <thead>
              <tr>
                <th style={{ textAlign: "left" }}>순위</th><th style={{ textAlign: "left" }}>브랜드</th>
                <th>전주 대비</th><th>GenRank 점수</th><th>기준가</th><th>AI 합의</th><th>거래</th>
              </tr>
            </thead>
            <tbody>
              {c.stocks.map((s) => (
                <tr key={s.id}>
                  <td style={{ textAlign: "left" }}><b>{s.rank}위</b></td>
                  <td style={{ textAlign: "left" }}><Link href={stockPath(c.key, s.slug)}><b>{s.name}</b></Link></td>
                  <td>{rankDelta(s.rank, s.previousRank)}</td>
                  <td>{s.score}점</td>
                  <td>{fmt(s.basePrice)}점</td>
                  <td>{s.consensusCount}/6</td>
                  <td><Link href={`${categoryPath(c.key)}?market=practice`}>연습 시장</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="meta-line">
          AI 추천 순위이며 품질이나 판매 순위가 아니에요. 측정 주 {weekStart} ·{" "}
          <a href={c.genrankUrl} target="_blank" rel="noreferrer">GenRank.com 원본 보기</a> · 출처: GenRank.com
        </p>
      </section>

      <HomeView catKey={c.key} initialTab={initialTab} callbackUrl={categoryPath(c.key)} />

      <section className="panel" aria-label="다른 카테고리">
        <h2>다른 카테고리 AI 추천 순위</h2>
        <div className="challenger-cats">
          {categories.filter((x) => x.key !== c.key).map((x) => (
            <Link key={x.key} href={categoryPath(x.key)} className="btn ghost small">
              {x.name} · 1위 {x.stocks[0].name}
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
