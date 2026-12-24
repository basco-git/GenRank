// GenRank.com API 호출. 앱 서버에서만 쓴다(키가 브라우저로 나가지 않는다).
//   GET /api/v2/categories/{key}/rankings?language=ko&limit=100   제품군 종합 순위
//   GET /api/v2/questions/results?language=ko&slugs=...           상황 질문별 AI 답변과 4주 집계
import { buildGroup } from "./build-group.mjs";

export const GENRANK_API = "https://www.genrank.com/api/v2";

// reason: no-key(키 없음) | slow(시간 초과) | limited(호출 한도) | empty(빈 결과) | failed(그 밖의 오류)
export class GenrankError extends Error {
  constructor(reason, message) {
    super(message);
    this.reason = reason;
  }
}

async function get(path, { apiKey, fetchImpl, timeoutMs }) {
  let res;
  try {
    res = await fetchImpl(GENRANK_API + path, {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store", // 원본은 커서 저장하지 않고, 계산이 끝난 결과만 route에서 저장한다.
    });
    if (res.ok) return await res.json();
  } catch (e) {
    throw new GenrankError(e?.name === "TimeoutError" ? "slow" : "failed", `${path}: ${e?.message}`);
  }
  throw new GenrankError(res.status === 429 ? "limited" : "failed", `${res.status} ${path}`);
}

export async function fetchGroup(key, rule, { apiKey, fetchImpl = fetch, timeoutMs = 20_000 }) {
  if (!apiKey) throw new GenrankError("no-key", "GENRANK_API_KEY가 없습니다");
  const opts = { apiKey, fetchImpl, timeoutMs };
  const slugs = Object.keys(rule.situations).map(encodeURIComponent).join(",");
  const [rankings, results] = await Promise.all([
    get(`/categories/${key}/rankings?language=ko&limit=100`, opts),
    get(`/questions/results?language=ko&slugs=${slugs}`, opts),
  ]);
  if (!rankings.rankings?.length || !results.results?.length) throw new GenrankError("empty", `${key}: 빈 응답`);
  let group;
  try {
    group = buildGroup(key, rule, { rankings, results });
  } catch (e) {
    throw new GenrankError("failed", `${key}: 응답을 정리하지 못했습니다 (${e?.message})`);
  }
  // 상황마다 추천 제품이 하나는 있어야 순위를 매길 수 있다.
  if (!group.situations.every((s) => group.products.some((p) => p.s[s.key] > 0))) throw new GenrankError("empty", `${key}: 추천 제품이 없는 상황이 있습니다`);
  return group;
}
