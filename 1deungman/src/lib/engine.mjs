// 순위를 다시 매기는 계산. 화면·서버·데이터 생성이 같은 식을 쓴다.
//
// 상황별 언급 점수 = Σ(AI 비중 × 언급률 × 순서 점수), 순서 점수 = 1 / log2(1 + 답변 속 평균 순서)
// 내 점수 = Σ(중요도 × 상황별 점수 ÷ 그 상황의 최고 점수) ÷ Σ중요도 × 100
export const MAX_WEIGHT = 3;

// 질문 안에 값 얘기가 이미 들어 있으면, 그 답은 "비싼 건 싫어"에도 답한 것이다.
// "가성비 좋은 핸디 청소기 추천해 줘" → "가성비 좋은 청소기는?"
export const ANSWERS_ALSO = { "home-vacuums-transactional-cordless-stick": "budget-friendly-vacuum-cleaners-ko" };
export const coveredBy = (product, key, keys) => keys.find((k) => ANSWERS_ALSO[k] === key && product.s[k] > 0) ?? null;
export const fit = (product, key, keys) => Math.max(product.s[key] || 0, ...keys.filter((k) => ANSWERS_ALSO[k] === key).map((k) => product.s[k] || 0));
// 한 번 스친 이름은 맞는 제품으로 치지 않는다: 그 질문 최고 점수의 10% 이상, 답변 2번 이상
const MIN_FIT = 0.1, MIN_SEEN = 2;
const fitsWell = (product, key, keys) => fit(product, key, keys) >= MIN_FIT && (product.seen?.[coveredBy(product, key, keys) ?? key]?.mentions ?? MIN_SEEN) >= MIN_SEEN;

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
  // 같은 무게로 고른 말이 여럿이면, 그 말에 모두 맞는 제품을 먼저 놓는다. 무게를 다르게 주면 점수만 본다.
  const together = keys.length > 1 && keys.every((k) => weights[k] === weights[keys[0]]);
  return products
    .map((p) => ({
      id: p.id, base: p.base,
      score: (keys.reduce((a, k) => a + weights[k] * fit(p, k, keys), 0) / total) * 100,
      covers: keys.filter((k) => fit(p, k, keys) > 0).length,
      all: together && keys.every((k) => fitsWell(p, k, keys)),
    }))
    .filter((p) => p.score > 0)
    .sort((a, b) => b.all - a.all || b.score - a.score || a.base - b.base)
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
