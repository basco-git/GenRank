import { categories, weekStart } from "./market";

// 발견 사실: 캐시 데이터(src/data/market.json)에서 계산 가능한 사실만 만든다.
// 수치를 하드코딩하지 않으므로 데이터 갱신(build-data) 후 다시 빌드하면 자동 재계산된다.
export type Discovery = {
  id: string;
  label: string;
  headline: string;
  detail: string;
  evidence: string;
  categoryName: string;
  stockName: string;
  genrankUrl: string;
  tradeHref: string;
  weekStart: string;
  source: string;
};

const score1 = (n: number) =>
  n.toLocaleString("ko-KR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const tradeHref = (categoryKey: string, slug: string) =>
  `/stock/${categoryKey}/${encodeURIComponent(slug)}`;

type Cat = (typeof categories)[number];
type Stock = Cat["stocks"][number];
const byKey = (a: { cat: Cat; stock: Stock }, b: { cat: Cat; stock: Stock }) =>
  a.cat.key.localeCompare(b.cat.key) || a.stock.slug.localeCompare(b.stock.slug);

export function getDiscoveries(): Discovery[] {
  const all = categories.flatMap((cat) => cat.stocks.map((stock) => ({ cat, stock })));
  const out: Discovery[] = [];

  // 1) 가장 큰 순위 상승: 전주 순위(previousRank) - 이번 순위(rank) 최대
  const riser = all
    .filter(({ stock }) => stock.previousRank > stock.rank)
    .sort(
      (a, b) =>
        b.stock.previousRank - b.stock.rank - (a.stock.previousRank - a.stock.rank) || byKey(a, b),
    )[0];
  if (riser) {
    const { cat, stock } = riser;
    const jump = stock.previousRank - stock.rank;
    out.push({
      id: "biggest-rise",
      label: "가장 큰 순위 상승",
      headline: `${stock.name}, ${jump}계단 뛰어 ${stock.rank}위`,
      detail: `${cat.name} 카테고리에서 전주 ${stock.previousRank}위에서 이번 주 ${stock.rank}위로 올랐어요. 상장 ${all.length}종목 중 가장 큰 상승이에요.`,
      evidence: `전주 ${stock.previousRank}위 → 이번 주 ${stock.rank}위 (+${jump}계단) · GenRank 점수 ${score1(stock.score)}점`,
      categoryName: cat.name,
      stockName: stock.name,
      genrankUrl: cat.genrankUrl,
      tradeHref: tradeHref(cat.key, stock.slug),
      weekStart,
      source: "GenRank.com",
    });
  }

  // 2) 1·2위 최소 격차: 카테고리별 1위 점수 - 2위 점수 최소. 거래 종목은 역전 후보인 2위.
  const closest = categories
    .filter((cat) => cat.stocks.length >= 2)
    .map((cat) => ({ cat, first: cat.stocks[0], second: cat.stocks[1], gap: cat.stocks[0].score - cat.stocks[1].score }))
    .sort((a, b) => a.gap - b.gap || a.cat.key.localeCompare(b.cat.key))[0];
  if (closest) {
    const { cat, first, second, gap } = closest;
    const gapPct = first.score > 0 ? (gap / first.score) * 100 : 0;
    out.push({
      id: "closest-top2",
      label: "1·2위 최소 격차",
      headline: `${cat.name} 1·2위, 단 ${score1(gap)}점 차`,
      detail: `1위 ${first.name}와 2위 ${second.name}의 점수 차가 ${categories.length}개 카테고리 중 가장 작아요. 다음 주 역전이 가장 가까운 자리예요.`,
      evidence: `1위 ${first.name} ${score1(first.score)}점 · 2위 ${second.name} ${score1(second.score)}점 · 격차 ${score1(gap)}점 (1위 점수의 ${gapPct.toFixed(1)}%)`,
      categoryName: cat.name,
      stockName: second.name,
      genrankUrl: cat.genrankUrl,
      tradeHref: tradeHref(cat.key, second.slug),
      weekStart,
      source: "GenRank.com",
    });
  }

  // 3) 점수 급증: history 마지막 두 주의 점수 증가율 최대 (전주 점수 20점 미만인 종목은 작은 기준값 노이즈를 피해 제외)
  const surger = all
    .flatMap(({ cat, stock }) => {
      const h = stock.history ?? [];
      if (h.length < 2) return [];
      const prev = h[h.length - 2];
      const cur = h[h.length - 1];
      if (!(prev.score >= 20)) return [];
      return [{ cat, stock, prev, cur, pct: ((cur.score - prev.score) / prev.score) * 100 }];
    })
    .filter((x) => x.pct > 0)
    .sort((a, b) => b.pct - a.pct || byKey(a, b))[0];
  if (surger) {
    const { cat, stock, prev, cur, pct } = surger;
    out.push({
      id: "score-surge",
      label: "점수 급증",
      headline: `${stock.name}, 한 주 만에 점수 +${pct.toFixed(1)}%`,
      detail: `${cat.name} 카테고리에서 점수가 가장 크게 늘었어요. 순위는 전주 ${prev.rank}위에서 이번 주 ${cur.rank}위예요.`,
      evidence: `점수 ${score1(prev.score)}점 (${prev.week}) → ${score1(cur.score)}점 (${cur.week}), +${score1(cur.score - prev.score)}점 (+${pct.toFixed(1)}%) · 순위 ${prev.rank}위 → ${cur.rank}위`,
      categoryName: cat.name,
      stockName: stock.name,
      genrankUrl: cat.genrankUrl,
      tradeHref: tradeHref(cat.key, stock.slug),
      weekStart,
      source: "GenRank.com",
    });
  }

  // 4) 1위 유지 카테고리 수: 1위 종목의 previousRank가 1인 카테고리 수.
  //    거래 종목은 유지한 1위 중 2위와 격차가 가장 큰 대표 종목.
  const maintained = categories.filter((cat) => cat.stocks[0]?.previousRank === 1);
  const representative = maintained
    .filter((cat) => cat.stocks.length >= 2)
    .map((cat) => ({ cat, stock: cat.stocks[0], second: cat.stocks[1], gap: cat.stocks[0].score - cat.stocks[1].score }))
    .sort((a, b) => b.gap - a.gap || a.cat.key.localeCompare(b.cat.key))[0];
  if (representative) {
    const { cat, stock, second, gap } = representative;
    out.push({
      id: "leaders-maintained",
      label: "1위 유지",
      headline: `${categories.length}개 카테고리 중 ${maintained.length}곳, 1위 그대로`,
      detail: `전주 1위가 이번 주도 1위를 지킨 카테고리가 ${maintained.length}곳이에요. 1위 유지 종목을 보유하면 주 1회 배당 2% 대상이에요. 대표로 2위와 격차가 가장 큰 ${cat.name} 1위 ${stock.name}를 보여줘요.`,
      evidence: `1위 유지 ${maintained.length}/${categories.length}개 카테고리 · 대표 ${stock.name} ${score1(stock.score)}점, 2위 ${second.name} ${score1(second.score)}점과 ${score1(gap)}점 차`,
      categoryName: cat.name,
      stockName: stock.name,
      genrankUrl: cat.genrankUrl,
      tradeHref: tradeHref(cat.key, stock.slug),
      weekStart,
      source: "GenRank.com",
    });
  }

  return out;
}
