import type { Metadata } from "next";
import { categories, weekStart } from "@/lib/market";
import { MarketView } from "@/components/views";

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ cat?: string }> }): Promise<Metadata> {
  const { cat } = await searchParams;
  const c = categories.find((x) => x.key === cat) || categories[0];
  return {
    title: `${c.name} 시장`,
    description: `${c.name} AI 추천 순위 상위 브랜드를 주식처럼 사고파는 랭크장 시장. 1위 ${c.stocks[0]?.name}. 측정 주 ${weekStart}, 출처 GenRank.com.`,
  };
}

export default async function Home({ searchParams }: { searchParams: Promise<{ cat?: string }> }) {
  const { cat } = await searchParams;
  const c = categories.find((x) => x.key === cat) || categories[0];
  return (
    <>
      <section className="hero hero-grid">
        <div className="hero-copy">
        <h1>AI 추천 순위를<br />주식처럼 사고파세요</h1>
        <p>다음 주 순위가 오를 브랜드를 싸게 사서 수익을 내는 모의투자 게임이에요.
          가상 포인트 100만 점으로 가입 없이 바로 시작해요. 기준가는 실제 AI 추천 순위로 정해지고,
          수요 변동은 기준가 대비 ±20% 안에서 매일 움직여요.</p>
        <p className="meta-line">측정 주 {weekStart} · 인기 카테고리 20개 · 출처: GenRank.com</p>
        </div>
        <div className="hero-mascot">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/mascot/rank-mascot.webp" alt="상승 차트와 트로피를 든 랭크장 마스코트" />
        </div>
      </section>
      <MarketView catKey={c.key} />
    </>
  );
}
