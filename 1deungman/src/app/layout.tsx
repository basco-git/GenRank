import type { Metadata, Viewport } from "next";
import { Black_Han_Sans } from "next/font/google";
import "./globals.css";
import { DataFreshness } from "@/components/data-freshness";
import { KakaoReady } from "@/components/kakao-ready";
import { TopBar } from "@/components/top-bar";
import { generatedAt, weekStart } from "@/lib/data";
import { SITE, siteUrl } from "@/lib/site";

const display = Black_Han_Sans({ weight: "400", preload: false, variable: "--display", display: "swap" });
const description = "엄마는 괜찮다고 했습니다. 링크로 부모님 속말을 듣고, 그 말에 맞는 가전을 AI 추천에서 다시 찾아 드립니다.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: `${SITE} | 부모님 가전 대신 고르기`, template: `%s | ${SITE}` },
  description,
  openGraph: { title: SITE, description, type: "website", locale: "ko_KR", siteName: SITE, images: ["/scene/share.png"] },
  twitter: { card: "summary_large_image", title: SITE, description, images: ["/scene/share.png"] },
};
export const viewport: Viewport = { themeColor: "#ffd81f", colorScheme: "light" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className={display.variable}>
      <body>
        <TopBar />
        <KakaoReady />
        <main>{children}</main>
        <footer>
          <p>순위는 AI가 얼마나 자주, 앞에서 추천했는지를 뜻해요. 제품 품질이나 판매량 순위가 아니에요. 캐릭터 대사는 저희가 쓴 농담이고, AI 이름이 붙은 문장만 실제 답변이에요.</p>
          <p>출처: <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noreferrer">GenRank.com</a> · <DataFreshness weekStart={weekStart} generatedAt={generatedAt} /></p>
        </footer>
      </body>
    </html>
  );
}
