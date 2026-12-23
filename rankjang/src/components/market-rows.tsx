"use client";
// 연습 시장과 챌린저 시장이 함께 쓰는 시장 행·거래 칸·리그 표.
// 두 리그의 화면 방식과 형식을 동일하게 유지하기 위해 한곳에서만 정의한다.
// 종목 행: 순위 · 종목 이름 · 미니 차트 · 현재가 · 수요 · 거래 칸
// 거래 칸: 수량 버튼(-10/-5/-1/+1/+5/+10) · 포인트 정보 박스 · 경고 · 매수/매도 버튼
import Link from "next/link";
import { ReactNode } from "react";
import { fmt, pct, Stock } from "@/lib/market";
import { QtyStepper } from "./qty-stepper";

export function StockRowsHead({ priceLabel, tradeLabel = "거래" }: { priceLabel: string; tradeLabel?: string }) {
  return (
    <div className="ch-row ch-head" role="row">
      <span>순위</span><span className="ch-name">종목</span><span>흐름</span>
      <span className="ch-price">{priceLabel}</span><span className="ch-demand">수요</span><span className="ch-trade-cell">{tradeLabel}</span>
    </div>
  );
}

// 읽기 전용 가격 행: 게스트 챌린저 미리보기용. 거래 칸 대신 안내 문구를 보여준다.
export function StockPriceRow({ s, price, demand, spark, note }: {
  s: Stock; price: number; demand: number; spark: ReactNode; note: string;
}) {
  return (
    <div className="ch-row" role="row">
      <span className="rank ch-rank">{s.rank}</span>
      <span className="ch-name">
        <Link href={`/stock/${s.categoryKey}/${encodeURIComponent(s.slug)}`}><b>{s.name}</b></Link>
        <span className="sub">기준가 {fmt(s.basePrice)}점</span>
      </span>
      <span className="ch-spark-cell">{spark}</span>
      <span className="ch-price">{fmt(price)}점</span>
      <span className="ch-demand"><span className={`badge ${demand > 0 ? "badge-up" : demand < 0 ? "badge-down" : "badge-flat"}`}>{pct(demand)}</span></span>
      <span className="ch-trade-cell"><span className="sub">{note}</span></span>
    </div>
  );
}

export function StockTradeRow({ s, price, demand, cash, held, qty, onQty, onBuy, onSell, busy = false, spark, nameExtra }: {
  s: Stock;
  price: number;
  demand: number;
  cash: number;
  held: number;
  qty: number;
  onQty: (qty: number) => void;
  onBuy: () => void;
  onSell: () => void;
  busy?: boolean;
  spark: ReactNode;
  nameExtra?: ReactNode;
}) {
  const amount = price * qty;
  const afterBuy = cash - amount;
  const afterSell = cash + amount;
  const cantBuy = amount > cash;
  const maxBuy = Math.floor(cash / price);
  return (
    <div className="ch-row" role="row">
      <span className="rank ch-rank">{s.rank}</span>
      <span className="ch-name">
        <Link href={`/stock/${s.categoryKey}/${encodeURIComponent(s.slug)}`}><b>{s.name}</b></Link>
        {nameExtra}
        <span className="sub">{held ? `보유 ${held}주` : `기준가 ${fmt(s.basePrice)}점`}</span>
      </span>
      <span className="ch-spark-cell">{spark}</span>
      <span className="ch-price">{fmt(price)}점</span>
      <span className="ch-demand"><span className={`badge ${demand > 0 ? "badge-up" : demand < 0 ? "badge-down" : "badge-flat"}`}>{pct(demand)}</span></span>
      <span className="ch-trade-cell">
        <span className="challenger-trade">
          <QtyStepper qty={qty} max={100000} label={`${s.name} 수량`} onChange={onQty} />
          <span className="ch-points" aria-label={`${s.name} 주문 포인트 정보`}>
            <span>현재 보유 포인트<b>{fmt(cash)}점</b></span>
            <span>구매가격 · 주문 금액 ({qty}주 × {fmt(price)}점)<b>{fmt(amount)}점</b></span>
            <span>매수 후 잔여 포인트<b className={cantBuy ? "down" : undefined}>{fmt(afterBuy)}점</b></span>
            <span>매도 후 포인트 (보유 {held}주)<b>{fmt(afterSell)}점</b></span>
          </span>
          {cantBuy && <span className="warn ch-warn">포인트가 {fmt(amount - cash)}점 부족해요. 최대 {fmt(maxBuy)}주까지 매수할 수 있어요.</span>}
          {held > 0 && qty > held && <span className="warn ch-warn">보유 수량({held}주)보다 많이 팔 수 없어요.</span>}
          <span className="challenger-trade-btns">
            <button className="btn small" disabled={busy || cantBuy} onClick={onBuy}>매수</button>
            <button className="btn ghost small" disabled={busy || held < qty} onClick={onSell}>매도</button>
          </span>
        </span>
      </span>
    </div>
  );
}

export type LeagueRow = {
  name: string; me: boolean; sub: string; style: string;
  gradeName: string; gradeColor: string; gradeBg: string; gradeFrame: string;
  score: number; profitPct: number; totalValue: number;
};

// 리그 순위표: 연습 탭과 챌린저 탭이 같은 열 구성과 형식을 쓴다.
export function LeagueTable({ rows }: { rows: LeagueRow[] }) {
  return (
    <div className="table-wrap league-wrap" style={{ marginTop: 16 }}>
      <table className="stocks league-table">
        <colgroup><col className="col-rank" /><col /><col className="col-style" /><col className="col-grade" /><col className="col-profit" /><col className="col-value" /></colgroup>
        <thead><tr><th>순위</th><th style={{ textAlign: "left" }}>참여자</th><th>성향</th><th>등급</th><th>수익률</th><th>평가 자산</th></tr></thead>
        <tbody>{rows.map((e, i) => (
          <tr key={`${e.name}-${i}`} className={e.me ? "league-me" : undefined}
            style={e.me ? { background: e.gradeBg, fontWeight: 800, boxShadow: `inset 5px 0 0 ${e.gradeFrame}` } : undefined}>
            <td className="rank">{i + 1}</td>
            <td className="league-name">{e.name}{e.me ? " (나)" : ""}
              <div className="sub">{e.sub}</div></td>
            <td className="league-style">{e.style || "-"}</td>
            <td><span className="grade-badge compact" style={{ color: e.gradeColor, background: e.gradeBg, borderColor: e.gradeColor }}>
              {e.gradeName} {e.score}점</span></td>
            <td className={e.profitPct >= 0 ? "up" : "down"}>{pct(e.profitPct)}</td>
            <td className="league-value">{fmt(e.totalValue)}점</td>
          </tr>))}</tbody>
      </table>
    </div>
  );
}
