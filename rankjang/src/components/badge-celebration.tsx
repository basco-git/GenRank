"use client";
// 배지 단계가 오르면 축하 연출을 보여준다.
// 본 단계는 localStorage에 기록해 같은 배지로 반복 축하하지 않는다.
// 처음 켤 때는 현재 단계를 조용히 기록만 한다(과거 배지 일괄 축하 방지).
import { useEffect, useRef, useState } from "react";
import { STAGE_NAMES, BadgeProgress } from "@/lib/badges";
import { useGame } from "./game";
import { useBadgeProgress } from "./use-badges";
import { BadgeArt } from "./badge-art";

const SEEN_KEY = "rankjang-badge-stages";
const CONFETTI = ["#fa5252", "#ffd43b", "#51cf66", "#4dabf7", "#ff8fab", "#9775fa"];

export function BadgeCelebration() {
  const g = useGame();
  const { all } = useBadgeProgress();
  const [queue, setQueue] = useState<BadgeProgress[]>([]);
  const initialized = useRef(false);
  const stagesKey = all.map((b) => `${b.track.id}:${b.stage}`).join(",");

  useEffect(() => {
    if (!g.ready) return;
    const current = Object.fromEntries(all.map((b) => [b.track.id, b.stage]));
    let seen: Record<string, number> | null = null;
    try {
      const raw = localStorage.getItem(SEEN_KEY);
      seen = raw ? JSON.parse(raw) : null;
    } catch {}
    if (!seen || !initialized.current && !seen) {
      try { localStorage.setItem(SEEN_KEY, JSON.stringify(current)); } catch {}
      initialized.current = true;
      return;
    }
    initialized.current = true;
    const risen = all.filter((b) => b.stage > (seen![b.track.id] ?? 0));
    if (risen.length) setQueue((q) => [...q, ...risen]);
    try { localStorage.setItem(SEEN_KEY, JSON.stringify({ ...seen, ...current })); } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g.ready, stagesKey]);

  // 업적 페이지의 미리보기 버튼
  useEffect(() => {
    const onPreview = () => {
      const best = [...all].sort((a, b) => b.stage - a.stage)[0];
      if (best) setQueue((q) => [...q, { ...best, stage: Math.max(1, best.stage) }]);
    };
    window.addEventListener("rankjang-badge-preview", onPreview);
    return () => window.removeEventListener("rankjang-badge-preview", onPreview);
  }, [all]);

  const current = queue[0];
  useEffect(() => {
    if (!current) return;
    const t = setTimeout(() => setQueue((q) => q.slice(1)), 6500);
    return () => clearTimeout(t);
  }, [current]);

  if (!current) return null;
  return (
    <div className="badge-celebration" role="dialog" aria-label="배지 획득 축하">
      <div className="confetti" aria-hidden="true">
        {Array.from({ length: 36 }, (_, i) => (
          <i key={i} style={{
            left: `${(i * 37) % 100}%`,
            background: CONFETTI[i % CONFETTI.length],
            animationDelay: `${(i % 12) * 0.14}s`,
            transform: `rotate(${(i * 53) % 360}deg)`,
          }} />
        ))}
      </div>
      <div className="badge-celebration-card">
        <p className="badge-celebration-kicker">배지가 자랐어요</p>
        <BadgeArt stage={current.stage} size={104} />
        <h2>{current.track.name} · {STAGE_NAMES[current.stage]}</h2>
        <p className="sub">{current.track.desc} {current.value}{current.track.unit} 달성
          {current.nextThreshold != null
            ? ` · 다음 ${STAGE_NAMES[current.stage + 1]}까지 ${current.remaining}${current.track.unit} 남았어요`
            : " · 최고 단계 열매를 맺었어요"}</p>
        <button className="btn" onClick={() => setQueue((q) => q.slice(1))}>좋아요</button>
      </div>
    </div>
  );
}
