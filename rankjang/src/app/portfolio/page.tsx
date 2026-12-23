import type { Metadata } from "next";
import { PortfolioView } from "@/components/views";
export const metadata: Metadata = { title: "내 포트폴리오", description: "랭크장 보유 종목, 수익률, 배당과 공유 카드를 확인하세요.", alternates: { canonical: "/portfolio" } };
export default function Page() { return <PortfolioView />; }
