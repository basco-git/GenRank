"use client";
import { useEffect, useState } from "react";
import type { Group } from "@/lib/data";
import { genrankCategory } from "@/lib/site";
import { weekStart } from "@/lib/week";

type Status = "loading" | "slow" | "live" | "no-key" | "limited" | "empty" | "failed";
export interface Live { group: Group; status: Status; week: string; fetchedAt: string | null }
const SLOW_MS = 4000;
const GIVE_UP_MS = 28_000;
// 오류 안내를 바로 확인하는 주소: /vacuum?demo=slow, empty, limited, failed
const DEMO = ["slow", "empty", "limited", "failed"] as const;

// 저장된 순위로 먼저 그리고, GenRank API 응답이 오면 그 순위로 바꾼다.
export function useLiveGroup(stored: Group): Live {
  const [live, setLive] = useState<Live>({ group: stored, status: "loading", week: weekStart, fetchedAt: null });
  useEffect(() => {
    const demo = DEMO.find((d) => d === new URLSearchParams(window.location.search).get("demo"));
    if (demo) return setLive((v) => ({ ...v, status: demo }));
    const ctrl = new AbortController();
    let gone = false;
    const slow = setTimeout(() => setLive((v) => ({ ...v, status: "slow" })), SLOW_MS);
    const giveUp = setTimeout(() => ctrl.abort(), GIVE_UP_MS);
    (async () => {
      let next: Partial<Live> = { status: "failed" };
      try {
        const res = await fetch(`/api/genrank/${stored.slug}`, { signal: ctrl.signal });
        const body = await res.json();
        if (res.ok) next = { group: body.group, status: "live", week: body.group.weekStart, fetchedAt: body.fetchedAt };
        else if (["no-key", "limited", "empty"].includes(body.reason)) next = { status: body.reason };
      } catch { /* 연결 실패와 시간 초과는 failed로 알린다 */ }
      clearTimeout(slow);
      clearTimeout(giveUp);
      if (!gone) setLive((v) => ({ ...v, ...next }));
    })();
    return () => { gone = true; clearTimeout(slow); clearTimeout(giveUp); ctrl.abort(); };
  }, [stored]);
  return live;
}

const MESSAGE: Record<Exclude<Status, "live">, string> = {
  loading: "GenRank에서 최신 순위를 확인하고 있어요.",
  slow: "GenRank 응답이 늦어지고 있어요. 저장해 둔 순위로 먼저 보여 드려요.",
  "no-key": "지금은 저장해 둔 순위예요.",
  limited: "GenRank 호출 한도에 걸려 저장해 둔 순위를 보여 드려요.",
  empty: "GenRank가 빈 결과를 보내서 저장해 둔 순위를 보여 드려요.",
  failed: "GenRank에 연결하지 못해 저장해 둔 순위를 보여 드려요.",
};
const time = (iso: string) => new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(iso));

export function SourceNote({ live }: { live: Live }) {
  return (
    <p className="source">
      출처: <a href={genrankCategory(live.group.key)} target="_blank" rel="noreferrer">GenRank.com {live.group.name} 순위</a> · <span className="week">측정 주 {live.week}</span>
      <span role="status" className={live.status}>{live.status === "live" ? `GenRank API에서 ${time(live.fetchedAt!)}에 받은 순위예요.` : MESSAGE[live.status]}</span>
    </p>
  );
}
