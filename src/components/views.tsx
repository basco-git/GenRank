"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { categories, allStocks, stockById, fmt, pct, weekStart, Stock } from "@/lib/market";
import { useGame, seedHistory, Trade } from "./game";

const stockHref = (s: Stock) => `/stock/${s.categoryKey}/${encodeURIComponent(s.slug)}`;

// 숫자 롤링: 값이 바뀌면 부드럽게 굴러감
export function Rolling({ value, digits = 0 }: { value: number; digits?: number }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = from.current, t0 = performance.now(), dur = 600;
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / dur);
      const v = start + (value - start) * (1 - Math.pow(1 - k, 3));
      setShown(v); from.current = v;
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <span className="num">{shown.toLocaleString("ko-KR", { minimumFractionDigits: digits, maximumFractionDigits: digits })}</span>;
}

// 가격이 움직이면 빨강/파랑으로 깜빡이는 가격 표시
export function FlashPrice({ s, suffix = "점" }: { s: Stock; suffix?: string }) {
  const g = useGame();
  const p = g.price(s);
  const dir = g.flash[s.id];
  return (
    <span key={`${p}-${g.tick}`} className={`flash-price${dir ? (dir > 0 ? " flash-up" : " flash-down") : ""}`}>
      {fmt(p)}{suffix}
    </span>
  );
}

export function Spark({ s, w = 72, h = 24 }: { s: Stock; w?: number; h?: number }) {
  const g = useGame();
  const pts = g.history[s.id] || seedHistory(s);
  const min = Math.min(...pts), max = Math.max(...pts), span = Math.max(1, max - min);
  const d = pts.map((v, i) => `${(i / (pts.length - 1)) * w},${h - 3 - ((v - min) / span) * (h - 6)}`).join(" ");
  const up = pts[pts.length - 1] >= pts[0];
  const last = d.split(" ").pop()!.split(",");
  return (
    <svg width={w} height={h} aria-label="실시간 가격 흐름" className="spark">
      <polyline points={d} fill="none" stroke={up ? "#c92a2a" : "#1c5fd6"} strokeWidth="2" />
      <circle cx={last[0]} cy={last[1]} r="2.5" fill={up ? "#c92a2a" : "#1c5fd6"} className="spark-dot" />
    </svg>
  );
}

function rankDelta(s: Stock) {
  if (s.previousRank == null) return <span className="flat">신규</span>;
  const d = s.previousRank - s.rank;
  if (d > 0) return <span className="up">▲{d}</span>;
  if (d < 0) return <span className="down">▼{-d}</span>;
  return <span className="flat">-</span>;
}

export function FeedList({ items, limit = 12 }: { items: Trade[]; limit?: number }) {
  if (!items.length) return <p className="sub">아직 체결이 없어요.</p>;
  return (
    <div>
      {items.slice(0, limit).map((t, i) => (
        <div className={`feed-item${i === 0 ? " feed-new" : ""}`} key={t.id}>
          <span><b>{t.who}</b> · {t.name} <span className="sub">{t.category}</span></span>
          <span className={t.side === "buy" ? "up" : "down"}>{t.side === "buy" ? "매수" : "매도"} {t.qty}주 · {fmt(t.price)}점</span>
        </div>
      ))}
    </div>
  );
}

function IndexBar() {
  const g = useGame();
  const upCount = allStocks.filter((s) => g.demand(s) > 0).length;
  const downCount = allStocks.filter((s) => g.demand(s) < 0).length;
  return (
    <div className="index-bar" aria-label="랭크장 지수">
      <span className="index-name">랭크장 지수</span>
      <span className="index-value"><Rolling value={g.index} digits={1} /></span>
      <span className={g.indexDelta >= 0 ? "up" : "down"}>
        {g.indexDelta >= 0 ? "▲" : "▼"} {Math.abs(g.indexDelta).toFixed(2)}%p
      </span>
      <span className="index-meta">상승 <b className="up">{upCount}</b> · 하락 <b className="down">{downCount}</b> · 전체 {allStocks.length}종목</span>
      <span className="live-dot" aria-hidden="true" /> <span className="index-meta">실시간 체결 중</span>
    </div>
  );
}

export function MarketView({ catKey }: { catKey: string }) {
  const g = useGame();
  const router = useRouter();
  const [q, setQ] = useState("");
  const cat = categories.find((c) => c.key === catKey) || categories[0];
  const stocks = (cat.stocks.map((s) => stockById.get(s.id)!) as Stock[])
    .filter((s) => !q || s.name.toLowerCase().includes(q.toLowerCase()));
  const alerts = allStocks.filter((s) => Math.abs(g.demand(s)) >= 9)
    .sort((a, b) => Math.abs(g.demand(b)) - Math.abs(g.demand(a))).slice(0, 5);
  return (
    <>
      <IndexBar />
      <div className="tabs" role="tablist" aria-label="카테고리">
        {categories.map((c) => (
          <Link key={c.key} href={`/?cat=${c.key}`} className={c.key === cat.key ? "on" : ""}>{c.name}</Link>
        ))}
      </div>
      {alerts.length > 0 && (
        <div className="alert">
          <b>급등·급락 알림</b> · {alerts.map((s) => (
            <span key={s.id}><Link href={stockHref(s)}><b>{s.name}</b></Link>{" "}
              <span className={g.demand(s) > 0 ? "up" : "down"}>{pct(g.demand(s))}</span>{"  "}</span>
          ))}
          <div className="sub">수요 변동이 기준가 대비 ±9%를 넘은 종목이에요. 수요 변동 상한은 ±20%예요.</div>
        </div>
      )}
      <div className="grid">
        <section>
          <input className="search" placeholder={`${cat.name} 종목 검색`} value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="table-wrap">
          <table className="stocks">
            <thead><tr><th>순위</th><th style={{ textAlign: "left" }}>종목</th><th>실시간 흐름</th><th>현재가</th><th>수요 변동</th><th>점수</th></tr></thead>
            <tbody>
              {stocks.map((s) => {
                const d = g.demand(s);
                const hot = Math.abs(d) >= 9;
                return (
                <tr key={s.id} className={`row-link${hot ? " row-hot" : ""}${g.flash[s.id] ? (g.flash[s.id] > 0 ? " row-flash-up" : " row-flash-down") : ""}`}
                  onClick={() => router.push(stockHref(s))} tabIndex={0} role="link" aria-label={`${s.name} 종목 상세`}
                  onKeyDown={(e) => { if (e.key === "Enter") router.push(stockHref(s)); }}>
                  <td className="rank">{s.rank}<div className="sub">{rankDelta(s)}</div></td>
                  <td style={{ textAlign: "left" }}>
                    <span className="name">{s.name}</span>
                    {hot && <span className={`badge ${d > 0 ? "badge-up" : "badge-down"}`}>{d > 0 ? "급등" : "급락"}</span>}
                    <div className="sub">AI 합의 {s.consensusCount}/6 · 언급률 {s.mentionRate}%</div>
                  </td>
                  <td><Spark s={s} /></td>
                  <td><b><FlashPrice s={s} /></b><div className="sub">기준가 {fmt(s.basePrice)}점</div></td>
                  <td><span className={`badge ${d > 0 ? "badge-up" : d < 0 ? "badge-down" : "badge-flat"}`}>{pct(d)}</span></td>
                  <td>{s.score}</td>
                </tr>
                );
              })}
              {!stocks.length && <tr><td colSpan={6} style={{ textAlign: "center" }}>검색 결과가 없어요.</td></tr>}
            </tbody>
          </table>
          </div>
          <p className="meta-line">
            측정 주 {cat.weekStart} · 전체 {cat.total}개 브랜드 중 상위 20개 상장 ·{" "}
            <a href={cat.genrankUrl} target="_blank" rel="noreferrer">GenRank.com 원본 순위 보기</a> · 출처: GenRank.com
          </p>
        </section>
        <aside>
          <div className="panel">
            <h2>내 자산</h2>
            <div className="kpi" style={{ border: "none", padding: 0 }}>
              <div className="v"><Rolling value={g.totalValue} />점</div>
              <div className="l">수익률 <span className={g.profitPct >= 0 ? "up" : "down"}>{pct(g.profitPct)}</span> · 보유 포인트 {fmt(g.state.cash)}점</div>
            </div>
            <p><Link className="btn ghost" href="/portfolio">포트폴리오 보기</Link></p>
          </div>
          <div className="panel">
            <h2><span className="live-dot" aria-hidden="true" /> 실시간 체결</h2>
            <FeedList items={g.feed} limit={10} />
            <p><Link href="/feed">체결 피드 전체 보기 →</Link></p>
          </div>
        </aside>
      </div>
    </>
  );
}

function TradePanel({ s }: { s: Stock }) {
  const g = useGame();
  const [qty, setQty] = useState(10);
  const h = g.state.holdings[s.id];
  const price = g.price(s);
  const amount = price * qty;
  const cash = g.state.cash;
  const afterBuy = cash - amount;
  const afterSell = cash + amount;
  const cantBuy = amount > cash;
  const cantSell = !h || qty > h.qty;
  const maxBuy = Math.floor(cash / price);
  return (
    <div className="panel">
      <h2>주문</h2>
      <p style={{ fontSize: 28, fontWeight: 900, margin: "4px 0" }}><FlashPrice s={s} />{" "}
        <span className={g.demand(s) >= 0 ? "up" : "down"} style={{ fontSize: 16 }}>{pct(g.demand(s))}</span></p>
      <p className="sub">기준가 {fmt(s.basePrice)}점 (순위 기반) · 수요 변동 {pct(g.demand(s))} (상한 ±20%)</p>
      <div className="points-box">
        <div><span>현재 보유 포인트</span><b>{fmt(cash)}점</b></div>
        <div><span>주문 금액 ({qty}주 × {fmt(price)}점)</span><b>{fmt(amount)}점</b></div>
        <div><span>매수 후 잔여 포인트</span><b className={cantBuy ? "down" : undefined}>{fmt(afterBuy)}점</b></div>
        {h && <div><span>매도 후 포인트 (보유 {h.qty}주 · 평균 {fmt(h.avg)}점)</span><b>{fmt(afterSell)}점</b></div>}
      </div>
      {cantBuy && <p className="warn">포인트가 부족해요. 최대 {fmt(maxBuy)}주까지 매수할 수 있어요.</p>}
      {h && qty > h.qty && <p className="warn">보유 수량({h.qty}주)보다 많이 팔 수 없어요.</p>}
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <input className="qty" type="number" min={1} value={qty} onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))} aria-label="수량" />
        <span>주</span>
        <button className="btn ghost small" onClick={() => setQty(Math.max(1, Math.floor(maxBuy / 2)))}>절반</button>
        <button className="btn ghost small" onClick={() => setQty(Math.max(1, maxBuy))}>최대</button>
      </div>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginTop: 10 }}>
        <button className="btn buy" onClick={() => g.buy(s, qty)} disabled={cantBuy}>매수</button>
        <button className="btn sell" onClick={() => g.sell(s, qty)} disabled={cantSell}>매도</button>
        <button className="btn ghost" onClick={() => g.toggleWatch(s.id)}>
          {g.state.watch.includes(s.id) ? "관심 해제" : "관심 종목"}
        </button>
      </div>
    </div>
  );
}

// 호가창: 현재가 위아래 잔량을 시뮬레이션으로 표시, 틱마다 갱신
function OrderBook({ s }: { s: Stock }) {
  const g = useGame();
  const price = g.price(s);
  const levels = useMemo(() => {
    let seed = 0; for (const ch of s.id) seed = (seed * 31 + ch.charCodeAt(0)) % 9973;
    seed += g.tick * 7919;
    const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    const step = Math.max(1, Math.round(price * 0.002));
    const asks = [5, 4, 3, 2, 1].map((i) => ({ price: price + step * i, qty: 5 + Math.floor(rnd() * 180) }));
    const bids = [1, 2, 3, 4, 5].map((i) => ({ price: price - step * i, qty: 5 + Math.floor(rnd() * 180) }));
    return { asks, bids, max: Math.max(...asks.map((a) => a.qty), ...bids.map((b) => b.qty)) };
  }, [s.id, price, g.tick]);
  const row = (l: { price: number; qty: number }, side: "ask" | "bid") => (
    <div className="book-row" key={`${side}-${l.price}`}>
      <span className="book-bar" style={{ width: `${(l.qty / levels.max) * 100}%`, background: side === "ask" ? "#ffe3e3" : "#dbe9ff" }} />
      <span className={side === "ask" ? "down" : "up"}>{fmt(l.price)}점</span>
      <span>{l.qty}주</span>
    </div>
  );
  return (
    <div className="panel">
      <h2>호가 잔량</h2>
      {levels.asks.map((l) => row(l, "ask"))}
      <div className="book-now">현재가 <b><FlashPrice s={s} /></b></div>
      {levels.bids.map((l) => row(l, "bid"))}
      <p className="sub">호가 잔량은 시장 시뮬레이션 기준이에요.</p>
    </div>
  );
}

function LiveChart({ s }: { s: Stock }) {
  const g = useGame();
  const pts = g.history[s.id] || seedHistory(s);
  const W = 640, H = 200, pad = 34;
  const min = Math.min(...pts), max = Math.max(...pts), span = Math.max(1, max - min);
  const xy = pts.map((v, i) => [(i / (pts.length - 1)) * (W - pad * 2) + pad, 16 + (1 - (v - min) / span) * (H - 52)] as const);
  const line = xy.map(([x, y]) => `${x},${y}`).join(" ");
  const area = `${pad},${H - 36} ${line} ${W - pad},${H - 36}`;
  const up = pts[pts.length - 1] >= pts[0];
  const color = up ? "#c92a2a" : "#1c5fd6";
  const [lx, ly] = xy[xy.length - 1];
  return (
    <div className="panel">
      <h2><span className="live-dot" aria-hidden="true" /> 실시간 가격</h2>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%" }} role="img" aria-label={`${s.name} 실시간 가격 그래프`}>
        <polygon points={area} fill={color} opacity="0.08" />
        <polyline points={line} fill="none" stroke={color} strokeWidth="2.5" className="chart-line" />
        <circle cx={lx} cy={ly} r="4.5" fill={color} className="spark-dot" />
        <text x={pad} y={14} fontSize="12" fill="#6b6f76">최고 {fmt(max)}점</text>
        <text x={pad} y={H - 8} fontSize="12" fill="#6b6f76">최저 {fmt(min)}점</text>
        <text x={W - pad} y={14} textAnchor="end" fontSize="13" fontWeight="800" fill={color}>{fmt(pts[pts.length - 1])}점</text>
      </svg>
      <p className="sub">체결이 발생할 때마다 가격이 움직여요. 기준가는 주간 순위 발표 때 재평가돼요.</p>
    </div>
  );
}

export function StockView({ s }: { s: Stock }) {
  const g = useGame();
  const hist = s.history.slice(-10);
  const maxRank = Math.max(...hist.map((h) => h.rank), s.rank, 1);
  const W = 640, H = 180;
  const points = hist.map((h, i) => `${hist.length < 2 ? W / 2 : (i / (hist.length - 1)) * (W - 40) + 20},${20 + ((h.rank - 1) / Math.max(1, maxRank - 1)) * (H - 50)}`).join(" ");
  const undervalued = s.momentum > 0 && g.demand(s) < 0;
  const myFeed = g.feed.filter((t) => t.stockId === s.id);
  return (
    <>
      <p className="meta-line"><Link href={`/?cat=${s.categoryKey}`}>← {s.categoryName} 시장</Link></p>
      <h1 style={{ fontSize: 36, margin: "6px 0 4px", letterSpacing: -1 }}>{s.name} <span className="sub" style={{ fontSize: 16 }}>{s.categoryName} {s.rank}위 {rankDelta(s)}</span></h1>
      <p className="meta-line">측정 주 {weekStart} · GenRank 점수 {s.score} ·{" "}
        <a href={`https://www.genrank.com/ko-kr/c/${s.categoryKey}`} target="_blank" rel="noreferrer">GenRank.com 원본 보기</a> · 출처: GenRank.com</p>
      <div className="grid" style={{ marginTop: 16 }}>
        <section>
          <LiveChart s={s} />
          <div className="panel">
            <h2>순위 추세 (주차별)</h2>
            {hist.length >= 2 ? (
              <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%" }} role="img" aria-label={`${s.name} 순위 추세 그래프`}>
                <polyline points={points} fill="none" stroke="#0d5c46" strokeWidth="3" />
                {hist.map((h, i) => {
                  const x = (i / (hist.length - 1)) * (W - 40) + 20;
                  const y = 20 + ((h.rank - 1) / Math.max(1, maxRank - 1)) * (H - 50);
                  return <g key={h.week}><circle cx={x} cy={y} r="4" fill="#17181c" />
                    <text x={x} y={y - 10} textAnchor="middle" fontSize="13" fontWeight="700">{h.rank}위</text>
                    <text x={x} y={H - 6} textAnchor="middle" fontSize="11" fill="#6b6f76">{h.week.slice(5)}</text></g>;
                })}
              </svg>
            ) : <p className="sub">추세 데이터가 아직 부족해요.</p>}
          </div>
          <div className="panel">
            <h2>AI 합의도 — 서비스별 언급</h2>
            <p className="sub">AI 서비스 6곳 중 {s.consensusCount}곳이 언급 · 전체 언급률 {s.mentionRate}% (최근 4주)</p>
            {s.cells.map((c) => (
              <div className="bar-row" key={c.surface}>
                <span>{c.surface}</span>
                <span className="bar"><i style={{ width: `${c.trials ? (c.mentions / c.trials) * 100 : 0}%` }} /></span>
                <span>{c.mentions}/{c.trials}회</span>
              </div>
            ))}
          </div>
          <div className="panel">
            <h2>종목 분석</h2>
            <table className="stocks"><tbody>
              <tr><td style={{ textAlign: "left" }}>모멘텀 (최근 순위 변화)</td><td className={s.momentum > 0 ? "up" : s.momentum < 0 ? "down" : "flat"}>{s.momentum > 0 ? `▲${s.momentum}` : s.momentum < 0 ? `▼${-s.momentum}` : "보합"}</td></tr>
              <tr><td style={{ textAlign: "left" }}>변동성 (주당 평균 순위 변동)</td><td>{s.volatility}계단</td></tr>
              <tr><td style={{ textAlign: "left" }}>위 종목과 점수 격차</td><td>{s.gapAbove == null ? "1위" : `${s.gapAbove}점`}</td></tr>
              <tr><td style={{ textAlign: "left" }}>아래 종목과 점수 격차</td><td>{s.gapBelow == null ? "-" : `${s.gapBelow}점`}</td></tr>
              <tr><td style={{ textAlign: "left" }}>저평가 신호</td><td>{undervalued ? <span className="up">순위 상승 중인데 수요는 하락 — 저평가 구간</span> : "해당 없음"}</td></tr>
            </tbody></table>
          </div>
        </section>
        <aside>
          <TradePanel s={s} />
          <OrderBook s={s} />
          <div className="panel">
            <h2>시장 심리 (일간)</h2>
            <div className="bar-row"><span>매수 비율</span><span className="bar"><i style={{ width: `${s.buyRatio}%`, background: "#c92a2a" }} /></span><span>{s.buyRatio}%</span></div>
            <p className="sub">보유자 {fmt(s.holders + (g.state.holdings[s.id] ? 1 : 0))}명 · 관심 종목 등록 {fmt(s.watchers + (g.state.watch.includes(s.id) ? 1 : 0))}명</p>
            <p className="sub">시장 심리는 게임 참여자 데이터 기준이에요.</p>
          </div>
          <div className="panel"><h2><span className="live-dot" aria-hidden="true" /> 이 종목 체결</h2>
            {myFeed.length ? <FeedList items={myFeed} limit={8} /> : <p className="sub">아직 이 종목 체결이 없어요. 시장 전체 체결은 계속 흘러가고 있어요.</p>}
          </div>
        </aside>
      </div>
    </>
  );
}

export function PortfolioView() {
  const g = useGame();
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rows = Object.entries(g.state.holdings).map(([id, h]) => {
    const s = stockById.get(id)!; const p = g.price(s);
    return { s, h, p, value: p * h.qty, profit: (p - h.avg) * h.qty, pctv: ((p - h.avg) / h.avg) * 100 };
  }).sort((a, b) => b.value - a.value);

  const shareCard = () => {
    const c = canvasRef.current; if (!c) return;
    const x = c.getContext("2d")!;
    x.fillStyle = "#17181c"; x.fillRect(0, 0, 800, 450);
    x.fillStyle = "#f3efe2"; x.font = "900 44px sans-serif"; x.fillText("랭크장 Ranking Stock", 48, 80);
    x.font = "700 30px sans-serif"; x.fillText(`총 자산 ${fmt(g.totalValue)}점`, 48, 150);
    x.fillStyle = g.profitPct >= 0 ? "#ff8787" : "#74c0fc";
    x.font = "900 54px sans-serif"; x.fillText(pct(g.profitPct), 48, 220);
    x.fillStyle = "#f3efe2"; x.font = "24px sans-serif";
    rows.slice(0, 4).forEach((r, i) => x.fillText(`${r.s.name} ${r.h.qty}주 · ${pct(r.pctv)}`, 48, 290 + i * 38));
    x.font = "20px sans-serif"; x.fillStyle = "#adb5bd";
    x.fillText("AI 추천 순위를 사고파는 모의투자 게임 · 출처: GenRank.com", 48, 420);
    c.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], "rankjang-portfolio.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: "랭크장 포트폴리오" }); return; } catch {} }
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
    });
  };

  return (
    <>
      <h1 style={{ letterSpacing: -1 }}>내 포트폴리오</h1>
      <div className="kpis">
        <div className="kpi"><div className="v"><Rolling value={g.totalValue} />점</div><div className="l">총 자산</div></div>
        <div className="kpi"><div className={`v ${g.profitPct >= 0 ? "up" : "down"}`}>{pct(g.profitPct)}</div><div className="l">수익률 (시작 100만 점)</div></div>
        <div className="kpi"><div className="v">{fmt(g.state.cash)}점</div><div className="l">보유 포인트</div></div>
        <div className="kpi"><div className="v">{fmt(g.dividendDue)}점</div><div className="l">받을 배당 (1위 유지 종목 2%)</div></div>
      </div>
      <p style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button className="btn" onClick={g.claimDividend} disabled={g.dividendDue <= 0}>배당 받기</button>
        <button className="btn ghost" onClick={shareCard}>포트폴리오 공유 카드 만들기</button>
        <Link className="btn ghost" href="/">시장으로 가기</Link>
      </p>
      <canvas ref={canvasRef} width={800} height={450} style={{ display: "none" }} />
      {rows.length ? (
        <div className="table-wrap">
        <table className="stocks">
          <thead><tr><th style={{ textAlign: "left" }}>종목</th><th>흐름</th><th>보유</th><th>평균 단가</th><th>현재가</th><th>평가액</th><th>손익</th></tr></thead>
          <tbody>{rows.map(({ s, h, value, profit, pctv }) => (
            <tr key={s.id} className="row-link" onClick={() => router.push(stockHref(s))} tabIndex={0} role="link"
              onKeyDown={(e) => { if (e.key === "Enter") router.push(stockHref(s)); }}>
              <td style={{ textAlign: "left" }}><span className="name">{s.name}</span>
                <div className="sub">{s.categoryName} {s.rank}위</div></td>
              <td><Spark s={s} w={56} h={20} /></td>
              <td>{h.qty}주</td><td>{fmt(h.avg)}점</td><td><FlashPrice s={s} /></td><td>{fmt(value)}점</td>
              <td className={profit >= 0 ? "up" : "down"}>{fmt(profit)}점 ({pct(pctv)})</td>
            </tr>))}</tbody>
        </table>
        </div>
      ) : <div className="panel"><p>아직 보유 종목이 없어요. 시장에서 다음 주 순위가 오를 브랜드를 골라 매수해 보세요.</p>
        <Link className="btn" href="/">시장 보기</Link></div>}
      {g.state.watch.length > 0 && (
        <div className="panel" style={{ marginTop: 16 }}><h2>관심 종목</h2>
          {g.state.watch.map((id) => { const s = stockById.get(id); return s ? (
            <div className="feed-item" key={id}>
              <Link href={stockHref(s)}><b>{s.name}</b> <span className="sub">{s.categoryName} {s.rank}위</span></Link>
              <span><FlashPrice s={s} /> <span className={g.demand(s) >= 0 ? "up" : "down"}>{pct(g.demand(s))}</span></span>
            </div>) : null; })}
        </div>
      )}
      <div className="panel" style={{ marginTop: 16 }}><h2>내 체결 내역</h2><FeedList items={g.state.myTrades} limit={20} /></div>
    </>
  );
}

const LEAGUE = [
  ["순위헌터", 18.4], ["개미왕김철수", 15.2], ["역전의명수", 12.7], ["저평가줍줍", 9.8],
  ["차트보는고양이", 7.1], ["다음주1위", 4.6], ["존버는승리", 2.3], ["랭킹개미", 0.8],
  ["물타기전문", -1.9], ["손절장인", -4.4], ["새벽개미", -7.2],
] as const;

export function LeagueView() {
  const g = useGame();
  const rows = [...LEAGUE.map(([name, r]) => ({ name, r, me: false })), { name: "나", r: Math.round(g.profitPct * 10) / 10, me: true }]
    .sort((a, b) => b.r - a.r);
  return (
    <>
      <h1 style={{ letterSpacing: -1 }}>리그</h1>
      <p className="sub">이번 주 시즌 수익률 순위예요. 주간 순위 발표가 정산 시점이에요. 다른 참여자는 시뮬레이션 참여자예요.</p>
      <div className="table-wrap">
      <table className="stocks">
        <thead><tr><th>순위</th><th style={{ textAlign: "left" }}>참여자</th><th>수익률</th><th>평가 자산</th></tr></thead>
        <tbody>{rows.map((r, i) => (
          <tr key={r.name} style={r.me ? { background: "#fff3bf", fontWeight: 800 } : undefined}>
            <td className="rank">{i + 1}</td>
            <td style={{ textAlign: "left" }}>{r.name}{r.me ? " (나)" : ""}</td>
            <td className={r.r >= 0 ? "up" : "down"}>{pct(r.r)}</td>
            <td>{fmt(1_000_000 * (1 + r.r / 100))}점</td>
          </tr>))}</tbody>
      </table>
      </div>
      <p className="meta-line">친구 초대 링크 공유는 다음 단계에서 연결돼요. 지금은 내 수익률이 리그에 바로 반영돼요.</p>
    </>
  );
}

export function FeedView() {
  const g = useGame();
  const [onlyMine, setOnlyMine] = useState(false);
  const items = useMemo(() => (onlyMine ? g.state.myTrades : g.feed), [onlyMine, g.feed, g.state.myTrades]);
  return (
    <>
      <h1 style={{ letterSpacing: -1 }}>체결 피드</h1>
      <p style={{ display: "flex", gap: 8 }}>
        <button className={`btn ${onlyMine ? "ghost" : ""}`} onClick={() => setOnlyMine(false)}>전체 체결</button>
        <button className={`btn ${onlyMine ? "" : "ghost"}`} onClick={() => setOnlyMine(true)}>내 체결</button>
      </p>
      <div className="panel"><FeedList items={items} limit={60} /></div>
      <p className="sub">다른 참여자의 체결은 시장 시뮬레이션이에요. 내 매매는 실제 포트폴리오에 반영돼요.</p>
    </>
  );
}
