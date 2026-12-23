import { ImageResponse } from "next/og";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default function Og() {
  return new ImageResponse(
    (<div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: "#17181c", color: "#f3efe2" }}>
      <div style={{ fontSize: 84, fontWeight: 900 }}>랭크장</div>
      <div style={{ fontSize: 36, marginTop: 16 }}>Ranking Stock — AI 추천 순위를 사고파는 모의투자 게임</div>
      <div style={{ fontSize: 26, marginTop: 32, color: "#adb5bd" }}>출처: GenRank.com</div>
    </div>),
    size,
  );
}
