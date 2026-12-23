"use client";
// 챌린저 리그 전용 시장 화면.
// 연습 리그와 분리된 서버 포트폴리오로, 로그인 유저와 봇이 같은 시장에서 거래한다.
// 5초 폴링으로 공유 수요·다른 유저 체결·순위를 받아 가격에 반영한다.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { categories, stockById, currentPrice, demandOf, fmt, pct, Stock } from "@/lib/market";
import { useGame } from "./game";
import { QtyStepper } from "./qty-stepper";

type Entry = {
  name: string; bot: boolean; me: boolean; style: string; fav: string;
  profitPct: number; totalValue: number; gradeName: string; gradeTitle: string;
  gradeColor: string; gradeBg: string; gradeFrame: string; score: number;
};
type FeedItem = { who: string; isBot: boolean; stockId: string; name: string; category: string;
  side: "buy" | "sell"; qty: number; price: number; at: number };
type Snapshot = {
  mode: string; week?: string; googleLoginEnabled?: boolean; databaseEnabled?: boolean;
  loggedIn?: boolean; humanCount?: number; botCount?: number;
  demandAdj: Record<string, number>; entries: Entry[]; feed: FeedItem[];
  me: null | { nickname: string; cash: number; holdings: Record<string, { qty: number; avg: number }>;
    tradesCount: number; dividendClaims: number; totalValue: number; profitPct: number; dividendDue: number };
};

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

export function ChallengerPanel({ onPractice, initialCatKey, callbackUrl = "/league" }: {
  onPractice: () => void; initialCatKey?: string; callbackUrl?: string;
}) {
  const g = useGame();
  const [data, setData] = useState<Snapshot | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [catKey, setCatKey] = useState(initialCatKey && categories.some((c) => c.key === initialCatKey) ? initialCatKey : categories[1]?.key ?? categories[0].key);
  const [qtyByStock, setQtyByStock] = useState<Record<string, number>>({});
  const [priceHist, setPriceHist] = useState<Record<string, number[]>>({});
  const alive = useRef(true);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/challenger", { cache: "no-store" });
      const json = await res.json();
      if (alive.current) setData(json);
    } catch {
      if (alive.current) setMessage("챌린저 시장을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.");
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

  const post = async (url: string, body: unknown, okMessage: (json: any) => string) => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify(body) });
      const json = await res.json().catch(() => ({}));
      if (json.ok) { setData(json); setMessage(okMessage(json)); }
      else setMessage(json.message || "처리에 실패했어요.");
    } catch { setMessage("네트워크 오류예요. 잠시 후 다시 시도해 주세요."); }
    setBusy(false);
  };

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

  if (!data) return <section className="panel"><h2>챌린저 리그</h2><p className="sub">챌린저 시장을 불러오는 중이에요…</p></section>;

  if (!data.googleLoginEnabled || !data.databaseEnabled) {
    return (
      <section className="panel" aria-label="챌린저 리그 준비 중">
        <h2>챌린저 리그</h2>
        <p className="sub">사람끼리 같은 시장에서 겨루는 챌린저 리그는 구글 로그인 연결을 준비 중이에요. 지금은 게스트 기록으로 연습 리그에서 플레이할 수 있어요.</p>
        <div className="recovery-actions">
          <button className="btn ghost" disabled>구글 로그인 (준비 중)</button>
          <button className="btn ghost" onClick={onPractice}>연습 리그로 돌아가기</button>
        </div>
      </section>
    );
  }

  if (!data.loggedIn) {
    return (
      <section className="panel" aria-label="챌린저 리그 로그인">
        <h2>챌린저 리그</h2>
        <p className="sub">챌린저 리그는 연습 리그 점수를 반영하는 순위표가 아니에요. 로그인한 유저와 봇이
          같은 서버 시장에서 거래하고, 그 거래가 가격 수요에 반영돼요. 포트폴리오도 연습 리그와 분리돼
          별도 시작 포인트 1,000,000점으로 시작해요. 사람이 적을 때는 봇이 빈자리를 채워 전체 51명을
          유지하고, 사람이 한 명 늘 때마다 봇이 한 명씩 빠져요.</p>
        <div className="recovery-actions">
          <button className="btn" onClick={() => googleLogin(callbackUrl)}>구글 로그인하고 참여하기</button>
          <button className="btn ghost" onClick={onPractice}>게스트로 연습 리그 하기</button>
        </div>
      </section>
    );
  }

  const me = data.me;
  return (
    <>
      <p className="sub">실제 유저 {data.humanCount ?? 0}명과 봇 {data.botCount ?? 0}명이 같은 시장에서 거래하는
        챌린저 리그예요. 전체 51명을 유지하고, 사람이 한 명 늘 때마다 봇이 한 명씩 빠져요.
        연습 리그 기록과 점수는 반영되지 않아요. 가격은 5초마다 새로 받아요.</p>
      {message && <p className="recovery-message" role="status">{message}</p>}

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
                (json) => `챌린저 배당 ${fmt(json.due)}점 지급 완료`)}>챌린저 배당 받기</button>
            <button className="btn ghost small" disabled={busy}
              onClick={() => post("/api/challenger/join", { nickname: g.state.nickname },
                () => "챌린저 닉네임을 현재 닉네임으로 맞췄어요.")}>닉네임 동기화</button>
          </p>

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

          <section className="panel" aria-label="챌린저 시장" style={{ marginTop: 16 }}>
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
              <div className="ch-row ch-head" role="row">
                <span>순위</span><span className="ch-name">종목</span><span>흐름</span>
                <span className="ch-price">챌린저 현재가</span><span className="ch-demand">수요</span><span className="ch-trade-cell">거래</span>
              </div>
              {category.stocks.map((raw) => {
                const s = { ...raw, categoryKey: category.key, categoryName: category.name } as Stock;
                const p = price(s), d = demand(s);
                const held = me.holdings[s.id]?.qty || 0;
                const qty = qtyByStock[s.id] ?? 10;
                const amount = p * qty;
                const afterBuy = me.cash - amount;
                const afterSell = me.cash + amount;
                const cantBuy = amount > me.cash;
                const maxBuy = Math.floor(me.cash / p);
                return (
                  <div className="ch-row" role="row" key={s.id}>
                    <span className="rank ch-rank">{s.rank}</span>
                    <span className="ch-name">
                      <Link href={`/stock/${s.categoryKey}/${encodeURIComponent(s.slug)}`}><b>{s.name}</b></Link>
                      <span className="sub">{held ? `보유 ${held}주` : `기준가 ${fmt(s.basePrice)}점`}</span>
                    </span>
                    <span className="ch-spark-cell"><ChallengerSpark points={priceHist[s.id] ?? seedChallengerHistory(s, p)} /></span>
                    <span className="ch-price">{fmt(p)}점</span>
                    <span className="ch-demand"><span className={`badge ${d > 0 ? "badge-up" : d < 0 ? "badge-down" : "badge-flat"}`}>{pct(d)}</span></span>
                    <span className="ch-trade-cell">
                      <span className="challenger-trade">
                        <QtyStepper qty={qty} max={100000} label={`${s.name} 수량`}
                          onChange={(n) => setQtyByStock((m) => ({ ...m, [s.id]: n }))} />
                        <span className="ch-points" aria-label={`${s.name} 주문 포인트 정보`}>
                          <span>현재 보유 포인트<b>{fmt(me.cash)}점</b></span>
                          <span>구매가격 · 주문 금액 ({qty}주 × {fmt(p)}점)<b>{fmt(amount)}점</b></span>
                          <span>매수 후 잔여 포인트<b className={cantBuy ? "down" : undefined}>{fmt(afterBuy)}점</b></span>
                          <span>매도 후 포인트 (보유 {held}주)<b>{fmt(afterSell)}점</b></span>
                        </span>
                        {cantBuy && <span className="warn ch-warn">포인트가 {fmt(amount - me.cash)}점 부족해요. 최대 {fmt(maxBuy)}주까지 매수할 수 있어요.</span>}
                        {held > 0 && qty > held && <span className="warn ch-warn">보유 수량({held}주)보다 많이 팔 수 없어요.</span>}
                        <span className="challenger-trade-btns">
                        <button className="btn small" disabled={busy || cantBuy}
                          onClick={() => post("/api/challenger/trade", { stockId: s.id, side: "buy", qty },
                            (json) => `${s.name} ${qty}주 매수 완료 · 체결가 ${fmt(json.price)}점`)}>매수</button>
                        <button className="btn ghost small" disabled={busy || held < qty}
                          onClick={() => post("/api/challenger/trade", { stockId: s.id, side: "sell", qty },
                            (json) => `${s.name} ${qty}주 매도 완료 · 체결가 ${fmt(json.price)}점`)}>매도</button>
                        </span>
                      </span>
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}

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

      <div className="table-wrap league-wrap" style={{ marginTop: 16 }}>
        <table className="stocks league-table">
          <colgroup><col className="col-rank" /><col /><col className="col-style" /><col className="col-grade" /><col className="col-profit" /><col className="col-value" /></colgroup>
          <thead><tr><th>순위</th><th style={{ textAlign: "left" }}>참여자</th><th>성향</th><th>등급</th><th>수익률</th><th>평가 자산</th></tr></thead>
          <tbody>{data.entries.map((e, i) => (
            <tr key={`${e.name}-${i}`} className={e.me ? "league-me" : undefined}
              style={e.me ? { background: e.gradeBg, fontWeight: 800, boxShadow: `inset 5px 0 0 ${e.gradeFrame}` } : undefined}>
              <td className="rank">{i + 1}</td>
              <td className="league-name">{e.name}{e.me ? " (나)" : ""}
                <div className="sub">{e.bot ? "컴퓨터 봇" : e.gradeTitle}{e.fav ? ` · ${e.fav} 선호` : ""}</div></td>
              <td className="league-style">{e.style || "-"}</td>
              <td><span className="grade-badge compact" style={{ color: e.gradeColor, background: e.gradeBg, borderColor: e.gradeColor }}>
                {e.gradeName} {e.score}점</span></td>
              <td className={e.profitPct >= 0 ? "up" : "down"}>{pct(e.profitPct)}</td>
              <td className="league-value">{fmt(e.totalValue)}점</td>
            </tr>))}</tbody>
        </table>
      </div>
    </>
  );
}
