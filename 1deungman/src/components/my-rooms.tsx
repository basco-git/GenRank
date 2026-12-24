"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { WHO } from "@/lib/family.mjs";
import { readDeals, type MyDeal } from "./deal-store";

// 이 브라우저에서 보낸 질문. 화면을 닫았다가 와도 답을 찾을 수 있게 한다.
export interface Mine { id: string; who: keyof typeof WHO; name: string }
const KEY = "only-first:rooms";
const MAX = 5;

export function readMine(): Mine[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(v) ? v.filter((r) => r && typeof r.id === "string" && typeof r.name === "string" && Object.hasOwn(WHO, r.who)).slice(0, MAX) : [];
  } catch { return []; }
}
export function remember(r: Mine) {
  try { localStorage.setItem(KEY, JSON.stringify([r, ...readMine().filter((x) => x.id !== r.id)].slice(0, MAX))); } catch { /* 저장이 막힌 브라우저에서는 목록만 못 보여 준다 */ }
}

export function MyRooms() {
  const [list, setList] = useState<(Mine & { done: boolean })[]>([]);
  const [deals, setDeals] = useState<MyDeal[]>([]);
  useEffect(() => {
    let gone = false;
    setDeals(readDeals());
    (async () => {
      const found = await Promise.all(readMine().map(async (r) => {
        try {
          const res = await fetch(`/api/room/${r.id}`);
          if (res.status === 404) return null;
          return { ...r, done: res.ok && Boolean((await res.json()).code) };
        } catch { return { ...r, done: false }; }
      }));
      if (!gone) setList(found.filter((r) => r !== null));
    })();
    return () => { gone = true; };
  }, []);
  if (!list.length && !deals.length) return null;
  return (
    <section className="mine" aria-label="여쭤본 것">
      {list.map((r) => <Link key={r.id} href={`/room/${r.id}`} className={r.done ? "done" : ""}><span>{WHO[r.who]} {r.name}</span><b>{r.done ? "답 왔어요! 보기" : "답 기다리는 중"}</b></Link>)}
      {deals.map((d) => <Link key={d.id} href={`/deal/${d.id}`}><span>{WHO[d.who]} {d.name}</span><b>같이 정하는 중</b></Link>)}
    </section>
  );
}
