import type { Metadata } from "next";
import { AchievementsView } from "@/components/views";
export const metadata: Metadata = { title: "내 업적", description: "랭크장 등급과 칭호, 성장형 배지와 시즌 기록을 확인하세요.", alternates: { canonical: "/achievements" } };
export default function Page() { return <AchievementsView />; }
