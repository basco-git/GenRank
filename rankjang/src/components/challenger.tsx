"use client";
// 챌린저 리그 전용 시장 화면.
// 연습 리그와 분리된 서버 포트폴리오로, 로그인 유저와 봇이 같은 시장에서 거래한다.
// 5초 폴링으로 공유 수요·다른 유저 체결·순위를 받아 가격에 반영한다.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { categories, stockById, currentPrice, demandOf, fmt, pct, weekStart, Stock } from "@/lib/market";
import { newIdempotencyKey } from "@/lib/concurrency.mjs";
import { useGame } from "./game";
import { StockRowsHead, StockTradeRow, StockPriceRow, LeagueTable } from "./market-rows";
import { SettlementCard } from "./settlement";

type Entry = {
  name: string; bot: boolean; me: boolean; style: string; fav: string;
  profitPct: number; totalValue: number; gradeName: string; gradeTitle: string;
  gradeColor: string; gradeBg: string; gradeFrame: string; score: number;
};
type FeedItem = { who: string; isBot: boolean; stockId: string; name: string; category: string;
  side: "buy" | "sell"; qty: number; price: number; at: number };
type SeasonResult = {
  week: string; nickname: string; finalRank: number | null; leagueSize: number | null;
  profitPct: number | null; totalValue: number | null; finalized: boolean;
};
type Snapshot = {
  mode: string; week?: string; googleLoginEnabled?: boolean; databaseEnabled?: boolean;
  message?: string; code?: string;
  loggedIn?: boolean; humanCount?: number; botCount?: number;
  demandAdj: Record<string, number>; entries: Entry[]; feed: FeedItem[];
  history?: SeasonResult[];
  me: null | { nickname: string; cash: number; holdings: Record<string, { qty: number; avg: number }>;
    tradesCount: number; dividendClaims: number; dividendWeek?: string | null;
    totalValue: number; profitPct: number; dividendDue: number };
};

// 역대 챌린저 시즌 기록: 서버(challenger_season_results)에 저장된 내 기록.
// 진행 중 시즌은 현재 순위 미리보기, 지난 시즌은 확정된 최종 순위·수익률이다.
function ChallengerSeasonHistory({ history }: { history: SeasonResult[] }) {
  return (
    <section className="panel" aria-label="역대 챌린저 시즌 기록" style={{ marginTop: 16 }}>
      <h2>역대 챌린저 시즌 기록 <span className="sub">서버 저장</span></h2>
      {history.length ? (
        <div className="table-wrap">
          <table className="stocks settlement-table">
            <thead><tr>
              <th style={{ textAlign: "left" }}>시즌 측정 주</th><th>최종 순위</th>
              <th>수익률</th><th className="settle-qty">총 자산</th><th>상태</th>
            </tr></thead>
            <tbody>{history.map((r) => (
              <tr key={r.week}>
                <td style={{ textAlign: "left" }}><b>{r.week}</b></td>
                <td>{r.finalRank ? `${r.finalRank}위${r.leagueSize ? ` / ${r.leagueSize}명` : ""}` : "기록 없음"}</td>
                <td className={r.profitPct != null && r.profitPct >= 0 ? "up" : "down"}>
                  {r.profitPct == null ? "-" : pct(r.profitPct)}</td>
                <td className="settle-qty">{r.totalValue == null ? "-" : `${fmt(r.totalValue)}점`}</td>
                <td>{r.finalized
                  ? <span className="badge badge-up">확정</span>
                  : <span className="badge badge-flat">진행 중 · 미리보기</span>}</td>
              </tr>))}</tbody>
          </table>
        </div>
      ) : (
        <p className="sub">아직 저장된 챌린저 시즌 기록이 없어요. 시즌이 진행되는 동안
          현재 순위와 수익률이 서버에 기록되고, 새 측정 주로 바뀌면 최종 기록으로 확정돼요.</p>
      )}
      <p className="sub">시즌 기록은 서버에 저장돼 기기를 바꿔도 남고, 확정된 지난 시즌
        기록은 다시 바뀌지 않아요.</p>
    </section>
  );
}

// 챌린저 가격 흐름 미니 차트. 연습 시장 Spark와 같은 방식(시드 곡선 + 실시간 누적)이다.
function ChallengerSpark({ points }: { points: number[] }) {
  const w = 72, h = 24;
  const pts = points.length > 1 ? points : [points[0] ?? 0, points[0] ?? 0];
  const min = Math.min(...pts), max = Math.max(...pts), span = Math.max(1, max - min);
  const d = pts.map((v, i) => `${(i / (pts.length - 1)) * w},${h - 3 - ((v - min) / span) * (h - 6)}`).join(" ");
  const up = pts[pts.length - 1] >= pts[0];
  const last = d.split(" ").pop()!.split(",");
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-label="챌린저 가격 흐름" className="spark ch-spark">
      <polyline points={d} fill="none" stroke={up ? "#c92a2a" : "#1c5fd6"} strokeWidth="2" />
      <circle cx={last[0]} cy={last[1]} r="2.5" fill={up ? "#c92a2a" : "#1c5fd6"} className="spark-dot" />
    </svg>
  );
}

// 처음 보는 종목의 시드 곡선: 기준가에서 현재 챌린저 가격까지 완만히 이어진다.
function seedChallengerHistory(s: Stock, end: number): number[] {
  let seed = 0; for (const ch of s.id) seed = (seed * 31 + ch.charCodeAt(0)) % 9973;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const pts: number[] = [];
  for (let i = 0; i < 24; i++) {
    const t = i / 23;
    pts.push(Math.max(10, Math.round(s.basePrice + (end - s.basePrice) * t + (rnd() - 0.5) * s.basePrice * 0.012)));
  }
  pts[23] = end;
  return pts;
}

export async function googleLogin(callbackUrl = "/league") {
  const res = await fetch("/api/auth/csrf");
  const { csrfToken } = await res.json();
  const form = document.createElement("form");
  form.method = "POST";
  form.action = "/api/auth/signin/google";
  for (const [name, value] of [["csrfToken", csrfToken], ["callbackUrl", callbackUrl]] as const) {
    const input = document.createElement("input");
    input.type = "hidden"; input.name = name; input.value = value;
    form.appendChild(input);
  }
  document.body.appendChild(form);
  form.submit();
}

// 챌린저 요청 실패를 상황별로 나눈다. 서버 지연(응답 없음·5xx)과
// 로그인 만료(401), 네트워크 단절을 같은 문구로 뭉개지 않는다.
type ChallengerError = { kind: "timeout" | "server" | "network" | "auth"; text: string };
const FETCH_TIMEOUT_MS = 8000;
async function fetchWithTimeout(url: string, init?: RequestInit): Promise<Response> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
  try { return await fetch(url, { ...init, signal: ctrl.signal }); }
  finally { clearTimeout(t); }
}
function classifyError(e: unknown): ChallengerError {
  if (e instanceof DOMException && e.name === "AbortError") {
    return { kind: "timeout", text: "서버 응답이 늦어요. 챌린저 데이터베이스가 지연되고 있을 수 있어요." };
  }
  return { kind: "network", text: "네트워크 연결이 끊겼어요. 연결을 확인해 주세요." };
}

export function ChallengerPanel({ onPractice, initialCatKey, callbackUrl = "/league" }: {
  onPractice: () => void; initialCatKey?: string; callbackUrl?: string;
}) {
  const g = useGame();
  const [data, setData] = useState<Snapshot | null>(null);
  const [message, setMessage] = useState("");
  const [pollError, setPollError] = useState<ChallengerError | null>(null);
  const [authExpired, setAuthExpired] = useState(false);
  const [lastOkAt, setLastOkAt] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  // 응답을 확인하지 못한 거래/배당 요청. 같은 멱등 키로 재전송하면
  // 서버가 중복 체결 없이 기존 결과를 돌려준다.
  const [retryRequest, setRetryRequest] = useState<null | {
    url: string; body: Record<string, unknown>; okMessage: (json: any) => string;
  }>(null);
  const [catKey, setCatKey] = useState(initialCatKey && categories.some((c) => c.key === initialCatKey) ? initialCatKey : categories[1]?.key ?? categories[0].key);
  const [qtyByStock, setQtyByStock] = useState<Record<string, number>>({});
  const [priceHist, setPriceHist] = useState<Record<string, number[]>>({});
  const alive = useRef(true);
  const loadingRef = useRef(false);

  const load = useCallback(async () => {
    if (loadingRef.current) return; // 5초 폴링과 8초 타임아웃이 겹쳐 쌓이지 않게
    loadingRef.current = true;
    try {
      const res = await fetchWithTimeout("/api/challenger", { cache: "no-store" });
      const json = await res.json().catch(() => null);
      if (!alive.current) return;
      if (!res.ok || !json || json.mode === "error") {
        // 5xx 스냅샷을 빈 미리보기로 그리지 않는다. 기존 데이터가 있으면 유지한다.
        setPollError({ kind: "server",
          text: json?.message || "챌린저 서버가 응답하지 못했어요. 데이터베이스 지연일 수 있어요." });
        return;
      }
      setData(json);
      setPollError(null);
      setLastOkAt(Date.now());
    } catch (e) {
      if (alive.current) setPollError(classifyError(e));
    } finally {
      loadingRef.current = false;
    }
  }, []);

  useEffect(() => {
    alive.current = true;
    load();
    const t = setInterval(() => { if (!document.hidden) load(); }, 5000);
    return () => { alive.current = false; clearInterval(t); };
  }, [load]);

  // 폴링마다 현재 카테고리 종목의 챌린저 가격을 누적해 미니 차트에 반영한다.
  useEffect(() => {
    if (!data) return;
    const cat = categories.find((c) => c.key === catKey) ?? categories[0];
    setPriceHist((prev) => {
      const next = { ...prev };
      for (const raw of cat.stocks) {
        const s = raw as Stock;
        const p = currentPrice(s, data.demandAdj[s.id] || 0);
        const old = next[s.id];
        next[s.id] = old ? [...old.slice(-23), p] : seedChallengerHistory(s, p);
      }
      return next;
    });
  }, [data, catKey]);

  // idempotent=true인 거래/배당은 요청마다 멱등 키를 새로 만들어 보낸다.
  // 응답을 확인하지 못하면(타임아웃·네트워크·5xx) 같은 키로 재전송할 수
  // 있게 요청을 보관하고, 서버는 중복 체결 없이 기존 결과를 돌려준다.
  const post = async (url: string, body: Record<string, unknown>,
    okMessage: (json: any) => string, idempotent = false) => {
    if (busy) return;
    const payload = idempotent && !body.idempotencyKey
      ? { ...body, idempotencyKey: newIdempotencyKey() } : body;
    setBusy(true);
    try {
      const res = await fetchWithTimeout(url, { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify(payload) });
      const json = await res.json().catch(() => ({}));
      if (json.ok) {
        setData(json);
        setMessage(okMessage(json) + (json.duplicate
          ? " (이미 처리된 요청이라 중복 체결 없이 기존 결과를 보여줘요.)" : ""));
        setRetryRequest(null);
        setPollError(null); setAuthExpired(false); setLastOkAt(Date.now());
      } else if (res.status === 401) {
        setAuthExpired(true);
        setRetryRequest(null);
        setMessage("로그인이 만료됐어요. 다시 로그인하면 챌린저 기록 그대로 이어서 거래할 수 있어요.");
      } else if (res.status >= 500) {
        if (idempotent) setRetryRequest({ url, body: payload, okMessage });
        setMessage(json.message || "서버 처리가 늦어 거래를 마치지 못했어요. 같은 요청으로 다시 보내면 중복 체결 없이 결과를 확인할 수 있어요.");
      } else {
        setRetryRequest(null);
        setMessage(json.message || "처리에 실패했어요. 입력값을 확인해 주세요.");
      }
    } catch (e) {
      const err = classifyError(e);
      if (idempotent) setRetryRequest({ url, body: payload, okMessage });
      setMessage(err.kind === "timeout"
        ? "서버 응답이 늦어 거래 결과를 확인하지 못했어요. 같은 요청으로 다시 보내면 중복 체결 없이 결과를 확인할 수 있어요."
        : "네트워크 연결이 끊겨 거래를 보내지 못했어요. 연결을 확인한 뒤 같은 요청으로 다시 보내 주세요.");
    }
    setBusy(false);
  };

  // 폴링 실패 배너: 기존 데이터가 있으면 마지막 정상 화면을 유지한 채 알린다.
  const staleBanner = pollError ? (
    <div className="alert state-alert" role="alert">
      <b>{data ? "최신 가격을 받지 못하고 있어요." : "챌린저 시장을 불러오지 못했어요."}</b>{" "}
      {pollError.text}
      {data && lastOkAt ? ` 화면은 ${new Date(lastOkAt).toLocaleTimeString("ko-KR")} 기준 마지막 정상 데이터예요. 5초마다 자동으로 다시 연결해요.` : ""}
      <div className="recovery-actions">
        <button className="btn ghost small" onClick={() => { void load(); }}>지금 다시 시도하기</button>
        <button className="btn ghost small" onClick={onPractice}>연습 시장으로 가기</button>
      </div>
    </div>
  ) : null;

  const adj = data?.demandAdj ?? {};
  const price = (s: Stock) => currentPrice(s, adj[s.id] || 0);
  const demand = (s: Stock) => demandOf(s, adj[s.id] || 0);
  const category = categories.find((c) => c.key === catKey) ?? categories[0];
  const myRank = data?.entries.findIndex((e) => e.me) ?? -1;
  const holdingRows = useMemo(() => Object.entries(data?.me?.holdings ?? {})
    .map(([id, h]) => ({ s: stockById.get(id)!, h }))
    .filter((r) => r.s)
    .sort((a, b) => price(b.s) * b.h.qty - price(a.s) * a.h.qty),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data]);

  if (!data) {
    if (pollError) {
      return (
        <section className="panel state-panel" aria-label="챌린저 리그 연결 오류">
          <h2>챌린저 리그</h2>
          {staleBanner}
          <p className="sub">연습 리그는 이 브라우저 기록으로 바로 플레이할 수 있어요.</p>
        </section>
      );
    }
    return (
      <section className="panel state-panel" aria-busy="true" aria-label="챌린저 리그 불러오는 중">
        <h2>챌린저 리그</h2>
        <p className="sub">챌린저 시장을 불러오는 중이에요… 서버 가격과 순위를 받아오고 있어요.</p>
        <div className="state-skeleton" aria-hidden="true"><span /><span /><span /></div>
      </section>
    );
  }

  if (!data.googleLoginEnabled || !data.databaseEnabled) {
    return (
      <section className="panel" aria-label="챌린저 리그 준비 중">
        <h2>챌린저 리그</h2>
        <p className="sub">사람끼리 같은 시장에서 겨루는 챌린저 리그는
          {!data.googleLoginEnabled && !data.databaseEnabled
            ? " 구글 로그인과 서버 저장 연결을"
            : !data.googleLoginEnabled ? " 구글 로그인 연결을" : " 서버 저장(데이터베이스) 연결을"}
          {" "}준비 중이에요. 지금은 게스트 기록으로 연습 리그에서 플레이할 수 있어요.</p>
        {staleBanner}
        <div className="recovery-actions">
          <button className="btn ghost" disabled>구글 로그인 (준비 중)</button>
          <button className="btn ghost" onClick={onPractice}>연습 리그로 돌아가기</button>
        </div>
      </section>
    );
  }

  if (!data.loggedIn) {
    // 게스트 읽기 전용 미리보기: 실시간 가격·체결 피드·순위를 보여주고 거래만 로그인으로 유도한다.
    return (
      <>
        <section className="panel challenger-cta" aria-label="챌린저 리그 미리보기 안내">
          <h2>챌린저 리그 실시간 미리보기</h2>
          <p className="sub">실제 유저 {data.humanCount ?? 0}명과 봇 {data.botCount ?? 0}명이 같은 시장에서
            거래 중이에요. 아래 가격·체결·순위는 로그인 없이 볼 수 있고, 거래하려면 구글 로그인이 필요해요.
            챌린저 포트폴리오는 연습 리그와 분리돼 별도 시작 포인트 1,000,000점으로 시작해요.</p>
          <div className="recovery-actions">
            <button className="btn" onClick={() => googleLogin(callbackUrl)}>구글 로그인하고 챌린저 거래하기</button>
            <button className="btn ghost" onClick={onPractice}>게스트로 연습 시장 거래하기</button>
          </div>
          {staleBanner}
        </section>
        <section className="panel" aria-label="챌린저 시장 미리보기" style={{ marginTop: 16 }}>
          <h2>챌린저 시장 <span className="sub">(읽기 전용)</span></h2>
          <div className="challenger-cats" role="tablist" aria-label="챌린저 미리보기 카테고리">
            {categories.map((c) => (
              <button key={c.key} role="tab" aria-selected={c.key === catKey}
                className={`btn ghost small${c.key === catKey ? " on" : ""}`}
                onClick={() => setCatKey(c.key)}>{c.name}</button>
            ))}
          </div>
          <div className="ch-rows" role="table" aria-label={`${category.name} 챌린저 미리보기 종목`}>
            <StockRowsHead priceLabel="챌린저 현재가" tradeLabel="거래" />
            {category.stocks.map((raw) => {
              const s = { ...raw, categoryKey: category.key, categoryName: category.name } as Stock;
              return (
                <StockPriceRow key={s.id} s={s} price={price(s)} demand={demand(s)}
                  spark={<ChallengerSpark points={priceHist[s.id] ?? seedChallengerHistory(s, price(s))} />}
                  note="로그인하면 거래 가능" />
              );
            })}
          </div>
        </section>
        <div className="grid" style={{ marginTop: 16 }}>
          <section className="panel" aria-label="챌린저 체결 피드 미리보기">
            <h2><span className="live-dot" aria-hidden="true" /> 챌린저 체결</h2>
            {data.feed.length ? data.feed.slice(0, 10).map((f, i) => (
              <div className="feed-item" key={`${f.at}-${i}`}>
                <span><b>{f.who}</b> <span className="sub">{f.name} · {f.category}</span></span>
                <span className={f.side === "buy" ? "up" : "down"}>
                  {f.side === "buy" ? "매수" : "매도"} {f.qty}주 · {fmt(f.price)}점</span>
              </div>
            )) : <p className="sub">아직 챌린저 체결이 없어요. 봇 거래가 곧 시작돼요.</p>}
          </section>
          <section className="panel" aria-label="챌린저 순위 미리보기">
            <h2>챌린저 순위</h2>
            <p className="sub">같은 시장에서 낸 수익률로 겨뤄요. 전체 51명 순위는 로그인 후 봐요.</p>
            {data.entries.length ? data.entries.slice(0, 5).map((e, i) => (
              <div className="feed-item" key={`${e.name}-${i}`}>
                <span><b>{i + 1}위 {e.name}</b></span>
                <span className={e.profitPct >= 0 ? "up" : "down"}>{pct(e.profitPct)}</span>
              </div>
            )) : <p className="sub">아직 챌린저 순위 기록이 없어요. 첫 거래가 생기면 여기에 표시돼요.</p>}
          </section>
        </div>
      </>
    );
  }

  const me = data.me;
  return (
    <>
      <p className="sub">실제 유저 {data.humanCount ?? 0}명과 봇 {data.botCount ?? 0}명이 같은 시장에서 거래하는
        챌린저 리그예요. 전체 51명을 유지하고, 사람이 한 명 늘 때마다 봇이 한 명씩 빠져요.
        연습 리그 기록과 점수는 반영되지 않아요. 가격은 5초마다 새로 받아요.</p>
      {staleBanner}
      {message && <p className="recovery-message" role="status">{message}</p>}
      {retryRequest && (
        <div className="recovery-actions">
          <button className="btn ghost small" disabled={busy}
            onClick={() => post(retryRequest.url, retryRequest.body, retryRequest.okMessage, true)}>
            같은 요청으로 다시 보내기 (중복 체결 방지)
          </button>
        </div>
      )}
      {authExpired && (
        <div className="recovery-actions">
          <button className="btn" onClick={() => googleLogin(callbackUrl)}>구글 다시 로그인하기</button>
          <button className="btn ghost" onClick={onPractice}>연습 시장으로 가기</button>
        </div>
      )}

      {!me ? (
        <section className="panel" aria-label="챌린저 리그 참가">
          <h2>챌린저 시장 참가</h2>
          <p className="sub">연습 리그와 분리된 챌린저 전용 포트폴리오를 만들어요. 시작 포인트는
            1,000,000점이고, 닉네임은 현재 닉네임 <b>{g.state.nickname}</b>을(를) 써요.
            참가하면 봇 한 명이 빠지고 그 자리에 내가 들어가요.</p>
          <div className="recovery-actions">
            <button className="btn" disabled={busy}
              onClick={() => post("/api/challenger/join", { nickname: g.state.nickname },
                () => "챌린저 리그에 참가했어요. 시작 포인트 1,000,000점으로 거래해 보세요.")}>
              챌린저 리그 참가하기
            </button>
          </div>
        </section>
      ) : (
        <>
          <div className="kpis">
            <div className="kpi"><div className="v">{fmt(me.totalValue)}점</div><div className="l">챌린저 총 자산{myRank >= 0 ? ` · ${myRank + 1}위` : ""}</div></div>
            <div className="kpi"><div className={`v ${me.profitPct >= 0 ? "up" : "down"}`}>{pct(me.profitPct)}</div><div className="l">챌린저 수익률</div></div>
            <div className="kpi"><div className="v">{fmt(me.cash)}점</div><div className="l">챌린저 보유 포인트</div></div>
            <div className="kpi"><div className="v">{fmt(me.dividendDue)}점</div><div className="l">받을 배당 (1위 유지 종목 2%)</div></div>
          </div>
          <p style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
            <button className="btn ghost small" disabled={busy || me.dividendDue <= 0}
              onClick={() => post("/api/challenger/trade", { action: "dividend" },
                (json) => `챌린저 배당 ${fmt(json.due)}점 지급 완료`, true)}>챌린저 배당 받기</button>
            <button className="btn ghost small" disabled={busy}
              onClick={() => post("/api/challenger/join", { nickname: g.state.nickname },
                () => "챌린저 닉네임을 현재 닉네임으로 맞췄어요.")}>닉네임 동기화</button>
          </p>

          <SettlementCard leagueLabel="챌린저 리그" nickname={me.nickname}
            week={data.week ?? weekStart} holdings={me.holdings} priceOf={price}
            totalValue={me.totalValue} profitPct={me.profitPct}
            leagueRank={myRank >= 0 ? myRank + 1 : null} leagueSize={data.entries.length}
            dividendClaimed={me.dividendWeek === (data.week ?? weekStart)} />

          {holdingRows.length === 0 && (
            <section className="panel" aria-label="챌린저 보유 종목 없음" style={{ marginTop: 16 }}>
              <h2>내 챌린저 보유 종목</h2>
              <p className="sub">아직 보유 종목이 없어요. 아래 챌린저 시장에서 다음 주 순위가 오를 브랜드를 골라 매수해 보세요.</p>
              <p><a className="btn ghost small" href="#challenger-market">챌린저 시장으로 이동</a></p>
            </section>
          )}
          {holdingRows.length > 0 && (
            <section className="panel" aria-label="챌린저 보유 종목" style={{ marginTop: 16 }}>
              <h2>내 챌린저 보유 종목</h2>
              {holdingRows.map(({ s, h }) => {
                const p = price(s);
                const profit = (p - h.avg) * h.qty;
                return (
                  <div className="feed-item" key={s.id}>
                    <span><b>{s.name}</b> <span className="sub">{s.categoryName} {s.rank}위 · {h.qty}주 · 평균 {fmt(h.avg)}점</span></span>
                    <span>{fmt(p)}점 <span className={profit >= 0 ? "up" : "down"}>{fmt(profit)}점</span></span>
                  </div>
                );
              })}
            </section>
          )}

          <section className="panel" id="challenger-market" aria-label="챌린저 시장" style={{ marginTop: 16 }}>
            <h2>챌린저 시장</h2>
            <p className="sub">여기서 거래하면 공유 수요에 반영돼 다른 유저와 봇 화면 가격도 움직여요.
              종목 분석은 종목 상세에서 보고, 챌린저 거래는 이 시장에서 해요. 연습 시장 가격·포트폴리오와는 별개예요.</p>
            <div className="challenger-cats" role="tablist" aria-label="챌린저 카테고리">
              {categories.map((c) => (
                <button key={c.key} role="tab" aria-selected={c.key === catKey}
                  className={`btn ghost small${c.key === catKey ? " on" : ""}`}
                  onClick={() => setCatKey(c.key)}>{c.name}</button>
              ))}
            </div>
            <div className="ch-rows" role="table" aria-label={`${category.name} 챌린저 종목`}>
              <StockRowsHead priceLabel="챌린저 현재가" />
              {category.stocks.map((raw) => {
                const s = { ...raw, categoryKey: category.key, categoryName: category.name } as Stock;
                const qty = qtyByStock[s.id] ?? 10;
                return (
                  <StockTradeRow key={s.id} s={s} price={price(s)} demand={demand(s)}
                    cash={me.cash} held={me.holdings[s.id]?.qty || 0} qty={qty} busy={busy}
                    spark={<ChallengerSpark points={priceHist[s.id] ?? seedChallengerHistory(s, price(s))} />}
                    onQty={(n) => setQtyByStock((m) => ({ ...m, [s.id]: n }))}
                    onBuy={() => post("/api/challenger/trade", { stockId: s.id, side: "buy", qty },
                      (json) => `${s.name} ${qty}주 매수 완료 · 체결가 ${fmt(json.price)}점`, true)}
                    onSell={() => post("/api/challenger/trade", { stockId: s.id, side: "sell", qty },
                      (json) => `${s.name} ${qty}주 매도 완료 · 체결가 ${fmt(json.price)}점`, true)} />
                );
              })}
            </div>
          </section>
        </>
      )}

      <ChallengerSeasonHistory history={data.history ?? []} />

      <div className="grid" style={{ marginTop: 16 }}>
        <section className="panel" aria-label="챌린저 체결 피드">
          <h2><span className="live-dot" aria-hidden="true" /> 챌린저 체결</h2>
          {data.feed.length ? data.feed.slice(0, 15).map((f, i) => (
            <div className="feed-item" key={`${f.at}-${i}`}>
              <span><b>{f.who}</b> <span className="sub">{f.name} · {f.category}</span></span>
              <span className={f.side === "buy" ? "up" : "down"}>
                {f.side === "buy" ? "매수" : "매도"} {f.qty}주 · {fmt(f.price)}점</span>
            </div>
          )) : <p className="sub">아직 챌린저 체결이 없어요. 봇 거래가 곧 시작돼요.</p>}
        </section>
        <section className="panel" aria-label="챌린저 순위 요약">
          <h2>챌린저 순위</h2>
          <p className="sub">같은 시장에서 낸 수익률로 겨뤄요. 전체 순위는 아래 표에서 봐요.</p>
          {data.entries.slice(0, 5).map((e, i) => (
            <div className="feed-item" key={`${e.name}-${i}`}>
              <span><b>{i + 1}위 {e.name}</b>{e.me ? " (나)" : ""}</span>
              <span className={e.profitPct >= 0 ? "up" : "down"}>{pct(e.profitPct)}</span>
            </div>
          ))}
        </section>
      </div>

      <LeagueTable rows={data.entries.map((e) => ({
        name: e.name, me: e.me, style: e.style,
        sub: `${e.bot ? "컴퓨터 봇" : e.gradeTitle}${e.fav ? ` · ${e.fav} 선호` : ""}`,
        gradeName: e.gradeName, gradeColor: e.gradeColor, gradeBg: e.gradeBg,
        gradeFrame: e.gradeFrame, score: e.score, profitPct: e.profitPct, totalValue: e.totalValue,
      }))} />
    </>
  );
}

// 게스트 연습 시장 아래에 붙는 챌린저 실시간 미리보기 요약(읽기 전용).
// 전체 미리보기는 챌린저 탭에서, 거래는 구글 로그인 후 가능하다.
export function ChallengerPreview({ catKey, onOpen, callbackUrl = "/" }: {
  catKey: string; onOpen: () => void; callbackUrl?: string;
}) {
  const [data, setData] = useState<Snapshot | null>(null);
  const [failed, setFailed] = useState(false);
  const [retryTick, setRetryTick] = useState(0);
  useEffect(() => {
    let alive = true;
    const load = () => fetchWithTimeout("/api/challenger", { cache: "no-store" })
      .then(async (r) => {
        const j = await r.json().catch(() => null);
        if (!alive) return;
        if (!r.ok || !j || j.mode === "error") { setFailed(true); return; }
        setData(j); setFailed(false);
      })
      .catch(() => { if (alive) setFailed(true); });
    load();
    const t = setInterval(() => { if (!document.hidden) load(); }, 5000);
    return () => { alive = false; clearInterval(t); };
  }, [retryTick]);
  if (!data && failed) {
    return (
      <section className="panel challenger-cta" aria-label="챌린저 리그 미리보기 연결 오류" style={{ marginTop: 16 }}>
        <h2>챌린저 리그 실시간 미리보기</h2>
        <p className="sub">챌린저 서버 응답이 늦거나 연결이 끊겨 미리보기를 불러오지 못했어요.
          연습 시장 거래는 그대로 할 수 있고, 미리보기는 5초마다 자동으로 다시 연결해요.</p>
        <p style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
          <button className="btn ghost" onClick={() => setRetryTick((n) => n + 1)}>미리보기 다시 시도하기</button>
          <button className="btn ghost" onClick={onOpen}>챌린저 탭 열기</button>
        </p>
      </section>
    );
  }
  if (!data || !data.googleLoginEnabled || !data.databaseEnabled || data.loggedIn) return null;
  const category = categories.find((c) => c.key === catKey) ?? categories[0];
  const adj = data.demandAdj ?? {};
  return (
    <section className="panel challenger-cta" aria-label="챌린저 리그 실시간 미리보기" style={{ marginTop: 16 }}>
      <h2><span className="live-dot" aria-hidden="true" /> 챌린저 리그 실시간 미리보기</h2>
      <p className="sub">메인 챌린저 시장에서는 실제 유저 {data.humanCount ?? 0}명과 봇 {data.botCount ?? 0}명이
        같은 시장에서 거래 중이에요. {category.name} 상위 종목 챌린저 가격과 최근 체결, 순위를 로그인 없이 볼 수 있어요.</p>
      <div className="grid">
        <div>
          {category.stocks.slice(0, 5).map((raw) => {
            const s = { ...raw, categoryKey: category.key, categoryName: category.name } as Stock;
            const d = demandOf(s, adj[s.id] || 0);
            return (
              <div className="feed-item" key={s.id}>
                <span><b>{s.rank}위 {s.name}</b></span>
                <span>{fmt(currentPrice(s, adj[s.id] || 0))}점{" "}
                  <span className={d > 0 ? "up" : d < 0 ? "down" : undefined}>{pct(d)}</span></span>
              </div>
            );
          })}
          {data.entries.slice(0, 3).map((e, i) => (
            <div className="feed-item" key={`${e.name}-${i}`}>
              <span className="sub">챌린저 {i + 1}위 {e.name}</span>
              <span className={e.profitPct >= 0 ? "up" : "down"}>{pct(e.profitPct)}</span>
            </div>
          ))}
        </div>
        <div>
          {data.feed.length ? data.feed.slice(0, 5).map((f, i) => (
            <div className="feed-item" key={`${f.at}-${i}`}>
              <span><b>{f.who}</b> <span className="sub">{f.name}</span></span>
              <span className={f.side === "buy" ? "up" : "down"}>
                {f.side === "buy" ? "매수" : "매도"} {f.qty}주 · {fmt(f.price)}점</span>
            </div>
          )) : <p className="sub">아직 챌린저 체결이 없어요.</p>}
        </div>
      </div>
      <p style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
        <button className="btn" onClick={() => googleLogin(callbackUrl)}>구글 로그인하고 챌린저 거래하기</button>
        <button className="btn ghost" onClick={onOpen}>챌린저 시장 전체 미리보기</button>
      </p>
    </section>
  );
}
