import type { Metadata } from "next";
import { FeedView } from "@/components/views";
export const metadata: Metadata = { title: "체결 피드", description: "랭크장 실시간 체결 흐름과 내 체결 내역.", alternates: { canonical: "/feed" } };
export default function Page() { return <FeedView />; }
