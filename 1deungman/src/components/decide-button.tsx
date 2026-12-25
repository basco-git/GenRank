"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { WHO } from "@/lib/family.mjs";
import { linkRoom, myKey, readDeals } from "./deal-store";

// 결과에서 가족 결정 화면을 연다. 같은 답으로 이미 만들었으면 그 화면으로 돌아간다.
export function DecideButton({ slug, who, code, ids, room, fallback }: { slug: string; who: keyof typeof WHO; code: string; ids: string[]; room?: string; fallback: () => void }) {
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const go = (id: string) => { if (room) linkRoom(id, room); router.push(`/deal/${id}`); };
  const open = async () => {
    setBusy(true);
    try {
      const old = readDeals().find((d) => d.tag === `${slug}:${who}:${code}:${ids[0]}`);
      if (old && (await fetch(`/api/deal/${old.id}`)).ok) return go(old.id);
      const res = await fetch("/api/deal", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ group: slug, who, code, ids, key: myKey() }) });
      if (res.ok) return go((await res.json()).id);
    } catch { /* 저장소가 없으면 예전처럼 링크만 보낸다 */ }
    setBusy(false);
    fallback();
  };
  return <button type="button" className="go" onClick={open} disabled={busy}>{busy ? "여는 중…" : `${WHO[who]}·형제자매와 같이 정하기`}</button>;
}
