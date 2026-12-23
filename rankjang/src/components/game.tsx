"use client";
import { createContext, useContext, useEffect, useMemo, useRef, useState, ReactNode } from "react";
import { allStocks, stockById, currentPrice, clampDemand, demandOf, weekStart, Stock } from "@/lib/market";
import { signalBuyBias } from "@/lib/signal";
import { pickPlayer, Player, PLAYERS, botName } from "@/lib/players";
import { roomItemById, defaultPlacement, ROOM_SIZES, ROOM_BACKGROUNDS, Placement } from "@/lib/room";
import { gradeFor, gradeScore } from "@/lib/grade";
import { readWithFallback, writeWithBackup, quarantine, shouldAcceptRemote, buildExport, parseExport, PRIMARY_KEY, COMMENTS_KEY, COMMENTS_BACKUP_KEY } from "@/lib/persistence.mjs";

export type Holding = { qty: number; avg: number };
export type Trade = { id: string; who: string; stockId: string; name: string; category: string; side: "buy" | "sell"; qty: number; price: number; at: number; mine?: boolean };
export type SeasonRecord = {
  week: string; firstAt: number; updatedAt: number;
  bestTotalValue: number; bestProfitPct: number; bestLeagueRank: number;
  latestTotalValue: number; latestProfitPct: number; latestLeagueRank: number;
  gradeName: string; gradeTitle: string;
};
type State = {
  nickname: string;
  cash: number; holdings: Record<string, Holding>; watch: string[];
  demandAdj: Record<string, number>; dividendWeek: string | null; myTrades: Trade[];
  dividendClaims: number; dividendClaimWeeks: string[]; activeWeeks: string[]; joinedAt: number | null;
  attendance: { lastDate: string | null; streak: number; total: number; lastReward: number };
  quiz: { lastDate: string | null; selectedId: string | null; correct: boolean | null; total: number; correctCount: number; streak: number };
  resetCount: number; lastResetAt: number | null;
  seasonRecords: SeasonRecord[];
  roomItems: string[]; roomEquipped: Record<string, string>; roomSpent: number;
  roomPlaced: Record<string, Placement>; roomSize: number; mascotInRoom: boolean;
  roomBackground: string; ownedBackgrounds: string[];
};
const START = 1_000_000;
export const DEFAULT_NICKNAME = "랭크장유저";
const initial: State = { nickname: DEFAULT_NICKNAME, cash: START, holdings: {}, watch: [], demandAdj: {}, dividendWeek: null, myTrades: [], dividendClaims: 0, dividendClaimWeeks: [], activeWeeks: [], joinedAt: null,
  attendance: { lastDate: null, streak: 0, total: 0, lastReward: 0 },
  quiz: { lastDate: null, selectedId: null, correct: null, total: 0, correctCount: 0, streak: 0 },
resetCount: 0, lastResetAt: null,
  seasonRecords: [], roomItems: [], roomEquipped: {}, roomSpent: 0, roomPlaced: {}, roomSize: 0, mascotInRoom: true, roomBackground: "room", ownedBackgrounds: ["room"] };
export const ATTENDANCE_BASE = 5000;
export const QUIZ_REWARD = 10000;
export const START_POINTS = START;
export const attendanceReward = (streak: number) => ATTENDANCE_BASE + Math.min(Math.max(streak - 1, 0), 6) * 1000;
export function localDateKey(at = Date.now()): string {
  const d = new Date(at);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function previousDateKey(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  const date = new Date(y, m - 1, d - 1);
  return localDateKey(date.getTime());
}
export const TICK_MS = 2800; // 눈이 편하도록 체결 틱 간격을 늦춤

type Ctx = {
  state: State; feed: Trade[]; toast: string; tick: number; ready: boolean; celebration: number;
  price: (s: Stock) => number; demand: (s: Stock) => number;
  flash: Record<string, 1 | -1>; history: Record<string, number[]>;
  index: number; indexDelta: number;
  buy: (s: Stock, qty: number) => void; sell: (s: Stock, qty: number) => void;
  toggleWatch: (id: string) => void; claimDividend: () => void;
  setNickname: (name: string) => string | null;
  claimAttendance: () => number;
  resetGame: (options: { keepNickname: boolean; keepRoom: boolean }) => boolean;
  answerQuiz: (selectedId: string, correctId: string) => boolean | null;
  buyRoomItem: (itemId: string) => string | null;
  equipRoomItem: (itemId: string) => void;
  placeRoomItem: (itemId: string, patch: Partial<Placement>) => void;
  removeRoomItem: (itemId: string) => void;
  buyRoomSize: () => string | null;
  buyBackground: (id: string) => string | null;
  toggleMascot: () => void;
  celebrate: () => void;
  totalValue: number; profitPct: number; dividendDue: number;
  saveError: string; exportRecord: () => string; importRecord: (raw: string) => string | null;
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

// 저장된 상태를 안전하게 복원한다. 방 물품은 보유 목록과 배치 기록의 합집합으로
// 되살려, 어느 한쪽만 남아 있어도 산 물품이 사라지지 않게 한다.
function parseSaved(input: unknown): State {
  const parsed: Record<string, any> = input && typeof input === "object" && !Array.isArray(input) ? { ...(input as object) } : {};
  delete parsed._savedAt;
  // 벽지/바닥 테마는 제거됨: 예전 구매 기록이 있어도 무시하고 화면이 깨지지 않게 한다.
  delete parsed.wallpaper; delete parsed.floor; delete parsed.ownedThemes;
  const clampNum = (v: unknown, min: number, max: number, fallback: number) =>
    typeof v === "number" && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fallback;
  const placed: Record<string, Placement> = {};
  for (const [k, v] of Object.entries((parsed.roomPlaced || {}) as Record<string, Partial<Placement>>)) {
    if (!roomItemById.has(k) || !v || typeof v !== "object") continue;
    const d = defaultPlacement(roomItemById.get(k)!);
    placed[k] = {
      x: clampNum(v.x, -5, 95, d.x), y: clampNum(v.y, 0, 92, d.y),
      w: clampNum(v.w, 3, 45, d.w), flip: Boolean(v.flip),
      rot: clampNum(v.rot, 0, 360, 0), z: clampNum(v.z, -100, 100, 1),
    };
  }
  // 옛 고정 슬롯 배치 기록(roomEquipped)도 자유 배치로 이전하되, 이미 배치된 물품은 덮지 않는다
  for (const v of Object.values(parsed.roomEquipped || {})) {
    if (roomItemById.has(v as string) && !placed[v as string]) {
      placed[v as string] = defaultPlacement(roomItemById.get(v as string)!, Object.keys(placed).length + 1);
    }
  }
  const roomItems = [...new Set([
    ...(Array.isArray(parsed.roomItems) ? parsed.roomItems.filter((id: string) => roomItemById.has(id)) : []),
    ...Object.keys(placed),
  ])];
  const num = (v: unknown, fallback: number) => typeof v === "number" && Number.isFinite(v) ? v : fallback;
  const strArr = (v: unknown) => Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  const holdings: Record<string, Holding> = {};
  if (parsed.holdings && typeof parsed.holdings === "object") {
    for (const [id, h] of Object.entries(parsed.holdings as Record<string, any>)) {
      if (stockById.has(id) && h && num(h.qty, 0) > 0) holdings[id] = { qty: Math.floor(h.qty), avg: Math.max(0, num(h.avg, 0)) };
    }
  }
  const demandAdj: Record<string, number> = {};
  if (parsed.demandAdj && typeof parsed.demandAdj === "object") {
    for (const [id, v] of Object.entries(parsed.demandAdj as Record<string, unknown>)) {
      if (stockById.has(id) && typeof v === "number" && Number.isFinite(v)) demandAdj[id] = clampDemand(v);
    }
  }
  const myTrades = (Array.isArray(parsed.myTrades) ? parsed.myTrades : [])
    .filter((t: any) => t && typeof t === "object" && typeof t.at === "number" && stockById.has(t.stockId)).slice(0, 100);
  const loadedState = { ...initial, ...parsed,
    nickname: typeof parsed.nickname === "string" && parsed.nickname.trim() ? parsed.nickname.slice(0, 12) : DEFAULT_NICKNAME,
    cash: Math.max(0, num(parsed.cash, START)), holdings, demandAdj, myTrades,
    watch: strArr(parsed.watch).filter((id) => stockById.has(id)),
    dividendWeek: typeof parsed.dividendWeek === "string" ? parsed.dividendWeek : null,
    dividendClaims: Math.max(0, Math.floor(num(parsed.dividendClaims, 0))),
    dividendClaimWeeks: strArr(parsed.dividendClaimWeeks), activeWeeks: strArr(parsed.activeWeeks),
    joinedAt: typeof parsed.joinedAt === "number" && Number.isFinite(parsed.joinedAt) ? parsed.joinedAt : null,
    attendance: { ...initial.attendance, ...(parsed.attendance || {}) },
    quiz: { ...initial.quiz, ...(parsed.quiz || {}) },
    resetCount: clampNum(parsed.resetCount, 0, 100000, 0),
    lastResetAt: typeof parsed.lastResetAt === "number" && Number.isFinite(parsed.lastResetAt) ? parsed.lastResetAt : null,
    seasonRecords: Array.isArray(parsed.seasonRecords) ? parsed.seasonRecords : [],
    roomItems,
    roomEquipped: Object.fromEntries(Object.entries(parsed.roomEquipped || {}).filter(([, v]) => roomItemById.has(v as string))),
    roomSpent: Math.max(0, num(parsed.roomSpent, 0)),
    roomPlaced: placed,
    roomSize: clampNum(parsed.roomSize, 0, ROOM_SIZES.length - 1, 0),
    mascotInRoom: parsed.mascotInRoom !== false,
    roomBackground: ROOM_BACKGROUNDS.some((b) => b.id === parsed.roomBackground) ? parsed.roomBackground : "room",
    ownedBackgrounds: [...new Set(["room", ...(Array.isArray(parsed.ownedBackgrounds) ? parsed.ownedBackgrounds.filter((id: string) => ROOM_BACKGROUNDS.some((b) => b.id === id)) : [])])] } as State;
  const weeks = new Set(loadedState.activeWeeks);
  for (const tr of loadedState.myTrades) weeks.add(weekKeyOf(tr.at));
  loadedState.activeWeeks = [...weeks];
  if (!loadedState.joinedAt) loadedState.joinedAt = loadedState.myTrades.length ? Math.min(...loadedState.myTrades.map((t) => t.at)) : Date.now();
  return loadedState;
}

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(initial);
  const [feed, setFeed] = useState<Trade[]>([]);
  const [toast, setToast] = useState("");
  const [tick, setTick] = useState(0);
  const [flash, setFlash] = useState<Record<string, 1 | -1>>({});
  const [history, setHistory] = useState<Record<string, number[]>>({});
  // 저장 가능 여부: 복원이 끝나기 전에는 절대 저장하지 않는다.
  // (복원 전 초기 상태를 저장하면 기존 기록을 덮어써 산 물품이 사라진다)
  const [hydrated, setHydrated] = useState(false);
  const lastSavedAt = useRef(0);
  const [ready, setReady] = useState(false);
  const [celebration, setCelebration] = useState(0);
  const [saveError, setSaveError] = useState("");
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
    // 브리핑 신호 연동: 호재 우세 종목은 매수 확률이, 악재 우세 종목은 매도 확률이 높아진다
    buyBias = Math.max(0.15, Math.min(0.85, buyBias + signalBuyBias(s)));
    const side = Math.random() < buyBias ? "buy" : "sell";
    const maxQty = p.style === "공격형" ? 60 : p.style === "안정형" ? 18 : 40;
    return {
      id: `sim-${seed}-${Date.now()}-${Math.random()}`, who: botName(p.name),
      stockId: s.id, name: s.name, category: s.categoryName, side,
      qty: 1 + Math.floor(Math.random() * maxQty), price: priceOf(s), at: Date.now(),
    };
  }

  useEffect(() => {
    try {
      const read = readWithFallback(localStorage);
      if (read.corruptRaw) quarantine(localStorage, read.corruptRaw);
      if (read.envelope) {
        lastSavedAt.current = read.envelope.savedAt;
        setState(parseSaved(read.envelope.state));
        if (read.source === "backup") setSaveError("저장 기록 일부가 손상돼 백업본에서 복원했어요. 기록 내보내기로 백업해 두는 걸 권해요.");
      } else {
        if (read.corruptRaw) setSaveError("저장 기록을 읽을 수 없어 새 기록으로 시작해요. 손상된 원본은 브라우저에 따로 보관해 뒀어요.");
        setState((st) => ({ ...st, joinedAt: Date.now() }));
      }
    } catch { setSaveError("저장 기록을 불러오지 못했어요. 브라우저 저장 공간을 확인해 주세요."); }
    // 복원된 상태와 같은 커밋에서 hydrated를 켜야 저장 이펙트가 초기 상태를 쓰지 않는다
    setHydrated(true);
    setReady(true);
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

  // 저장: 복원이 끝난 뒤에만, 저장 시각과 함께 기록한다
  useEffect(() => {
    if (!hydrated) return;
    const result = writeWithBackup(localStorage, state);
    if (result.ok) { lastSavedAt.current = result.savedAt; setSaveError((prev) => prev.startsWith("기록 저장에 실패") ? "" : prev); }
    else setSaveError(result.reason === "quota"
      ? "기록 저장에 실패했어요. 브라우저 저장 공간이 부족해요. 기록을 내보내 백업해 주세요."
      : "기록 저장에 실패했어요. 기록을 내보내 백업해 주세요.");
  }, [state, hydrated]);

  // 다른 탭에서 저장한 최신 상태를 받아들인다.
  // 탭마다 틱으로 전체 상태를 저장하므로, 동기화가 없으면 오래된 탭이
  // 다른 탭에서 산 물품을 덮어써 사라지게 만든다.
  useEffect(() => {
    if (!hydrated) return;
    const onStorage = (e: StorageEvent) => {
      if (e.key !== PRIMARY_KEY || !e.newValue) return;
      const env = shouldAcceptRemote(e.newValue, lastSavedAt.current);
      if (!env) return;
      lastSavedAt.current = env.savedAt;
      setState(parseSaved(env.state));
    };
    const flush = () => {
      const result = writeWithBackup(localStorage, stateRef.current);
      if (result.ok) lastSavedAt.current = result.savedAt;
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("pagehide", flush);
    return () => { window.removeEventListener("storage", onStorage); window.removeEventListener("pagehide", flush); };
  }, [hydrated]);

  const say = (m: string) => { setToast(m); setTimeout(() => setToast(""), 2600); };
  const demand = (s: Stock) => demandOf(s, state.demandAdj[s.id] || 0);
  const price = (s: Stock) => currentPrice(s, state.demandAdj[s.id] || 0);

  // 랭크장 지수: 전체 종목 평균 수요 변동을 1,000 기준으로 환산
  const { index, indexDelta } = useMemo(() => {
    const avg = allStocks.reduce((sum, s) => sum + demand(s), 0) / allStocks.length;
    const base = allStocks.reduce((sum, s) => sum + demandOf(s), 0) / allStocks.length;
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

  const celebrate = () => setCelebration((n) => n + 1);

  // 출석 보너스: 하루 한 번, 연속 출석이면 조금씩 더 지급한다. 포인트가 바닥난 경우의 회복 장치이기도 하다.
  const claimAttendance = (): number => {
    const today = localDateKey();
    if (!ready || state.attendance.lastDate === today) return 0;
    const streak = state.attendance.lastDate === previousDateKey(today) ? state.attendance.streak + 1 : 1;
    const reward = attendanceReward(streak);
    setState((st) => st.attendance.lastDate === today ? st : touchActivity({
      ...st, cash: st.cash + reward,
      attendance: { lastDate: today, streak, total: st.attendance.total + 1, lastReward: reward },
    }));
    celebrate();
    say(`출석 보너스 ${reward.toLocaleString("ko-KR")}점 지급 완료 · 연속 ${streak}일`);
    return reward;
  };

  // 오늘의 순위 퀴즈: 하루 한 번만 답할 수 있고, 맞히면 포인트를 지급한다.
  const answerQuiz = (selectedId: string, correctId: string): boolean | null => {
    const today = localDateKey();
    if (!ready || state.quiz.lastDate === today) return null;
    const correct = selectedId === correctId;
    setState((st) => st.quiz.lastDate === today ? st : touchActivity({
      ...st, cash: st.cash + (correct ? QUIZ_REWARD : 0),
      quiz: { lastDate: today, selectedId, correct, total: st.quiz.total + 1,
        correctCount: st.quiz.correctCount + (correct ? 1 : 0),
        streak: correct ? st.quiz.streak + 1 : 0 },
    }));
    if (correct) { celebrate(); say(`정답이에요. 퀴즈 보상 ${QUIZ_REWARD.toLocaleString("ko-KR")}점 지급 완료`); }
    else say("아쉬워요. 정답과 순위 근거를 확인해 보세요");
    return correct;
  };




  // 초기화: 보유 포인트를 시작 금액으로 되돌리고 보유 종목·거래·배당 기록을 비운다.
  // 출석·퀴즈의 하루 제한과 시즌 기록은 악용 방지와 기록 보존을 위해 유지한다.
  const resetGame = (options: { keepNickname: boolean; keepRoom: boolean }): boolean => {
    if (!ready) return false;
    setState((st) => touchActivity({
      ...st,
      nickname: options.keepNickname ? st.nickname : DEFAULT_NICKNAME,
      cash: START,
      holdings: {},
      myTrades: [],
      dividendWeek: null,
      dividendClaims: 0,
      dividendClaimWeeks: [],
      resetCount: st.resetCount + 1,
      lastResetAt: Date.now(),
      ...(options.keepRoom ? {} : {
        roomItems: [], roomEquipped: {}, roomSpent: 0, roomPlaced: {}, roomSize: 0,
        mascotInRoom: true, roomBackground: "room", ownedBackgrounds: ["room"],
      }),
    }));
    say(`초기화 완료 · 시작 포인트 ${START.toLocaleString("ko-KR")}점으로 다시 시작해요`);
    return true;
  };

  const buyRoomItem = (itemId: string): string | null => {
    if (!ready) return "기록을 불러오는 중이에요. 잠시 후 다시 눌러 주세요.";
    const item = roomItemById.get(itemId);
    if (!item) return "물건을 찾을 수 없어요.";
    if (state.roomItems.includes(itemId)) {
      setState((st) => ({ ...st, roomPlaced: { ...st.roomPlaced, [itemId]: st.roomPlaced[itemId] || defaultPlacement(item, Object.keys(st.roomPlaced).length + 1) } }));
      say(`${item.name}을(를) 방에 배치했어요`);
      return null;
    }
    if (item.price > state.cash) return `포인트가 ${Math.abs(state.cash - item.price).toLocaleString("ko-KR")}점 부족해요. 출석 보너스나 퀴즈로 회복할 수 있어요.`;
    setState((st) => touchActivity({
      ...st, cash: st.cash - item.price, roomSpent: st.roomSpent + item.price,
      roomItems: [...st.roomItems, itemId],
      roomPlaced: { ...st.roomPlaced, [itemId]: defaultPlacement(item, Object.keys(st.roomPlaced).length + 1) },
    }));
    celebrate();
    say(`${item.name} 구매 완료 · 잔여 포인트 ${(state.cash - item.price).toLocaleString("ko-KR")}점`);
    return null;
  };

  const equipRoomItem = (itemId: string) => {
    const item = roomItemById.get(itemId);
    if (!item || !state.roomItems.includes(itemId)) return;
    setState((st) => ({ ...st, roomPlaced: { ...st.roomPlaced, [itemId]: st.roomPlaced[itemId] || defaultPlacement(item, Object.keys(st.roomPlaced).length + 1) } }));
    say(`${item.name}을(를) 방에 배치했어요`);
  };

  const placeRoomItem = (itemId: string, patch: Partial<Placement>) =>
    setState((st) => st.roomPlaced[itemId] ? { ...st, roomPlaced: { ...st.roomPlaced, [itemId]: { ...st.roomPlaced[itemId], ...patch } } } : st);

  const removeRoomItem = (itemId: string) =>
    setState((st) => { const roomPlaced = { ...st.roomPlaced }; delete roomPlaced[itemId]; return { ...st, roomPlaced }; });

  const buyRoomSize = (): string | null => {
    if (!ready) return "기록을 불러오는 중이에요. 잠시 후 다시 눌러 주세요.";
    const next = ROOM_SIZES[state.roomSize + 1];
    if (!next) return "이미 가장 큰 방이에요.";
    if (next.price > state.cash) return `포인트가 ${(next.price - state.cash).toLocaleString("ko-KR")}점 부족해요.`;
    setState((st) => touchActivity({ ...st, cash: st.cash - next.price, roomSpent: st.roomSpent + next.price, roomSize: st.roomSize + 1 }));
    celebrate();
    say(`${next.name}(으)로 확장 완료 · 잔여 포인트 ${(state.cash - next.price).toLocaleString("ko-KR")}점`);
    return null;
  };

  const buyBackground = (id: string): string | null => {
    if (!ready) return "기록을 불러오는 중이에요. 잠시 후 다시 눌러 주세요.";
    const bg = ROOM_BACKGROUNDS.find((b) => b.id === id);
    if (!bg) return "배경을 찾을 수 없어요.";
    if (bg.price > 0 && !state.ownedBackgrounds.includes(id)) {
      if (bg.price > state.cash) return `포인트가 ${(bg.price - state.cash).toLocaleString("ko-KR")}점 부족해요.`;
      setState((st) => touchActivity({ ...st, cash: st.cash - bg.price, roomSpent: st.roomSpent + bg.price,
        ownedBackgrounds: [...st.ownedBackgrounds, id], roomBackground: id }));
      say(`${bg.name} 배경 구매·적용 완료 · 잔여 포인트 ${(state.cash - bg.price).toLocaleString("ko-KR")}점`);
    } else {
      setState((st) => ({ ...st, roomBackground: id }));
      say(`${bg.name} 배경으로 바꿨어요`);
    }
    return null;
  };

  const toggleMascot = () => setState((st) => ({ ...st, mascotInRoom: !st.mascotInRoom }));

  // 기록 내보내기/가져오기: 브라우저가 바뀌거나 기록이 손상될 때를 대비한 수동 백업
  const exportRecord = (): string => {
    let comments: unknown = null;
    try { const raw = localStorage.getItem(COMMENTS_KEY); comments = raw ? JSON.parse(raw) : null; } catch {}
    return buildExport({ game: stateRef.current, comments });
  };
  const importRecord = (raw: string): string | null => {
    const parsed = parseExport(raw);
    if (!parsed.ok) return parsed.reason || "가져오기에 실패했어요.";
    const next = parseSaved(parsed.game);
    // 가져오기 전 현재 기록을 백업으로 밀어 둬 되돌릴 수 있게 한다
    const backup = writeWithBackup(localStorage, stateRef.current);
    if (backup.ok) lastSavedAt.current = backup.savedAt;
    if (parsed.comments) {
      try {
        const prev = localStorage.getItem(COMMENTS_KEY);
        if (prev) localStorage.setItem(COMMENTS_BACKUP_KEY, prev);
        localStorage.setItem(COMMENTS_KEY, JSON.stringify(parsed.comments));
      } catch { return "토론 기록을 저장하지 못했어요. 저장 공간을 확인해 주세요."; }
    }
    setState(next);
    say("기록을 가져왔어요");
    return null;
  };

  // 시즌 기록: 현재 측정 주의 최고 자산·수익률·리그 순위를 내 기록으로 남긴다.
  useEffect(() => {
    if (!ready) return;
    const leagueRank = 1 + PLAYERS.filter((p) => p.profitPct > profitPct).length;
    const grade = gradeFor(gradeScore({ profitPct, trades: state.myTrades.length,
      holdings: Object.keys(state.holdings).length, dividendClaims: state.dividendClaims }).total);
    setState((st) => {
      const existing = st.seasonRecords.find((r) => r.week === weekStart);
      const now = Date.now();
      if (!existing) {
        return { ...st, seasonRecords: [{ week: weekStart, firstAt: now, updatedAt: now,
          bestTotalValue: totalValue, bestProfitPct: profitPct, bestLeagueRank: leagueRank,
          latestTotalValue: totalValue, latestProfitPct: profitPct, latestLeagueRank: leagueRank,
          gradeName: grade.name, gradeTitle: grade.title }, ...st.seasonRecords] };
      }
      const improved = totalValue > existing.bestTotalValue || profitPct > existing.bestProfitPct || leagueRank < existing.bestLeagueRank;
      const stale = now - existing.updatedAt > 60_000;
      if (!improved && !stale) return st;
      return { ...st, seasonRecords: st.seasonRecords.map((r) => r.week !== weekStart ? r : {
        ...r, updatedAt: now,
        bestTotalValue: Math.max(r.bestTotalValue, totalValue),
        bestProfitPct: Math.max(r.bestProfitPct, profitPct),
        bestLeagueRank: Math.min(r.bestLeagueRank, leagueRank),
        latestTotalValue: totalValue, latestProfitPct: profitPct, latestLeagueRank: leagueRank,
        gradeName: grade.name, gradeTitle: grade.title,
      }) };
    });
  }, [ready, totalValue, profitPct, state.myTrades.length, state.holdings, state.dividendClaims]);


  return (
    <GameCtx.Provider value={{ state, feed, toast, tick, ready, celebration, price, demand, flash, history, index, indexDelta, buy, sell, toggleWatch, claimDividend, setNickname, claimAttendance, resetGame, answerQuiz, buyRoomItem, equipRoomItem, placeRoomItem, removeRoomItem, buyRoomSize, buyBackground, toggleMascot, celebrate, totalValue, profitPct, dividendDue, saveError, exportRecord, importRecord }}>
      {children}
      {saveError && <div className="save-error" role="alert">{saveError}</div>}
      {toast && <div className="toast">{toast}</div>}
    </GameCtx.Provider>
  );
}

export { seedHistory };
