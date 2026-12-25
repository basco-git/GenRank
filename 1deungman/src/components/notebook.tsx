"use client";
import { useEffect, useState } from "react";
import { ASK, WHO } from "@/lib/family.mjs";

// 속말 수첩: 부모님이 고르신 말을 이 브라우저에 적어 두고, 다음 가전을 고를 때와 새 측정 주에 다시 꺼낸다.
export interface Note { room: string; who: keyof typeof WHO; g: keyof typeof ASK; name: string; said: string[]; code: string; best: string; bestName: string; week: string }
const KEY = "only-first:notes", MAX = 12;
export function readNotes(): Note[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(v) ? v.filter((n) => n && Object.hasOwn(WHO, n.who) && Object.hasOwn(ASK, n.g) && Array.isArray(n.said) && [n.room, n.name, n.code, n.best, n.bestName, n.week].every((x) => typeof x === "string")).slice(0, MAX) : [];
  } catch { return []; }
}
export const saveNotes = (list: Note[]) => { try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX))); } catch { /* 저장이 막히면 수첩만 빠진다 */ } };
export const writeNote = (n: Note) => saveNotes([n, ...readNotes().filter((x) => x.room !== n.room)]);
export const wordsOf = (n: Note) => n.said.map((k) => (ASK[n.g].says as Record<string, string>)[k]).filter(Boolean).join(", ");

// 다른 가전을 고를 때 하신 말. except는 지금 고르는 가전.
export function Notebook({ who, except, erase = false }: { who: keyof typeof WHO; except?: string; erase?: boolean }) {
  const [list, setList] = useState<Note[]>([]);
  useEffect(() => setList(readNotes()), []);
  const mine = list.filter((n) => n.who === who && n.g !== except && wordsOf(n));
  if (!mine.length) return null;
  const drop = (room: string) => { const next = list.filter((n) => n.room !== room); saveNotes(next); setList(next); };
  return (
    <div className="notebook">
      <h3>{WHO[who]} 속말 수첩</h3>
      <ul>{mine.slice(0, 4).map((n) => <li key={n.room}><span>{n.name}</span> <b>({wordsOf(n)})</b>{erase && <button type="button" className="textlink" aria-label={`${n.name} 때 하신 말 지우기`} onClick={() => drop(n.room)}>지우기</button>}</li>)}</ul>
    </div>
  );
}
