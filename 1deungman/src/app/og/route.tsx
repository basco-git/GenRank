import { ImageResponse } from "next/og";
import { ASK, josa, WHO, whoOf } from "@/lib/family.mjs";
import { findGroup, findProduct, situationRanks, toppled, upsets } from "@/lib/data";
import { activeKeys, decodeWeights, rerank } from "@/lib/engine.mjs";

export function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const g = findGroup(q.get("g") || "");
  let kicker = "가전 순위, 내 조건으로 다시 매기기";
  let big = "1등만 추천하는 더러운 세상";
  let small = `상황 ${upsets.length}개 중 ${toppled.length}개에서 종합 1등이 밀려났어요`;
  const p = g && findProduct(g, q.get("p") || "");
  const ask = findGroup(q.get("ask") || "");
  const dark = Boolean(ask) || q.has("again") || q.has("vs"); // 부모님께 가는 링크는 첫 화면과 같은 검은 자막 화면
  if (q.has("again")) { kicker = "제2화"; big = "써 보니까 어떠세요?"; small = "(한 번만 눌러 주세요)"; }
  const who = whoOf(q.get("who")) as keyof typeof WHO;
  if (q.has("vs")) { kicker = "형제 대결"; big = `너는 ${josa(WHO[who], "을", "를")} 얼마나 알아?`; small = "괜찮다~ (맞혀 보세요)"; }
  if (q.get("how")) { kicker = "계산 방법"; big = "AI 답변에서 몇 번, 몇 번째로 나왔는지 셉니다"; small = "제품 품질이나 판매량 순위가 아니에요"; }
  if (ask && Object.hasOwn(ASK, ask.slug)) {
    kicker = `${WHO[whoOf(q.get("who")) as keyof typeof WHO]}, ${ask.name} 고르기 전에 하나만요`;
    big = ASK[ask.slug as keyof typeof ASK].question; small = "(“괜찮다” 말고, 맞는 말만 눌러 주세요)";
  } else if (g && p) {
    const best = situationRanks(g, p)[0];
    kicker = `${g.name} 종합 ${p.base}등`; big = p.name; small = `‘${best.situation.label}’을 물으면 ${best.rank}등`;
  } else if (g) {
    const w = decodeWeights(g.situations.map((s) => s.key), q.get("w"));
    const on = activeKeys(w);
    if (on.length) {
      const list = rerank(g.products, w);
      const win = findProduct(g, list[0].id)!;
      const fav = g.products[0];
      const fr = list.find((x) => x.id === fav.id)?.rank;
      kicker = `${on.map((k) => g.situations.find((s) => s.key === k)!.label).join(" + ")} 기준 ${g.name} 1등`;
      big = win.name;
      small = win.id === fav.id ? "종합 1등이 여기서도 1등" : `종합 ${win.base}등이 1등, 종합 1등은 ${fr ? `${fr}등` : "순위 밖"}`;
    } else kicker = `${g.name} 순위, 내 조건으로 다시 매기기`;
  }
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: dark ? "56px 48px 56px 600px" : 72, position: "relative", background: dark ? "#0c0a09" : "#ffd81f", color: dark ? "#fff" : "#111" }}>
      {dark && <img src={`${new URL(req.url).origin}/scene/og-${who}.png`} width={552} height={630} style={{ position: "absolute", left: 0, top: 0 }} alt="" />}
      <div style={{ fontSize: dark ? 34 : 40, fontWeight: 700, wordBreak: "keep-all" }}>{kicker}</div>
      <div style={{ fontSize: dark ? 76 : big.length > 22 ? 76 : 104, fontWeight: 900, lineHeight: 1.12, letterSpacing: -3, wordBreak: "keep-all" }}>{big}</div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ fontSize: dark ? 36 : 44, wordBreak: "keep-all", fontWeight: 700, color: dark ? "#ffd81f" : "#c81e1e" }}>{small}</div>
        <div style={{ fontSize: dark ? 22 : 26, marginTop: 18 }}>1등만 추천하는 더러운 세상 · 출처: GenRank.com</div>
      </div>
    </div>,
    { width: 1200, height: 630, headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" } },
  );
}
