"use client";

// 두 마리 흰 강아지 마스코트. 외부 이미지·이모지 없이 SVG로만 그린다.
function Dog({ x, y, scale, flip = false, collar }: { x: number; y: number; scale: number; flip?: boolean; collar: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale})`} className="dog-body">
      <path d="M-42 8 Q-66 -12 -58 -34" fill="none" stroke="#fff" strokeWidth="13" strokeLinecap="round" />
      <path d="M-42 8 Q-66 -12 -58 -34" fill="none" stroke="#d8d2c4" strokeWidth="2" strokeLinecap="round" />
      <ellipse cx="0" cy="8" rx="46" ry="34" fill="#fff" stroke="#d8d2c4" strokeWidth="3" />
      <circle cx="-24" cy="-8" r="18" fill="#fff" />
      <circle cx="2" cy="-17" r="20" fill="#fff" />
      <circle cx="27" cy="-8" r="18" fill="#fff" />
      <rect x="-30" y="28" width="15" height="34" rx="7" fill="#fff" stroke="#d8d2c4" strokeWidth="3" />
      <rect x="17" y="28" width="15" height="34" rx="7" fill="#fff" stroke="#d8d2c4" strokeWidth="3" />
      <ellipse cx="-22" cy="64" rx="14" ry="7" fill="#fff" stroke="#d8d2c4" strokeWidth="2" />
      <ellipse cx="25" cy="64" rx="14" ry="7" fill="#fff" stroke="#d8d2c4" strokeWidth="2" />
      <g className="dog-head">
        <ellipse cx="43" cy="-38" rx="17" ry="27" fill="#f4efe4" stroke="#d8d2c4" strokeWidth="3" transform="rotate(18 43 -38)" />
        <ellipse cx="83" cy="-38" rx="17" ry="27" fill="#f4efe4" stroke="#d8d2c4" strokeWidth="3" transform="rotate(-18 83 -38)" />
        <circle cx="63" cy="-42" r="36" fill="#fff" stroke="#d8d2c4" strokeWidth="3" />
        <circle cx="39" cy="-58" r="15" fill="#fff" />
        <circle cx="63" cy="-68" r="17" fill="#fff" />
        <circle cx="87" cy="-58" r="15" fill="#fff" />
        <circle cx="50" cy="-45" r="4.5" fill="#17181c" />
        <circle cx="76" cy="-45" r="4.5" fill="#17181c" />
        <ellipse cx="63" cy="-29" rx="9" ry="7" fill="#17181c" />
        <path d="M63 -22 Q63 -14 54 -14 M63 -22 Q63 -14 72 -14" fill="none" stroke="#17181c" strokeWidth="3" strokeLinecap="round" />
        <circle cx="38" cy="-27" r="7" fill="#ffd6dd" opacity=".75" />
        <circle cx="88" cy="-27" r="7" fill="#ffd6dd" opacity=".75" />
      </g>
      <path d="M35 -8 Q63 5 91 -8 L88 5 Q63 17 38 5 Z" fill={collar} />
      <circle cx="63" cy="10" r="6" fill="#f2c94c" stroke="#b8860b" strokeWidth="2" />
      <g className="dog-paw">
        <path d="M31 18 Q55 8 66 -13" fill="none" stroke="#fff" strokeWidth="14" strokeLinecap="round" />
        <circle cx="67" cy="-15" r="10" fill="#fff" stroke="#d8d2c4" strokeWidth="2" />
      </g>
    </g>
  );
}

export function DogMascots({ celebrateKey = 0, happy = false, compact = false }: { celebrateKey?: number; happy?: boolean; compact?: boolean }) {
  return (
    <svg key={celebrateKey} className={`dog-mascots${happy ? " happy" : ""}${celebrateKey ? " celebrating" : ""}${compact ? " compact" : ""}`}
      viewBox="0 0 360 190" role="img" aria-label="두 마리 흰 강아지 마스코트">
      <ellipse cx="112" cy="170" rx="82" ry="12" fill="#000" opacity=".10" />
      <ellipse cx="262" cy="170" rx="70" ry="10" fill="#000" opacity=".10" />
      <g className="dog-one"><Dog x={72} y={92} scale={1.02} collar="#0d5c46" /></g>
      <g className="dog-two"><Dog x={292} y={105} scale={0.82} flip collar="#c92a2a" /></g>
      {celebrateKey > 0 && (
        <g className="celebration-marks" aria-hidden="true">
          <path d="M42 28 l5 12 12 2 -9 8 3 12 -11-7 -11 7 3-12 -9-8 12-2z" fill="#f2c94c" />
          <path d="M318 20 l4 10 11 2 -8 7 2 11 -9-6 -9 6 2-11 -8-7 11-2z" fill="#f2c94c" />
          <circle cx="180" cy="24" r="6" fill="#2f7d68" />
          <circle cx="205" cy="42" r="4" fill="#c92a2a" />
        </g>
      )}
    </svg>
  );
}
