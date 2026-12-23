// 순위를 다시 매기는 계산. 화면·서버·데이터 생성이 같은 식을 쓴다.
//
// 상황별 언급 점수 = Σ(AI 비중 × 언급률 × 순서 점수), 순서 점수 = 1 / log2(1 + 답변 속 평균 순서)
// 내 점수 = Σ(중요도 × 상황별 점수 ÷ 그 상황의 최고 점수) ÷ Σ중요도 × 100
export const MAX_WEIGHT = 3;

export const orderScore = (rank) => (rank > 0 ? 1 / Math.log2(1 + rank) : 0);

export function situationScore(cells, modelWeights) {
  let sum = 0;
  for (const c of cells) {
    const w = modelWeights[c.model] || 0;
    if (!c.trials || !c.mentions) continue;
    sum += w * Math.min(1, c.mentions / c.trials) * orderScore(c.rank);
  }
  return sum;
}

export const activeKeys = (weights) => Object.keys(weights).filter((k) => weights[k] > 0);

// products: [{ id, base, s: { 상황: 0~1 } }], weights: { 상황: 0~3 }
export function rerank(products, weights) {
  const keys = activeKeys(weights);
  if (!keys.length) {
    return [...products].sort((a, b) => a.base - b.base).map((p, i) => ({ id: p.id, rank: i + 1, score: null, covers: 0 }));
  }
  const total = keys.reduce((a, k) => a + weights[k], 0);
  return products
    .map((p) => ({
      id: p.id, base: p.base,
      score: (keys.reduce((a, k) => a + weights[k] * (p.s[k] || 0), 0) / total) * 100,
      covers: keys.filter((k) => p.s[k] > 0).length,
    }))
    .filter((p) => p.score > 0)
    .sort((a, b) => b.score - a.score || a.base - b.base)
    .map((p, i) => ({ id: p.id, rank: i + 1, score: p.score, covers: p.covers }));
}

// 1등이 바뀌는 가장 작은 변화: 조건 하나의 중요도를 바꿔 보며 찾는다.
export function tippingPoint(products, weights) {
  const now = rerank(products, weights)[0];
  if (!now || !activeKeys(weights).length) return null;
  const candidates = [];
  for (const key of Object.keys(weights)) {
    for (let w = 0; w <= MAX_WEIGHT; w++) {
      if (w === weights[key]) continue;
      const next = { ...weights, [key]: w };
      if (!activeKeys(next).length) continue;
      const top = rerank(products, next)[0];
      if (top && top.id !== now.id) candidates.push({ key, from: weights[key], to: w, id: top.id, cost: Math.abs(w - weights[key]) + (weights[key] === 0 ? 0.5 : 0) });
    }
  }
  return candidates.sort((a, b) => a.cost - b.cost)[0] || null;
}

// 공유 주소용: 상황 순서대로 중요도 한 자리씩. 예) "3010200"
export const encodeWeights = (keys, weights) => keys.map((k) => weights[k] || 0).join("");
export function decodeWeights(keys, code) {
  const ok = typeof code === "string" && code.length === keys.length && /^[0-3]+$/.test(code);
  return Object.fromEntries(keys.map((k, i) => [k, ok ? Number(code[i]) : 0]));
}
