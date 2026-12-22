import type { Metadata } from "next";
import { RoomView } from "@/components/room";

export const metadata: Metadata = {
  title: "내 방 꾸미기",
  description: "두 강아지 마스코트와 지내는 방을 가구·소품·배경으로 꾸미고, 물건과 연결된 AI 추천 순위를 확인하세요. 출처 GenRank.com.",
};

export default function Page() {
  return <RoomView />;
}
