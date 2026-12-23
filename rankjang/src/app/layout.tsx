import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { GameProvider } from "@/components/game";
import { TopGradeChip } from "@/components/top-grade";
import { BadgeCelebration } from "@/components/badge-celebration";
import { categories, weekStart, generatedAt } from "@/lib/market";
import { siteUrl } from "@/lib/site";
import { DataFreshness } from "@/components/data-freshness";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "랭크장 — Ranking Stock | AI 추천 순위 모의주식 게임", template: "%s | 랭크장" },
  description: "AI가 추천하는 브랜드 순위를 주식처럼 사고팔며 다음 주 순위를 예측하는 모의투자 게임. 가상 포인트 100만 점으로 바로 시작하세요.",
  openGraph: { title: "랭크장 — Ranking Stock", description: "AI 추천 순위를 사고파는 모의투자 게임", type: "website", locale: "ko_KR", siteName: "랭크장", url: "/" },
  twitter: { card: "summary_large_image", title: "랭크장 — Ranking Stock", description: "AI 추천 순위를 사고파는 모의투자 게임. 가상 포인트 100만 점으로 바로 시작하세요." },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const ticker = categories.slice(0, 10).map((c) => c.stocks[0]);
  return (
    <html lang="ko">
      <body>
        <GameProvider>
          <header className="top">
            <div className="top-in">
              <Link href="/" className="logo">랭크장<small>RANKING STOCK</small></Link>
              <nav className="main">
                <Link href="/?market=challenger">챌린저 시장</Link><Link href="/?market=practice">연습 시장</Link><Link href="/portfolio">연습 포트폴리오</Link>
                <Link href="/league">리그</Link><Link href="/achievements">업적</Link><Link href="/room">내 방</Link><Link href="/feed">체결 피드</Link><Link href="/guide">가이드</Link>
              </nav>
              <TopGradeChip />
            </div>
            <div className="ticker" aria-label="카테고리 1위 종목">
              <div className="ticker-track">
                {[0, 1].map((dup) => (
                  <span className="ticker-set" key={dup} aria-hidden={dup === 1}>
                    {ticker.map((s, i) => <span key={i}><b>{categories[i].name} 1위</b> {s.name} · {s.score}점</span>)}
                  </span>
                ))}
              </div>
            </div>
          </header>
          <main className="wrap">{children}</main>
          <BadgeCelebration />
          <footer className="wrap">
            랭크장은 AI 추천 브랜드 순위를 소재로 한 모의투자 게임이에요. 실제 돈이 오가지 않고, 순위는 품질이나 판매 순위가 아니에요.<br />
            순위 데이터 출처: <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noreferrer">GenRank.com</a> · <DataFreshness weekStart={weekStart} generatedAt={generatedAt} /> · 출처: GenRank.com
          </footer>
        </GameProvider>
      </body>
    </html>
  );
}
