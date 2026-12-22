"use client";

// 두 마리 흰 강아지 마스코트. 생성 이미지(배경 제거본)를 쓰고,
// 반응 애니메이션은 이미지 움직임으로 표현한다.
export function DogMascots({ celebrateKey = 0, happy = false, compact = false }: { celebrateKey?: number; happy?: boolean; compact?: boolean }) {
  return (
    <div key={celebrateKey} className={`dog-mascots${happy ? " happy" : ""}${celebrateKey ? " celebrating" : ""}${compact ? " compact" : ""}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/room/dogs.webp" alt="두 마리 흰 강아지 마스코트" draggable={false} />
    </div>
  );
}
