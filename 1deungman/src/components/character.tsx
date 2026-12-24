// 가전 캐릭터. 몸통은 제품군마다, 표정은 처지마다 다르다.
export type Mood = "smug" | "shock" | "joy" | "shy";
const Face = ({ mood, x, y }: { mood: Mood; x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`} fill="none" stroke="#111" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
    {mood === "smug" && <><path d="M-17-3h11M6-3h11" /><circle cx="-10" cy="1" r="2" fill="#111" /><circle cx="13" cy="1" r="2" fill="#111" /><path d="M-6 13q9 4 14-4" /></>}
    {mood === "shock" && <><circle cx="-12" cy="-2" r="7" fill="#fff" /><circle cx="12" cy="-2" r="7" fill="#fff" /><circle cx="-12" cy="-2" r="1.5" fill="#111" /><circle cx="12" cy="-2" r="1.5" fill="#111" /><ellipse cx="0" cy="15" rx="5" ry="7" fill="#111" /></>}
    {mood === "joy" && <><path d="M-18 0q6-9 12 0M6 0q6-9 12 0" /><path d="M-11 8h22q-2 13-11 13t-11-13z" fill="#c81e1e" /></>}
    {mood === "shy" && <><circle cx="-10" cy="0" r="2.5" fill="#111" /><circle cx="10" cy="0" r="2.5" fill="#111" /><path d="M-5 11q5-4 10 0" /></>}
  </g>
);
const line = { stroke: "#111", strokeWidth: 4, strokeLinejoin: "round", strokeLinecap: "round" } as const;

export function Character({ kind, mood, color = "#fff" }: { kind: string; mood: Mood; color?: string }) {
  const up = mood === "joy";
  return (
    <svg viewBox="0 0 120 150" className={`char ${mood}`} aria-hidden="true">
      <g className="limbs" fill="none" {...line}>
        <path d={up ? "M28 82 8 52M92 82l20-30" : mood === "smug" ? "M28 84 14 96l14 8M92 84l14 12-14 8" : "M28 84 12 104M92 84l16 20"} />
        <path d="M46 124v18h-9M74 124v18h9" />
      </g>
      {kind === "vacuum" && <><path d="M60 44V10h18" fill="none" {...line} strokeWidth="8" /><rect x="26" y="42" width="68" height="70" rx="20" fill={color} {...line} /><path d="M18 126q0-16 20-16h44q20 0 20 16z" fill="#8e949d" {...line} /><Face mood={mood} x={60} y={74} /></>}
      {kind === "coffee" && <><path d="M24 30h72v96H24z" fill={color} {...line} /><path d="M24 30q0-12 12-12h48q12 0 12 12z" fill="#8e949d" {...line} /><path d="M52 98h16v8H52z" fill="#111" {...line} /><path d="M50 112h20l-3 12H53z" fill="#fff" {...line} /><Face mood={mood} x={60} y={62} /></>}
      {kind === "water" && <><rect x="32" y="14" width="56" height="112" rx="10" fill={color} {...line} /><path d="M52 88h16v7H52z" fill="#111" {...line} /><path d="M60 101q-6 8 0 10 6-2 0-10z" fill="#4aa3df" {...line} strokeWidth="2.5" /><Face mood={mood} x={60} y={50} /></>}
      {kind === "air" && <><rect x="26" y="20" width="68" height="106" rx="30" fill={color} {...line} /><path d="M42 98h36M42 107h36M46 116h28" fill="none" {...line} strokeWidth="3" /><path d="M44 10q6-7 0-13M60 10q6-7 0-13M76 10q6-7 0-13" transform="translate(0 6)" fill="none" {...line} strokeWidth="3" /><Face mood={mood} x={60} y={60} /></>}
      {kind === "tv" && <><path d="M44 34 30 10M76 34 90 10" fill="none" {...line} /><rect x="8" y="34" width="104" height="74" rx="8" fill="#8e949d" {...line} /><rect x="17" y="43" width="86" height="56" rx="4" fill={color} {...line} /><path d="M40 122h40M60 108v14" fill="none" {...line} /><Face mood={mood} x={60} y={67} /></>}
      {kind === "phone" && <><rect x="30" y="10" width="60" height="116" rx="12" fill="#8e949d" {...line} /><rect x="37" y="20" width="46" height="88" rx="4" fill={color} {...line} strokeWidth="3" /><path d="M53 117h14" fill="none" {...line} /><Face mood={mood} x={60} y={58} /></>}
      {kind === "bidet" && <><rect x="30" y="8" width="60" height="66" rx="22" fill={color} {...line} /><path d="M18 74h84q0 34-24 42v10H42v-10q-24-8-24-42z" fill="#fff" {...line} /><rect x="14" y="68" width="92" height="14" rx="7" fill="#8e949d" {...line} /><path d="M96 75h2" fill="none" {...line} /><Face mood={mood} x={60} y={38} /></>}
      {kind === "massage" && <><path d="M30 126V44q0-30 30-30t30 30v82z" fill={color} {...line} /><path d="M20 84h18v42H20zM82 84h18v42H82z" fill="#8e949d" {...line} /><circle cx="50" cy="104" r="6" fill="#fff" {...line} strokeWidth="3" /><circle cx="70" cy="104" r="6" fill="#fff" {...line} strokeWidth="3" /><Face mood={mood} x={60} y={54} /></>}
      {kind === "laptop" && <><rect x="20" y="32" width="80" height="66" rx="8" fill={color} {...line} /><path d="M20 98h80l12 24H8z" fill="#8e949d" {...line} /><path d="M32 108h56M48 115h24" fill="none" {...line} strokeWidth="3" /><Face mood={mood} x={60} y={62} /></>}
      {kind === "audio" && <><path d="M22 78V62a38 40 0 0 1 76 0v16" fill="none" {...line} strokeWidth="8" /><circle cx="60" cy="86" r="36" fill={color} {...line} /><rect x="12" y="66" width="18" height="40" rx="9" fill="#8e949d" {...line} /><rect x="90" y="66" width="18" height="40" rx="9" fill="#8e949d" {...line} /><Face mood={mood} x={60} y={82} /></>}
    </svg>
  );
}
