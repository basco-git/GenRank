import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Black_Han_Sans } from "next/font/google";
import "./globals.css";
import { DataFreshness } from "@/components/data-freshness";
import { PicksLink } from "@/components/picks-link";
import { generatedAt, toppled, upsets, weekStart } from "@/lib/data";
import { SITE, siteUrl } from "@/lib/site";

const display = Black_Han_Sans({ weight: "400", preload: false, variable: "--display", display: "swap" });
const description = `부모님께 링크로 여쭤보고, 고르신 말에 맞는 가전을 AI 추천에서 다시 찾아 드립니다. 구매 상황 ${upsets.length}개 중 ${toppled.length}개에서 종합 1등이 밀려났습니다.`;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: `${SITE} | 부모님 가전 대신 고르기`, template: `%s | ${SITE}` },
  description,
  openGraph: { title: SITE, description, type: "website", locale: "ko_KR", siteName: SITE, images: ["/og"] },
  twitter: { card: "summary_large_image", title: SITE, description, images: ["/og"] },
};
export const viewport: Viewport = { themeColor: "#ffd81f", colorScheme: "light" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className={display.variable}>
      <body>
        <header className="bar"><Link href="/" className="home">{SITE}</Link><nav><Link href="/vacuum">내 것 고르기</Link><PicksLink /><Link href="/how">계산 방법</Link></nav></header>
        <main>{children}</main>
        <footer>
          <p>순위는 AI가 얼마나 자주, 앞에서 추천했는지를 뜻해요. 제품 품질이나 판매량 순위가 아니에요. 캐릭터 대사는 저희가 쓴 농담이고, AI 이름이 붙은 문장만 실제 답변이에요.</p>
          <p>출처: <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noreferrer">GenRank.com</a> · <DataFreshness weekStart={weekStart} generatedAt={generatedAt} /></p>
        </footer>
      </body>
    </html>
  );
}
