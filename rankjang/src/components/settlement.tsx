"use client";
// 주간 결산 카드 (연습·챌린저 공용).
// 보유 종목의 전주 순위 → 이번 측정 주 순위로 예측 적중을 판정하고,
// 종목별 손익, 1위 유지 배당, 리그 순위를 한 화면에 모은다.
// 새 측정 주가 아직 없으면 현재 시즌 기준 미리보기이며, 시즌이 바뀌면
// 같은 카드가 최종 결산이 된다. 공유는 기존 포트폴리오 공유 카드와 같은
// 캔버스 PNG 패턴(공유 시트 우선, 안 되면 다운로드)에 텍스트 복사를 더했다.
import { useMemo, useRef, useState } from "react";
import { stockById, fmt, pct, Stock } from "@/lib/market";
import { buildSettlement, settlementShareText } from "@/lib/settlement.mjs";

export type SettlementHolding = { qty: number; avg: number };

const SITE_URL = "https://rankjang.vercel.app";
const verdictClass = (kind: string) =>
  kind === "hit" || kind === "dividend" ? "badge badge-up"
    : kind === "miss" ? "badge badge-down" : "badge badge-flat";

export function SettlementCard({ leagueLabel, nickname, week, holdings, priceOf,
  totalValue, profitPct, leagueRank, leagueSize, dividendClaimed }: {
  leagueLabel: string;
  nickname: string;
  week: string;
  holdings: Record<string, SettlementHolding>;
  priceOf: (s: Stock) => number;
  totalValue: number;
  profitPct: number;
  leagueRank: number | null;
  leagueSize: number;
  dividendClaimed: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [message, setMessage] = useState("");
  const settlement = useMemo(() => buildSettlement(
    Object.entries(holdings)
      .map(([id, h]) => ({ stock: stockById.get(id)!, qty: h.qty, avg: h.avg,
        price: stockById.get(id) ? priceOf(stockById.get(id)!) : 0 }))
      .filter((r) => r.stock),
    // 가격 함수는 렌더마다 새로 오므로 보유·총자산 변화로 재계산을 판단한다
    // eslint-disable-next-line react-hooks/exhaustive-deps
    ), [holdings, totalValue]);

  const shareText = () => settlementShareText({
    leagueLabel, nickname, week, leagueRank, leagueSize,
    totalValue, profitPct, settlement, dividendClaimed, url: SITE_URL,
  });

  const copyText = async () => {
    const text = shareText();
    try {
      await navigator.clipboard.writeText(text);
      setMessage("결산 텍스트를 복사했어요. 원하는 곳에 붙여넣어 공유하세요.");
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      setMessage(ok ? "결산 텍스트를 복사했어요. 원하는 곳에 붙여넣어 공유하세요."
        : "복사에 실패했어요. 브라우저 권한을 확인해 주세요.");
    }
  };

  const shareImage = () => {
    const c = canvasRef.current; if (!c) return;
    const shown = settlement.rows.slice(0, 8);
    const height = 300 + shown.length * 42 + (settlement.rows.length > shown.length ? 36 : 0) + 70;
    c.width = 800; c.height = Math.max(520, height);
    const x = c.getContext("2d")!;
    const fit = (text: string, maxWidth: number) => {
      if (x.measureText(text).width <= maxWidth) return text;
      let t = text;
      while (t.length > 1 && x.measureText(`${t}…`).width > maxWidth) t = t.slice(0, -1);
      return `${t}…`;
    };
    x.fillStyle = "#17181c"; x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = "#f3efe2"; x.font = "900 40px sans-serif";
    x.fillText("랭크장 주간 결산 카드", 48, 72);
    x.font = "700 24px sans-serif"; x.fillStyle = "#ffd43b";
    x.fillText(fit(`${leagueLabel} · ${nickname} · 측정 주 ${week} (미리보기)`, 704), 48, 112);
    x.fillStyle = "#f3efe2"; x.font = "700 28px sans-serif";
    x.fillText(leagueRank
      ? `최종 순위(미리보기) ${leagueRank}위 / ${leagueSize}명 · 총 자산 ${fmt(totalValue)}점`
      : `총 자산 ${fmt(totalValue)}점`, 48, 158);
    x.fillStyle = profitPct >= 0 ? "#ff8787" : "#74c0fc";
    x.font = "900 48px sans-serif";
    x.fillText(`수익률 ${pct(profitPct)}`, 48, 216);
    x.fillStyle = "#f3efe2"; x.font = "24px sans-serif";
    x.fillText(settlement.hitRate == null
      ? `예측 적중 판정 대상 없음 · 보유 ${settlement.rows.length}종목`
      : `예측 적중 ${settlement.hits}/${settlement.hits + settlement.misses} (${settlement.hitRate.toFixed(0)}%)`
        + (settlement.dividendCount ? ` · 1위 유지 배당 ${fmt(settlement.dividendAmount)}점` : ""), 48, 258);
    let y = 308;
    x.font = "23px sans-serif";
    for (const r of shown) {
      const prev = r.stock.previousRank == null ? "신규" : `${r.stock.previousRank}위`;
      x.fillStyle = "#f3efe2";
      x.fillText(fit(`${r.stock.name} ${prev}→${r.stock.rank}위 ${r.verdict.label}`, 470), 48, y);
      x.fillStyle = r.profit >= 0 ? "#ff8787" : "#74c0fc";
      x.textAlign = "right";
      x.fillText(`${fmt(r.profit)}점 (${pct(r.profitPct)})`, 752, y);
      x.textAlign = "left";
      y += 42;
    }
    if (settlement.rows.length > shown.length) {
      x.fillStyle = "#adb5bd"; x.font = "22px sans-serif";
      x.fillText(`외 ${settlement.rows.length - shown.length}종목`, 48, y); y += 36;
    }
    if (!shown.length) {
      x.fillStyle = "#adb5bd"; x.font = "23px sans-serif";
      x.fillText("아직 보유 종목이 없어요.", 48, y); y += 42;
    }
    x.font = "20px sans-serif"; x.fillStyle = "#adb5bd";
    x.fillText("AI 추천 순위를 사고파는 모의투자 게임 · 출처: GenRank.com", 48, c.height - 36);
    c.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], `rankjang-settlement-${week}.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        try { await navigator.share({ files: [file], title: "랭크장 주간 결산 카드" }); return; } catch {}
      }
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
      URL.revokeObjectURL(a.href);
      setMessage("결산 카드 이미지를 다운로드했어요.");
    });
  };

  return (
    <section className="panel settlement-card" aria-label={`${leagueLabel} 주간 결산 카드`} style={{ marginTop: 16 }}>
      <h2>주간 결산 카드 <span className="badge badge-flat">시즌 진행 중 · 미리보기</span></h2>
      <p className="sub">
        측정 주 {week} 기준이에요. 보유 종목의 전주 순위 → 이번 순위로 예측 적중을 판정해요.
        새 측정 주로 시즌이 바뀌면 이 카드가 최종 결산으로 확정돼요.
      </p>
      <div className="season-kpis">
        <div><span>최종 순위 (미리보기)</span>
          <b>{leagueRank ? `${leagueRank}위 / ${leagueSize}명` : "참가 전"}</b></div>
        <div><span>수익률</span>
          <b className={profitPct >= 0 ? "up" : "down"}>{pct(profitPct)}</b></div>
        <div><span>총 자산</span><b>{fmt(totalValue)}점</b></div>
        <div><span>예측 적중</span>
          <b>{settlement.hitRate == null ? "판정 대상 없음"
            : `${settlement.hits}/${settlement.hits + settlement.misses} (${settlement.hitRate.toFixed(0)}%)`}</b></div>
        <div><span>1위 유지 배당</span>
          <b>{settlement.dividendCount
            ? `${fmt(settlement.dividendAmount)}점 · ${dividendClaimed ? "수령 완료" : "수령 가능"}`
            : "대상 없음"}</b></div>
      </div>
      {settlement.rows.length ? (
        <div className="table-wrap">
          <table className="stocks settlement-table">
            <thead><tr>
              <th style={{ textAlign: "left" }}>종목</th><th>순위 변화</th><th>판정</th>
              <th className="settle-qty">보유</th><th>손익</th>
            </tr></thead>
            <tbody>{settlement.rows.map((r) => (
              <tr key={r.stock.id}>
                <td style={{ textAlign: "left" }}><span className="name">{r.stock.name}</span>
                  <div className="sub">{r.stock.categoryName}</div></td>
                <td>{r.stock.previousRank == null ? "신규" : `${r.stock.previousRank}위`} → {r.stock.rank}위</td>
                <td><span className={verdictClass(r.verdict.kind)}>{r.verdict.label}</span></td>
                <td className="settle-qty">{r.qty}주</td>
                <td className={r.profit >= 0 ? "up" : "down"}>{fmt(r.profit)}점 ({pct(r.profitPct)})</td>
              </tr>))}</tbody>
          </table>
        </div>
      ) : (
        <p className="sub">아직 보유 종목이 없어요. 다음 주 순위가 오를 브랜드를 사 두면
          순위 변화와 손익이 이 카드에 결산돼요.{" "}
          <a href="/" style={{ textDecoration: "underline" }}>시장에서 종목 고르기</a></p>
      )}
      <p className="sub">
        적중은 순위 상승과 1위 유지(배당), 빗나감은 순위 하락으로 세요.
        순위 유지 {settlement.flats}종목과 신규 진입 {settlement.news}종목은 적중률에서 제외해요.
        보유 종목 손익 합계 {fmt(settlement.holdingsProfit)}점이에요.
      </p>
      <p style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
        <button className="btn ghost small" onClick={shareImage}>결산 카드 이미지 공유·다운로드</button>
        <button className="btn ghost small" onClick={copyText}>결산 텍스트 복사</button>
      </p>
      {message && <p className="sub" role="status">{message}</p>}
      <canvas ref={canvasRef} width={800} height={520} style={{ display: "none" }} />
    </section>
  );
}
