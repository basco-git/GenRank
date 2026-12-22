"use client";
import { createContext, useContext, useEffect, useMemo, useRef, useState, ReactNode } from "react";
import { allStocks, stockById, currentPrice, clampDemand, weekStart, Stock } from "@/lib/market";

export type Holding = { qty: number; avg: number };
export type Trade = { id: string; who: string; stockId: string; name: string; category: string; side: "buy" | "sell"; qty: number; price: number; at: number; mine?: boolean };
type State = {
  cash: number; holdings: Record<string, Holding>; watch: string[];
  demandAdj: Record<string, number>; dividendWeek: string | null; myTrades: Trade[];
};
const START = 1_000_000;
const initial: State = { cash: START, holdings: {}, watch: [], demandAdj: {}, dividendWeek: null, myTrades: [] };
const NAMES = ["개미왕김철수", "순위헌터", "저평가줍줍", "다음주1위", "차트보는고양이", "랭킹개미", "역전의명수", "존버는승리", "AI추천신봉자", "떡상기원", "손절장인", "물타기전문", "새벽개미", "순위분석가", "브랜드덕후"];

type Ctx = {
  state: State; feed: Trade[]; toast: string;
  price: (s: Stock) => number; demand: (s: Stock) => number;
  buy: (s: Stock, qty: number) => void; sell: (s: Stock, qty: number) => void;
  toggleWatch: (id: string) => void; claimDividend: () => void;
  totalValue: number; profitPct: number; dividendDue: number;
};
const GameCtx = createContext<Ctx | null>(null);
export const useGame = () => { const c = useContext(GameCtx); if (!c) throw new Error("game"); return c; };

function simTrade(seed: number): Trade {
  const s = allStocks[Math.floor(Math.random() * allStocks.length)];
  const side = Math.random() < 0.58 ? "buy" : "sell";
  return {
    id: `sim-${seed}-${Date.now()}`, who: NAMES[Math.floor(Math.random() * NAMES.length)],
    stockId: s.id, name: s.name, category: s.categoryName, side,
    qty: 1 + Math.floor(Math.random() * 40), price: currentPrice(s), at: Date.now(),
  };
}

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(initial);
  const [feed, setFeed] = useState<Trade[]>([]);
  const [toast, setToast] = useState("");
  const loaded = useRef(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("rankjang-v1");
      if (raw) setState({ ...initial, ...JSON.parse(raw) });
    } catch {}
    loaded.current = true;
    setFeed(Array.from({ length: 14 }, (_, i) => ({ ...simTrade(i), at: Date.now() - i * 47000 })));
    const t = setInterval(() => {
      const tr = simTrade(Math.random());
      setFeed((f) => [tr, ...f].slice(0, 60));
      setState((st) => ({
        ...st,
        demandAdj: { ...st.demandAdj, [tr.stockId]: clampDemand((st.demandAdj[tr.stockId] || 0) + (tr.side === "buy" ? 0.15 : -0.15)) },
      }));
    }, 5000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (loaded.current) try { localStorage.setItem("rankjang-v1", JSON.stringify(state)); } catch {}
  }, [state]);

  const say = (m: string) => { setToast(m); setTimeout(() => setToast(""), 2600); };
  const demand = (s: Stock) => clampDemand(s.demandPct + (state.demandAdj[s.id] || 0));
  const price = (s: Stock) => currentPrice(s, state.demandAdj[s.id] || 0);

  const buy = (s: Stock, qty: number) => {
    const p = price(s), cost = p * qty;
    if (qty <= 0) return;
    if (cost > state.cash) return say("포인트가 부족해요");
    const tr: Trade = { id: `me-${Date.now()}`, who: "나", stockId: s.id, name: s.name, category: s.categoryName, side: "buy", qty, price: p, at: Date.now(), mine: true };
    setState((st) => {
      const h = st.holdings[s.id] || { qty: 0, avg: 0 };
      return {
        ...st, cash: st.cash - cost,
        holdings: { ...st.holdings, [s.id]: { qty: h.qty + qty, avg: (h.avg * h.qty + cost) / (h.qty + qty) } },
        demandAdj: { ...st.demandAdj, [s.id]: clampDemand((st.demandAdj[s.id] || 0) + Math.min(2, qty * 0.05)) },
        myTrades: [tr, ...st.myTrades].slice(0, 100),
      };
    });
    setFeed((f) => [tr, ...f].slice(0, 60));
    say(`${s.name} ${qty}주 매수 완료`);
  };

  const sell = (s: Stock, qty: number) => {
    const h = state.holdings[s.id];
    if (!h || qty <= 0) return;
    if (qty > h.qty) return say("보유 수량보다 많이 팔 수 없어요");
    const p = price(s);
    const tr: Trade = { id: `me-${Date.now()}`, who: "나", stockId: s.id, name: s.name, category: s.categoryName, side: "sell", qty, price: p, at: Date.now(), mine: true };
    setState((st) => {
      const holdings = { ...st.holdings };
      if (h.qty - qty <= 0) delete holdings[s.id]; else holdings[s.id] = { ...h, qty: h.qty - qty };
      return {
        ...st, cash: st.cash + p * qty, holdings,
        demandAdj: { ...st.demandAdj, [s.id]: clampDemand((st.demandAdj[s.id] || 0) - Math.min(2, qty * 0.05)) },
        myTrades: [tr, ...st.myTrades].slice(0, 100),
      };
    });
    setFeed((f) => [tr, ...f].slice(0, 60));
    say(`${s.name} ${qty}주 매도 완료`);
  };

  const toggleWatch = (id: string) =>
    setState((st) => ({ ...st, watch: st.watch.includes(id) ? st.watch.filter((x) => x !== id) : [...st.watch, id] }));

  const dividendDue = useMemo(() => {
    if (state.dividendWeek === weekStart) return 0;
    return Object.entries(state.holdings).reduce((sum, [id, h]) => {
      const s = stockById.get(id);
      return s && s.rank === 1 && s.previousRank === 1 ? sum + Math.round(price(s) * h.qty * 0.02) : sum;
    }, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.holdings, state.dividendWeek, state.demandAdj]);

  const claimDividend = () => {
    if (dividendDue <= 0) return say("받을 배당이 없어요. 1위를 유지한 종목 보유자에게 지급돼요");
    setState((st) => ({ ...st, cash: st.cash + dividendDue, dividendWeek: weekStart }));
    say(`배당 ${dividendDue.toLocaleString("ko-KR")}점 지급 완료`);
  };

  const holdingsValue = Object.entries(state.holdings).reduce((sum, [id, h]) => {
    const s = stockById.get(id); return s ? sum + price(s) * h.qty : sum;
  }, 0);
  const totalValue = state.cash + holdingsValue;
  const profitPct = ((totalValue - START) / START) * 100;

  return (
    <GameCtx.Provider value={{ state, feed, toast, price, demand, buy, sell, toggleWatch, claimDividend, totalValue, profitPct, dividendDue }}>
      {children}
      {toast && <div className="toast">{toast}</div>}
    </GameCtx.Provider>
  );
}
