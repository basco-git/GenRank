"use client";
import { createContext, useContext, useEffect, useMemo, useRef, useState, ReactNode } from "react";
import { allStocks, stockById, currentPrice, clampDemand, weekStart, Stock } from "@/lib/market";
import { pickPlayer, Player, PLAYERS } from "@/lib/players";

export type Holding = { qty: number; avg: number };
export type Trade = { id: string; who: string; stockId: string; name: string; category: string; side: "buy" | "sell"; qty: number; price: number; at: number; mine?: boolean };
type State = {
  nickname: string;
  cash: number; holdings: Record<string, Holding>; watch: string[];
  demandAdj: Record<string, number>; dividendWeek: string | null; myTrades: Trade[];
  dividendClaims: number; dividendClaimWeeks: string[]; activeWeeks: string[]; joinedAt: number | null;
};
const START = 1_000_000;
export const DEFAULT_NICKNAME = "랭크장유저";
const initial: State = { nickname: DEFAULT_NICKNAME, cash: START, holdings: {}, watch: [], demandAdj: {}, dividendWeek: null, myTrades: [], dividendClaims: 0, dividendClaimWeeks: [], activeWeeks: [], joinedAt: null };
export const TICK_MS = 2800; // 눈이 편하도록 체결 틱 간격을 늦춤

type Ctx = {
  state: State; feed: Trade[]; toast: string; tick: number;
  price: (s: Stock) => number; demand: (s: Stock) => number;
  flash: Record<string, 1 | -1>; history: Record<string, number[]>;
  index: number; indexDelta: number;
  buy: (s: Stock, qty: number) => void; sell: (s: Stock, qty: number) => void;
  toggleWatch: (id: string) => void; claimDividend: () => void;
  setNickname: (name: string) => string | null;
  totalValue: number; profitPct: number; dividendDue: number;
};
const GameCtx = createContext<Ctx | null>(null);
export const useGame = () => { const c = useContext(GameCtx); if (!c) throw new Error("game"); return c; };

// 종목별 초기 가격 흐름: 기준가에서 현재 수요까지 완만히 이어지는 시드 곡선
function seedHistory(s: Stock): number[] {
  let seed = 0; for (const ch of s.id) seed = (seed * 31 + ch.charCodeAt(0)) % 9973;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const end = currentPrice(s), start = s.basePrice, pts: number[] = [];
  for (let i = 0; i < 24; i++) {
    const t = i / 23;
    pts.push(Math.max(10, Math.round(start + (end - start) * t + (rnd() - 0.5) * s.basePrice * 0.012)));
  }
  pts[23] = end;
  return pts;
}

// 거래 시각이 속한 주의 시작일(일요일) 키
export function weekKeyOf(at: number): string {
  const d = new Date(at); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - d.getDay());
  return d.toISOString().slice(0, 10);
}
const touchActivity = (st: State): State => {
  const wk = weekKeyOf(Date.now());
  return { ...st, activeWeeks: st.activeWeeks.includes(wk) ? st.activeWeeks : [...st.activeWeeks, wk], joinedAt: st.joinedAt || Date.now() };
};

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(initial);
  const [feed, setFeed] = useState<Trade[]>([]);
  const [toast, setToast] = useState("");
  const [tick, setTick] = useState(0);
  const [flash, setFlash] = useState<Record<string, 1 | -1>>({});
  const [history, setHistory] = useState<Record<string, number[]>>({});
  const loaded = useRef(false);
  const stateRef = useRef(state); stateRef.current = state;

  const priceOf = (s: Stock, adj = stateRef.current.demandAdj[s.id] || 0) => currentPrice(s, adj);

  // 참여자 성향에 맞는 종목 풀: 선호 카테고리와 성향별 신호로 종목을 고른다
  function stockForPlayer(p: Player): Stock {
    let pool = allStocks;
    if (Math.random() < 0.55) pool = pool.filter((s) => s.categoryKey === p.favCategoryKey);
    if (p.style === "공격형" && Math.random() < 0.6) pool = pool.filter((s) => s.rank >= 4 || s.volatility >= 1);
    if (p.style === "안정형" && Math.random() < 0.7) pool = pool.filter((s) => s.rank <= 3 && s.consensusCount >= 4);
    if (p.style === "추세추종" && Math.random() < 0.65) pool = pool.filter((s) => s.momentum > 0);
    if (p.style === "역발상" && Math.random() < 0.65) pool = pool.filter((s) => s.demandPct < 0 || s.momentum < 0);
    if (p.style === "배당형" && Math.random() < 0.7) pool = pool.filter((s) => s.rank <= 2);
    if (!pool.length) pool = allStocks;
    // 상위 종목에 체결이 몰리도록 가중 선택 (시장이 살아 보이게)
    if (Math.random() < 0.45) { const top = pool.filter((s) => s.rank <= 5); if (top.length) pool = top; }
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function simTrade(seed: number, player?: Player): Trade {
    // 50명 중 활동 빈도 가중으로 한 명만 활성화 (틱마다 일부만 움직여 가볍게 유지)
    const p = player || pickPlayer();
    const s = stockForPlayer(p);
    // 매수 성향: 추세추종·배당형은 매수 우위, 역발상은 하락 종목 매수, 공격형은 양방향 활발
    let buyBias = 0.56;
    if (p.style === "추세추종") buyBias = s.momentum > 0 ? 0.72 : 0.4;
    if (p.style === "역발상") buyBias = s.demandPct < 0 ? 0.7 : 0.42;
    if (p.style === "배당형") buyBias = s.rank === 1 ? 0.75 : 0.5;
    if (p.style === "안정형") buyBias = 0.6;
    const side = Math.random() < buyBias ? "buy" : "sell";
    const maxQty = p.style === "공격형" ? 60 : p.style === "안정형" ? 18 : 40;
    return {
      id: `sim-${seed}-${Date.now()}-${Math.random()}`, who: p.name,
      stockId: s.id, name: s.name, category: s.categoryName, side,
      qty: 1 + Math.floor(Math.random() * maxQty), price: priceOf(s), at: Date.now(),
    };
  }

  useEffect(() => {
    try {
      const raw = localStorage.getItem("rankjang-v1");
      if (raw) {
        const loadedState = { ...initial, ...JSON.parse(raw) } as State;
        const weeks = new Set(loadedState.activeWeeks);
        for (const tr of loadedState.myTrades) weeks.add(weekKeyOf(tr.at));
        loadedState.activeWeeks = [...weeks];
        if (!loadedState.joinedAt) loadedState.joinedAt = loadedState.myTrades.length ? Math.min(...loadedState.myTrades.map((t) => t.at)) : Date.now();
        setState(loadedState);
      } else {
        setState((st) => ({ ...st, joinedAt: Date.now() }));
      }
    } catch {}
    loaded.current = true;
    setFeed(Array.from({ length: 14 }, (_, i) => ({ ...simTrade(i), at: Date.now() - i * 47000 })));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const interval = reduced ? 8000 : TICK_MS;
    const t = setInterval(() => {
      if (document.hidden) return; // 탭이 숨겨지면 틱 중단
      // 50명 중 틱마다 2~3명만 활성화해 성능과 눈 편한 움직임을 유지
      const active = new Set<number>();
      const trades: Trade[] = [];
      const count = Math.random() < 0.5 ? 3 : 2;
      while (trades.length < count) {
        const p = pickPlayer();
        if (active.has(p.id)) continue;
        active.add(p.id);
        trades.push(simTrade(Math.random(), p));
      }
      setFeed((f) => [...trades, ...f].slice(0, 80));
      setState((st) => {
        const demandAdj = { ...st.demandAdj };
        for (const tr of trades) {
          const delta = (0.08 + Math.random() * 0.3) * (tr.side === "buy" ? 1 : -1);
          demandAdj[tr.stockId] = clampDemand((demandAdj[tr.stockId] || 0) + delta);
        }
        return { ...st, demandAdj };
      });
      setFlash(Object.fromEntries(trades.map((tr) => [tr.stockId, tr.side === "buy" ? 1 : -1])));
      setHistory((h) => {
        const next = { ...h };
        for (const tr of trades) {
          const s = stockById.get(tr.stockId); if (!s) continue;
          const adj = (stateRef.current.demandAdj[tr.stockId] || 0) + (tr.side === "buy" ? 0.2 : -0.2);
          const prev = next[tr.stockId] || seedHistory(s);
          next[tr.stockId] = [...prev.slice(-39), currentPrice(s, adj)];
        }
        return next;
      });
      setTick((n) => n + 1);
    }, interval);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (loaded.current) try { localStorage.setItem("rankjang-v1", JSON.stringify(state)); } catch {}
  }, [state]);

  const say = (m: string) => { setToast(m); setTimeout(() => setToast(""), 2600); };
  const demand = (s: Stock) => clampDemand(s.demandPct + (state.demandAdj[s.id] || 0));
  const price = (s: Stock) => currentPrice(s, state.demandAdj[s.id] || 0);

  // 랭크장 지수: 전체 종목 평균 수요 변동을 1,000 기준으로 환산
  const { index, indexDelta } = useMemo(() => {
    const avg = allStocks.reduce((sum, s) => sum + demand(s), 0) / allStocks.length;
    const base = allStocks.reduce((sum, s) => sum + s.demandPct, 0) / allStocks.length;
    return { index: 1000 * (1 + avg / 100), indexDelta: avg - base };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.demandAdj]);

  const applyTrade = (tr: Trade, s: Stock, qty: number) => {
    setHistory((h) => {
      const prev = h[s.id] || seedHistory(s);
      return { ...h, [s.id]: [...prev.slice(-39), tr.price] };
    });
    setFlash({ [s.id]: tr.side === "buy" ? 1 : -1 });
    setFeed((f) => [tr, ...f].slice(0, 80));
  };

  const buy = (s: Stock, qty: number) => {
    const p = price(s), cost = p * qty;
    if (qty <= 0) return;
    if (cost > state.cash) return say("포인트가 부족해요");
    const tr: Trade = { id: `me-${Date.now()}`, who: state.nickname, stockId: s.id, name: s.name, category: s.categoryName, side: "buy", qty, price: p, at: Date.now(), mine: true };
    setState((st) => {
      const h = st.holdings[s.id] || { qty: 0, avg: 0 };
      return touchActivity({
        ...st, cash: st.cash - cost,
        holdings: { ...st.holdings, [s.id]: { qty: h.qty + qty, avg: (h.avg * h.qty + cost) / (h.qty + qty) } },
        demandAdj: { ...st.demandAdj, [s.id]: clampDemand((st.demandAdj[s.id] || 0) + Math.min(2, qty * 0.05)) },
        myTrades: [tr, ...st.myTrades].slice(0, 100),
      });
    });
    applyTrade(tr, s, qty);
    say(`${s.name} ${qty}주 매수 완료`);
  };

  const sell = (s: Stock, qty: number) => {
    const h = state.holdings[s.id];
    if (!h || qty <= 0) return;
    if (qty > h.qty) return say("보유 수량보다 많이 팔 수 없어요");
    const p = price(s);
    const tr: Trade = { id: `me-${Date.now()}`, who: state.nickname, stockId: s.id, name: s.name, category: s.categoryName, side: "sell", qty, price: p, at: Date.now(), mine: true };
    setState((st) => {
      const holdings = { ...st.holdings };
      if (h.qty - qty <= 0) delete holdings[s.id]; else holdings[s.id] = { ...h, qty: h.qty - qty };
      return touchActivity({
        ...st, cash: st.cash + p * qty, holdings,
        demandAdj: { ...st.demandAdj, [s.id]: clampDemand((st.demandAdj[s.id] || 0) - Math.min(2, qty * 0.05)) },
        myTrades: [tr, ...st.myTrades].slice(0, 100),
      });
    });
    applyTrade(tr, s, qty);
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
    setState((st) => touchActivity({ ...st, cash: st.cash + dividendDue, dividendWeek: weekStart,
      dividendClaims: st.dividendClaims + 1,
      dividendClaimWeeks: st.dividendClaimWeeks.includes(weekStart) ? st.dividendClaimWeeks : [...st.dividendClaimWeeks, weekStart] }));
    say(`배당 ${dividendDue.toLocaleString("ko-KR")}점 지급 완료`);
  };

  const holdingsValue = Object.entries(state.holdings).reduce((sum, [id, h]) => {
    const s = stockById.get(id); return s ? sum + price(s) * h.qty : sum;
  }, 0);
  const totalValue = state.cash + holdingsValue;
  const profitPct = ((totalValue - START) / START) * 100;

  // 닉네임 변경: 2~12자, 빈 값 방지, 시뮬레이션 유저와 중복 방지. 오류 메시지를 반환하고 성공 시 null
  const setNickname = (raw: string): string | null => {
    const name = raw.trim();
    if (!name) return "닉네임을 입력해 주세요.";
    if (name.length < 2) return "닉네임은 2자 이상으로 해주세요.";
    if (name.length > 12) return "닉네임은 12자 이하로 해주세요.";
    if (PLAYERS.some((p) => p.name === name)) return "이미 다른 참여자가 쓰는 닉네임이에요. 다른 이름을 골라주세요.";
    setState((st) => ({ ...st, nickname: name }));
    say(`닉네임을 ${name}(으)로 바꿨어요`);
    return null;
  };

  return (
    <GameCtx.Provider value={{ state, feed, toast, tick, price, demand, flash, history, index, indexDelta, buy, sell, toggleWatch, claimDividend, setNickname, totalValue, profitPct, dividendDue }}>
      {children}
      {toast && <div className="toast">{toast}</div>}
    </GameCtx.Provider>
  );
}

export { seedHistory };
