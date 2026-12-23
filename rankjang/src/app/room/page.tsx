import type { Metadata } from "next";
import { RoomView } from "@/components/room";

export const metadata: Metadata = {
  title: "내 방 꾸미기",
  description: "한샘 소파처럼 순위 매길 수 있는 브랜드 제품으로 방을 꾸미고, 물품과 정확히 연결된 AI 추천 순위를 확인하세요. 출처 GenRank.com.",
  alternates: { canonical: "/room" },
};

export default function Page() {
  return <RoomView />;
}
