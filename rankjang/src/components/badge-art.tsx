"use client";
// 성장형 배지 이미지: 단계가 오를수록 씨앗 → 새싹 → 꽃 → 열매로 자란다.
// 0단계(미획득)는 흐릿한 씨앗 윤곽, 테두리 색은 동·은·금·다이아몬드 순으로 바뀐다.
import { STAGE_COLORS, STAGE_NAMES } from "@/lib/badges";

export function BadgeArt({ stage, size = 56 }: { stage: number; size?: number }) {
  const s = Math.max(0, Math.min(4, stage));
  const ring = STAGE_COLORS[s];
  const dim = s === 0;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img"
      aria-label={`배지 ${STAGE_NAMES[s]} 단계`} className="badge-art"
      style={dim ? { opacity: 0.45, filter: "grayscale(1)" } : undefined}>
      <circle cx="32" cy="32" r="29" fill={dim ? "#f1f3f5" : s === 4 ? "#e3fafc" : "#fff8e1"}
        stroke={ring} strokeWidth={s === 4 ? 3.5 : 2.5} strokeDasharray={dim ? "4 4" : undefined} />
      {/* 흙 */}
      <path d="M14 50 Q32 44 50 50 L50 53 Q32 58 14 53 Z" fill={dim ? "#ced4da" : "#b07d4f"} />
      {s <= 1 && (
        <>
          {/* 씨앗 */}
          <ellipse cx="32" cy="44" rx="7" ry="9" fill={dim ? "#dee2e6" : "#8c5a2b"}
            stroke={dim ? "#adb5bd" : "#6b421c"} strokeWidth="1.6" transform="rotate(-14 32 44)" />
          <path d="M28 38 Q32 34 36 38" fill="none" stroke={dim ? "#adb5bd" : "#d9a05b"} strokeWidth="1.8" strokeLinecap="round" />
          {s === 1 && <path d="M32 36 Q32 31 35 28" fill="none" stroke="#2f9e44" strokeWidth="2.4" strokeLinecap="round" />}
        </>
      )}
      {s >= 2 && (
        <>
          {/* 줄기 */}
          <path d="M32 50 Q31 38 32 27" fill="none" stroke="#2f9e44" strokeWidth="3" strokeLinecap="round" />
          {/* 잎 */}
          <path d="M32 38 Q22 38 18 29 Q28 28 32 35 Z" fill="#51cf66" stroke="#2f9e44" strokeWidth="1.4" />
          <path d="M32 33 Q42 33 46 24 Q36 23 32 30 Z" fill="#69db7c" stroke="#2f9e44" strokeWidth="1.4" />
        </>
      )}
      {s === 3 && (
        <>
          {/* 꽃 */}
          {[0, 72, 144, 216, 288].map((deg) => (
            <ellipse key={deg} cx="32" cy="15" rx="5.5" ry="8" fill="#ff8fab" stroke="#e64980" strokeWidth="1.2"
              transform={`rotate(${deg} 32 22)`} />
          ))}
          <circle cx="32" cy="22" r="5" fill="#ffd43b" stroke="#e6a817" strokeWidth="1.4" />
        </>
      )}
      {s === 4 && (
        <>
          {/* 열매 달린 나무 */}
          <circle cx="32" cy="21" r="13" fill="#37b24d" stroke="#2b8a3e" strokeWidth="1.6" />
          <circle cx="24" cy="17" r="3.4" fill="#fa5252" stroke="#c92a2a" strokeWidth="1" />
          <circle cx="38" cy="15" r="3.4" fill="#fa5252" stroke="#c92a2a" strokeWidth="1" />
          <circle cx="32" cy="26" r="3.4" fill="#ff8787" stroke="#c92a2a" strokeWidth="1" />
          <circle cx="41" cy="25" r="3" fill="#ffd43b" stroke="#e6a817" strokeWidth="1" />
          <path d="M20 12 l1.6 3.2 3.4.4 -2.5 2.3.7 3.4 -3.2-1.8 -3.1 1.8.7-3.4 -2.5-2.3 3.4-.4Z" fill="#ffd43b" />
        </>
      )}
    </svg>
  );
}
