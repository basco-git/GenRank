"use client";
// 매수·매도 수량 조절: 숫자 입력이 힘든 모바일을 위해 -10/-5/-1/+1/+5/+10 버튼을 함께 둔다.
// 연습 시장 종목 상세와 챌린저 시장 거래 칸이 같은 컴포넌트를 쓴다.
const STEPS = [-10, -5, -1, 1, 5, 10];

export function QtyStepper({ qty, onChange, label, max }: {
  qty: number;
  onChange: (qty: number) => void;
  label: string;
  max?: number;
}) {
  const clamp = (n: number) => Math.min(max ?? Number.MAX_SAFE_INTEGER, Math.max(1, Math.floor(n) || 1));
  const stepBtn = (d: number) => (
    <button key={d} type="button" className="qty-step" aria-label={`${label} ${d > 0 ? "+" : ""}${d}주`}
      onClick={() => onChange(clamp(qty + d))}>
      {d > 0 ? `+${d}` : d}
    </button>
  );
  return (
    <span className="qty-stepper">
      {STEPS.slice(0, 3).map(stepBtn)}
      <input type="number" min={1} max={max} value={qty} aria-label={label} inputMode="numeric"
        onChange={(e) => onChange(clamp(Number(e.target.value)))} />
      {STEPS.slice(3).map(stepBtn)}
    </span>
  );
}
