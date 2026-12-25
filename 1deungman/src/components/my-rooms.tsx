"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { WHO } from "@/lib/family.mjs";
import { daysLeft } from "@/lib/sequel.mjs";
import { readNotes, saveNotes, type Note } from "./notebook";
import { LIST as DEALS, readDeals, type MyDeal } from "./deal-store";

// 이 브라우저에서 보낸 질문. 화면을 닫았다가 와도 답을 찾을 수 있게 한다.
export interface Mine { id: string; who: keyof typeof WHO; name: string }
const KEY = "only-first:rooms";
const MAX = 10;
const LISTS = [KEY, DEALS];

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
  const [list, setList] = useState<(Mine & { done: boolean; label: string; order: number })[]>([]);
  const [deals, setDeals] = useState<MyDeal[]>([]);
  const [undo, setUndo] = useState<{ list: typeof list; deals: MyDeal[]; saved: (string | null)[] } | null>(null);
  // 새 측정 주에 수첩 속 말의 1등이 바뀌었는지 본다. 열어 보면 새 1등으로 적어 둔다.
  const [moved, setMoved] = useState<(Note & { now: { id: string; name: string; week: string } })[]>([]);
  useEffect(() => {
    let gone = false;
    (async () => {
      const got = await Promise.all(readNotes().slice(0, 5).map(async (n) => {
        try { const res = await fetch(`/api/best?g=${n.g}&w=${n.code}`); const now = res.ok ? await res.json() : null; return now && now.week > n.week && now.id !== n.best ? [{ ...n, now }] : []; } catch { return []; }
      }));
      if (!gone) setMoved(got.flat());
    })();
    return () => { gone = true; };
  }, []);
  const seen = (m: (typeof moved)[number]) => saveNotes(readNotes().map((n) => (n.room === m.room ? { ...n, best: m.now.id, bestName: m.now.name, week: m.now.week } : n)));
  useEffect(() => {
    let gone = false;
    setDeals(readDeals());
    (async () => {
      const found = await Promise.all(readMine().map(async (r) => {
        try {
          const res = await fetch(`/api/room/${r.id}`);
          if (res.status === 404) return null;
          const { code, sequel } = res.ok ? await res.json() : {};
          const left = sequel ? daysLeft(sequel.ask) : 0, toTrip = sequel ? daysLeft(sequel.at) : 0;
          const label = sequel?.after ? "제2화 자막 도착!" : sequel ? (toTrip ? `사러 가는 날까지 ${toTrip}일` : left ? `안부 묻는 날까지 ${left}일` : "써 보니 어떠신지 여쭤볼 때예요") : code ? "자막 도착! 보기" : "자막 기다리는 중";
          // 지금 할 일이 있는 것부터: 제2화 도착, 여쭤볼 날, 자막 도착, 기다리는 중
          const order = sequel?.after ? 0 : sequel ? (left ? 4 : 1) : code ? 2 : 3;
          return { ...r, done: Boolean(code) && !(sequel && !sequel.after && left > 0), label, order };
        } catch { return { ...r, done: false, label: "자막 기다리는 중", order: 3 }; }
      }));
      const kept = new Set(readMine().map((r) => r.id)); // 확인하는 사이에 지운 것은 다시 띄우지 않는다
      if (!gone) setList(found.filter((r) => r !== null).filter((r) => kept.has(r.id)).sort((a, b) => a.order - b.order));
    })();
    return () => { gone = true; };
  }, []);
  // 이 브라우저의 목록에서만 지운다. 부모님께 드린 링크와 받은 답은 그대로라서 바로 되돌릴 수 있다.
  const drop = (gone: (id: string) => boolean) => {
    setUndo({ list, deals, saved: LISTS.map((k) => localStorage.getItem(k)) });
    for (const k of LISTS) try { localStorage.setItem(k, JSON.stringify((JSON.parse(localStorage.getItem(k) || "[]") as { id: string }[]).filter((x) => !gone(x.id)))); } catch { /* 저장이 막히면 화면에서만 지운다 */ }
    setList(list.filter((r) => !gone(r.id)));
    setDeals(deals.filter((d) => !gone(d.id)));
  };
  const back = () => {
    if (!undo) return;
    LISTS.forEach((k, i) => { const v = undo.saved[i]; try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* 위와 같음 */ } });
    setList(undo.list);
    setDeals(undo.deals);
    setUndo(null);
  };
  const count = list.length + deals.length;
  if (!count && !undo && !moved.length) return null;
  const x = (id: string, label: string) => <button type="button" className="drop" aria-label={`${label} 목록에서 지우기`} onClick={() => drop((v) => v === id)}>지우기</button>;
  return (
    <section className="mine" aria-label="여쭤본 것">
      {count > 0 && <div className="mine-top"><h2>여쭤본 것 {count}개</h2><button type="button" className="textlink" onClick={() => drop(() => true)}>전부 지우기</button></div>}
      {moved.map((m) => <div key={m.room} className="mine-row"><Link href={`/answer/${m.g}?who=${m.who}&w=${m.code}`} className="done" onClick={() => seen(m)}><span>{WHO[m.who]} {m.name} 1등이 바뀌었어요</span><b>{m.bestName} → {m.now.name}</b></Link></div>)}
      {list.map((r) => <div key={r.id} className="mine-row"><Link href={`/room/${r.id}`} className={r.done ? "done" : ""}><span>{WHO[r.who]} {r.name}</span><b>{r.label}</b></Link>{x(r.id, `${WHO[r.who]} ${r.name}`)}</div>)}
      {deals.map((d) => <div key={d.id} className="mine-row"><Link href={`/deal/${d.id}`}><span>{WHO[d.who]} {d.name}</span><b>같이 정하는 중</b></Link>{x(d.id, `${WHO[d.who]} ${d.name}, 같이 정하는 중`)}</div>)}
      {undo && <p className="mine-undo" role="status">목록에서 지웠어요. 보낸 링크는 그대로 열려요. <button type="button" className="textlink" onClick={back}>되돌리기</button></p>}
    </section>
  );
}
