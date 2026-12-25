import type { Metadata } from "next";
import Link from "next/link";
import { RoomView } from "@/components/room-view";
import type { SequelState } from "@/components/sequel";
import { findGroup } from "@/lib/data";
import { WHO, whoOf } from "@/lib/family.mjs";
import { fitCode, ROOM_ID, sequelOf } from "@/lib/rooms.mjs";
import { rooms, type Room } from "@/lib/rooms-db";

export const dynamic = "force-dynamic";
// 한 사람의 답을 기다리는 개인 화면이라 검색에 넣지 않는다.
export const metadata: Metadata = { title: "답 기다리는 중", robots: { index: false } };

export default async function RoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let room: Room | null = null;
  let broken = !rooms;
  if (rooms && ROOM_ID.test(id)) try { room = await rooms.get(id); } catch { broken = true; }
  const group = room && findGroup(room.grp);
  if (!room || !group) return (
    <article className="product"><h1>{broken ? "지금은 답을 확인할 수 없어요" : "없거나 오래된 질문이에요"}</h1><p className="lead">{broken ? "잠시 뒤 이 화면을 다시 열어 주세요." : "답은 마지막으로 쓴 날부터 180일 동안 맡아 둬요. 다시 여쭤봐 주세요."}</p><div className="actions"><Link className="go" href="/">처음으로</Link></div></article>
  );
  const first = fitCode(room.code, group.situations.length);
  return <RoomView id={id} group={group} who={whoOf(room.who) as keyof typeof WHO} first={first} sequel={sequelOf(room) as SequelState | null} outdated={Boolean(room.code && !first)} />;
}
