import { ImageResponse } from "next/og";
import { categories, findStock, weekStart, fmt } from "./market";

// 카테고리·종목별 OG/Twitter 이미지(1200x630). 실제 순위 데이터를 그대로 그린다.
export const ogSize = { width: 1200, height: 630 };
export const ogContentType = "image/png";

function card(kicker: string, title: string, lines: string[]) {
  const titleSize = title.length > 18 ? 64 : title.length > 11 ? 80 : 96;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: "#17181c", color: "#f3efe2" }}>
        <div style={{ fontSize: 30, fontWeight: 700, color: "#e8c15a" }}>{kicker}</div>
        <div style={{ fontSize: titleSize, fontWeight: 900, marginTop: 18, lineHeight: 1.15 }}>{title}</div>
        {lines.map((l, i) => (
          <div key={i} style={{ fontSize: i === 0 ? 40 : 32, marginTop: i === 0 ? 28 : 12, color: i === 0 ? "#f3efe2" : "#adb5bd" }}>{l}</div>
        ))}
        <div style={{ fontSize: 26, marginTop: 40, color: "#adb5bd" }}>{`측정 주 ${weekStart} · 출처: GenRank.com · 랭크장`}</div>
      </div>
    ),
    ogSize,
  );
}

export function categoryOgImage(key: string) {
  const c = categories.find((x) => x.key === key);
  if (!c) return card("랭크장 RANKING STOCK", "카테고리", ["AI 추천 순위를 사고파는 모의투자 게임"]);
  const [a, b, d] = c.stocks;
  return card(
    `${c.name} AI 추천 순위`,
    `1위 ${a.name}`,
    [
      `GenRank 점수 ${a.score}점 · 기준가 ${fmt(a.basePrice)}점`,
      b && d ? `2위 ${b.name} · 3위 ${d.name}` : "",
      "다음 주 오를 브랜드를 미리 사 두는 모의투자 게임",
    ].filter(Boolean),
  );
}

export function stockOgImage(cat: string, slug: string) {
  const found = findStock(cat, decodeURIComponent(slug));
  if (!found) return card("랭크장 RANKING STOCK", "종목", ["AI 추천 순위를 사고파는 모의투자 게임"]);
  const { category, stock } = found;
  return card(
    `${category.name} AI 추천 ${stock.rank}위`,
    stock.name,
    [
      `GenRank 점수 ${stock.score}점 · 기준가 ${fmt(stock.basePrice)}점`,
      `AI 합의 ${stock.consensusCount}/6 · 언급률 ${stock.mentionRate}%`,
      "랭크장에서 순위 추세를 보고 매매하세요",
    ],
  );
}
