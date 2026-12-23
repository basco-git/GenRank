import type { Metadata } from "next";
import Link from "next/link";
import { categories, weekStart } from "@/lib/market";
import { getDiscoveries } from "@/lib/discoveries";
import { HomeView } from "@/components/views";

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ cat?: string }> }): Promise<Metadata> {
  const { cat } = await searchParams;
  const c = categories.find((x) => x.key === cat) || categories[0];
  return {
    title: `${c.name} 챌린저 시장`,
    description: `${c.name} AI 추천 순위 상위 브랜드를 주식처럼 사고파는 랭크장 챌린저 시장. 실제 유저와 봇이 같은 시장에서 거래해요. 1위 ${c.stocks[0]?.name}. 측정 주 ${weekStart}, 출처 GenRank.com.`,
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
        <h1>AI 추천 순위를<br />주식처럼 사고파세요</h1>
        <p>메인은 실제 유저와 봇이 같은 시장에서 겨루는 <b>챌린저 리그</b>예요. 구글 로그인하면
          챌린저 시장이 먼저 열리고, 거래가 가격 수요에 반영돼요. 게스트는 연습 시장에서
          가상 포인트 100만 점으로 바로 시작할 수 있어요. 기준가는 실제 AI 추천 순위로 정해지고,
          수요 변동은 기준가 대비 ±20% 안에서 매일 움직여요.</p>
        <p className="meta-line">측정 주 {weekStart} · 인기 카테고리 20개 · 출처: GenRank.com</p>
      </section>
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
      <HomeView catKey={c.key} initialTab={initialTab} />
    </>
  );
}
