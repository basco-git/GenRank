import type { Metadata } from "next";
import { LeagueView } from "@/components/views";
export const metadata: Metadata = { title: "리그", description: "이번 주 시즌 수익률 리그 순위. 내 수익률이 바로 반영돼요.", alternates: { canonical: "/league" } };
export default function Page() { return <LeagueView />; }
