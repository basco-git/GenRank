"use client";
import { useSyncExternalStore } from "react";
import { weekStart } from "@/lib/week";

// 후보는 이 브라우저에만 저장한다. 담을 때의 순위와 측정 주를 남겨 다음 주 순위와 비교한다.
export interface Pick { g: string; id: string; w: string; rank: number; week: string }
const KEY = "only-first:picks";
const EMPTY: Pick[] = [];
let cache: { raw: string | null; list: Pick[] } = { raw: null, list: EMPTY };
const listeners = new Set<() => void>();

function read(): Pick[] {
  let raw: string | null = null;
  try { raw = localStorage.getItem(KEY); } catch { return cache.list; }
  if (raw === cache.raw) return cache.list;
  let list = EMPTY;
  try {
    const v = JSON.parse(raw || "[]");
    if (Array.isArray(v)) list = v.filter((p) => p && typeof p.g === "string" && typeof p.id === "string" && typeof p.w === "string" && typeof p.rank === "number");
  } catch { /* 깨진 값은 빈 목록으로 본다 */ }
  cache = { raw, list };
  return list;
}
function subscribe(fn: () => void) {
  listeners.add(fn);
  window.addEventListener("storage", fn);
  return () => { listeners.delete(fn); window.removeEventListener("storage", fn); };
}
export const usePicks = () => useSyncExternalStore(subscribe, read, () => EMPTY);

export function togglePick(p: Omit<Pick, "week">) {
  const now = read();
  const has = now.some((x) => x.g === p.g && x.id === p.id);
  const next = has ? now.filter((x) => !(x.g === p.g && x.id === p.id)) : [...now, { ...p, week: weekStart }];
  const raw = JSON.stringify(next);
  try { localStorage.setItem(KEY, raw); } catch { /* 저장이 막힌 브라우저: 이번 방문 동안만 유지 */ cache = { raw: cache.raw, list: next }; }
  listeners.forEach((fn) => fn());
}
