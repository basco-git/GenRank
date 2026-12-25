// 속말 맞히기 점수(100점 만점). 많이 찍을수록 유리하지 않게, 헛짚은 말도 센다.
//   점수 = 맞힌 말 ÷ (부모님이 고르신 말 + 헛짚은 말) × 100
//   고르신 말 2개: 2개 찍어 2개 맞히면 100점, 3개 찍어 2개 맞히면 67점, 5개 찍어 2개 맞히면 40점
export function duelScore(guess, said) {
  const picks = new Set(guess), hits = said.filter((k) => picks.has(k)).length;
  return { hits, picks: picks.size, score: said.length ? Math.round((hits / (said.length + picks.size - hits)) * 100) : 0 };
}
export const winner = (mine, theirs) => (mine === theirs ? "비겼어요" : mine > theirs ? "이겼어요!" : "졌어요");
