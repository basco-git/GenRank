"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { WHO } from "@/lib/family.mjs";
import { linkRoom, myKey, readDeals } from "./deal-store";

// 결과에서 가족 결정 화면을 연다. 같은 답으로 이미 만들었으면 그 화면으로 돌아간다.
export function DecideButton({ slug, who, code, ids, room, fallback, planned }: { slug: string; who: keyof typeof WHO; code: string; ids: string[]; room?: string; fallback: () => void; planned?: boolean }) {
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const go = (id: string) => { if (room) linkRoom(id, room); router.push(`/deal/${id}`); };
  const open = async () => {
    setBusy(true);
    try {
      // 방에서 왔으면 서버가 그 방의 결정 화면 하나로 이어 준다.
      const old = room ? undefined : readDeals().find((d) => d.tag === `${slug}:${who}:${code}:${ids[0]}`);
      if (old && (await fetch(`/api/deal/${old.id}`)).ok) return go(old.id);
      const res = await fetch("/api/deal", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ group: slug, who, code, ids, room, key: myKey() }) });
      if (res.ok) return go((await res.json()).id);
    } catch { /* 저장소가 없으면 예전처럼 링크만 보낸다 */ }
    setBusy(false);
    fallback();
  };
  return <button type="button" className="big" onClick={open} disabled={busy}>{busy ? "여는 중…" : planned ? "사러 갈 날과 비용 보기" : "사러 갈 날 잡기"}</button>;
}
