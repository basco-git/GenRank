"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { WHO } from "@/lib/family.mjs";

// 이 브라우저의 열쇠. 제안한 사람과 동의한 자리를 알아보는 데만 쓰는 아무 뜻 없는 값이다.
const KEY = "only-first:key";
export const LIST = "only-first:deals";
const MAX = 10;
let memory: string | null = null;
export function myKey(): string {
  try { memory = localStorage.getItem(KEY) || memory; } catch { /* 저장이 막히면 이번 방문 동안만 쓴다 */ }
  if (!memory) {
    memory = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(12)))).replace(/\+/g, "-").replace(/\//g, "_");
    try { localStorage.setItem(KEY, memory); } catch { /* 위와 같음 */ }
  }
  return memory;
}

export interface MyDeal { id: string; who: keyof typeof WHO; name: string; tag: string }
export function readDeals(): MyDeal[] {
  try {
    const v = JSON.parse(localStorage.getItem(LIST) || "[]");
    return Array.isArray(v) ? v.filter((d) => d && [d.id, d.who, d.name, d.tag].every((x) => typeof x === "string")).slice(0, MAX) : [];
  } catch { return []; }
}
export function rememberDeal(d: MyDeal) {
  try { localStorage.setItem(LIST, JSON.stringify([d, ...readDeals().filter((x) => x.id !== d.id)].slice(0, MAX))); } catch { /* 목록만 못 보여 준다 */ }
}

// 같이 정하기를 연 결과 화면. 다 정해지면 제2화 날짜를 잡으러 돌아간다.
const FROM = "only-first:deal-room";
const links = (): [string, string][] => { try { const v = JSON.parse(localStorage.getItem(FROM) || "[]"); return Array.isArray(v) ? v : []; } catch { return []; } };
export const roomOf = (deal: string) => links().find(([d]) => d === deal)?.[1] ?? null;
export function linkRoom(deal: string, room: string) {
  try { localStorage.setItem(FROM, JSON.stringify([[deal, room], ...links().filter(([d]) => d !== deal)].slice(0, MAX))); } catch { /* 바로가기만 빠진다 */ }
}

const EVERY_MS = 4000;
// 화면이 보이는 동안 상태를 맞춘다. 보내는 중에 받은 옛 상태로 덮지 않는다.
export function useDeal<T>(id: string, first: T) {
  const [deal, setDeal] = useState(first);
  const [trouble, setTrouble] = useState(false);
  const turn = useRef(0);
  const call = useCallback(async (body?: object) => {
    const mine = ++turn.current;
    const res = await fetch(`/api/deal/${id}`, { method: body ? "POST" : "GET", headers: { "x-deal-key": myKey(), ...(body && { "Content-Type": "application/json" }) }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(15_000) });
    const got = await res.json();
    if (mine === turn.current && got.deal) setDeal(got.deal);
    return res.ok ? null : (got.reason as string);
  }, [id]);
  useEffect(() => {
    let busy = false;
    const check = async () => {
      if (document.hidden || busy || sending.current) return;
      busy = true;
      try { setTrouble((await call()) !== null); } catch { setTrouble(true); }
      busy = false;
    };
    check();
    const t = setInterval(check, EVERY_MS);
    document.addEventListener("visibilitychange", check);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", check); };
  }, [call]);
  const sending = useRef(false);
  const [busy, setBusy] = useState(false);
  const send = async (body: object): Promise<string | null> => {
    sending.current = true; setBusy(true);
    try {
      const reason = await call(body);
      if (reason === "changed" || reason === "taken") await call();
      return reason;
    } catch { return "failed"; } finally { sending.current = false; setBusy(false); }
  };
  return { deal, trouble, busy, send };
}
