import type { Metadata } from "next";
import Link from "next/link";
import { categories, weekStart, generatedAt } from "@/lib/market";
import { DataFreshness } from "@/components/data-freshness";
import { getDiscoveries } from "@/lib/discoveries";
import { HomeView } from "@/components/views";
import { categoryPath } from "@/lib/site";

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ cat?: string }> }): Promise<Metadata> {
  const { cat } = await searchParams;
  const c = categories.find((x) => x.key === cat);
  if (!c) {
    return {
      alternates: { canonical: "/" },
      openGraph: { title: "랭크장 — Ranking Stock", description: "AI 추천 순위를 사고파는 모의투자 게임", type: "website", locale: "ko_KR", siteName: "랭크장", url: "/" },
      twitter: { card: "summary_large_image", title: "랭크장 — Ranking Stock", description: "AI 추천 순위를 사고파는 모의투자 게임. 가상 포인트 100만 점으로 바로 시작하세요." },
    };
  }
  // 기존 /?cat=<key> 주소는 계속 동작하되, 기준 주소(canonical)는 카테고리 전용 주소다.
  const title = `${c.name} AI 추천 순위 — 1위 ${c.stocks[0]?.name}`;
  const description = `${c.name} AI 추천 순위 상위 브랜드를 주식처럼 사고파는 랭크장 시장. 1위 ${c.stocks[0]?.name}. 측정 주 ${weekStart}, 출처 GenRank.com.`;
  return {
    title,
    description,
    alternates: { canonical: categoryPath(c.key) },
    openGraph: { title: `${title} | 랭크장`, description, type: "website", locale: "ko_KR", siteName: "랭크장", url: categoryPath(c.key) },
    twitter: { card: "summary_large_image", title: `${title} | 랭크장`, description },
  };
}

export default async function Home({ searchParams }: { searchParams: Promise<{ cat?: string; market?: string }> }) {
  const { cat, market } = await searchParams;
  const c = categories.find((x) => x.key === cat) || categories[0];
  const initialTab = market === "practice" ? "practice" : market === "challenger" ? "challenger" : undefined;
  const discoveries = getDiscoveries();
  return (
    <>
      <section className="hero">
        <h1>월요일 아침 새 AI 추천 순위가 발표된 날, 다음 주 오를 브랜드를 미리 사 두는 게임</h1>
        <p>로그인 없이 아래 연습 시장에서 가상 포인트 100만 점으로 바로 거래하세요.
          구글 로그인하면 실제 유저와 겨루는 <b>챌린저 시장</b>이 메인으로 열려요. 실돈은 오가지 않아요.</p>
        <p className="meta-line"><DataFreshness weekStart={weekStart} generatedAt={generatedAt} /> · 인기 카테고리 20개 · 출처: GenRank.com</p>
      </section>
      <HomeView catKey={c.key} initialTab={initialTab} />
      <section className="discoveries" aria-label="이번 주 발견 사실">
        <div className="discoveries-head">
          <h2>이번 주 발견 사실</h2>
          <p>측정 주 {weekStart} · 출처: GenRank.com · AI 추천 순위이며 품질이나 판매 순위가 아니에요.</p>
        </div>
        <div className="discovery-grid">
          {discoveries.map((d) => (
            <article className="discovery-card" key={d.id}>
              <p className="discovery-label">{d.label} · {d.categoryName}</p>
              <h3>{d.headline}</h3>
              <p className="discovery-detail">{d.detail}</p>
              <p className="discovery-evidence">근거: {d.evidence}</p>
              <p className="discovery-meta">
                측정 주 {d.weekStart} · 출처: {d.source} ·{" "}
                <a href={d.genrankUrl} target="_blank" rel="noreferrer">GenRank 원본 순위 보기</a>
              </p>
              <Link className="btn small discovery-trade" href={d.tradeHref}>
                {d.stockName} 연습 시장에서 바로 거래
              </Link>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
