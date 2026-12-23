"use client";
// 데이터 생성 시각·측정 주와 신선도를 보여준다. 새 측정 주 시작 후 유예(2일)가
// 지나도 이전 주 데이터면 "갱신 지연" 배지를 띄운다(주간 자동 갱신 실패 감지 장치).
// 정적 렌더링 시점에 고정되지 않도록 마운트 후 현재 시각으로 판정한다.
import { useEffect, useState } from "react";
import { dataFreshness } from "@/lib/freshness.mjs";

export function DataFreshness({ weekStart, generatedAt }: { weekStart: string; generatedAt: string }) {
  const [stale, setStale] = useState(false);
  useEffect(() => {
    setStale(dataFreshness(weekStart, new Date()).stale);
  }, [weekStart]);
  const generatedDate = generatedAt
    ? new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" })
        .format(new Date(generatedAt))
        .replace(/\. /g, "-")
        .replace(/\.$/, "")
    : null;
  return (
    <span className="data-freshness">
      측정 주 {weekStart}
      {generatedDate ? <> · 데이터 생성 {generatedDate}</> : null}
      {stale ? (
        <span className="badge badge-stale" role="status">
          갱신 지연 — 새 측정 주 순위를 아직 반영하지 못했어요
        </span>
      ) : null}
    </span>
  );
}
