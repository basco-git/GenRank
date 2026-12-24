"use client";
import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Group, Product } from "@/lib/data";
import { activeKeys, decodeWeights, encodeWeights, rerank, tippingPoint, type Weights } from "@/lib/engine.mjs";
import { genrankCategory, genrankEntity, genrankQuestion, productPath, shoppingUrl } from "@/lib/site";
import { LINES } from "@/lib/lines";
import { SourceNote, useLiveGroup } from "./live-group";
import { togglePick, usePicks } from "./picks-store";
import { Stage } from "./stage";

const LEVELS = ["조금", "보통", "많이"];
const SHOWN = 6;
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

// 줄이 자리를 옮길 때 이전 위치에서 새 위치로 미끄러지게 한다.
function useSlide(order: string) {
  const ref = useRef<HTMLOListElement>(null);
  const before = useRef(new Map<string, number>());
  useIsoLayoutEffect(() => {
    const list = ref.current;
    if (!list) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const now = new Map<string, number>();
    for (const el of Array.from(list.children) as HTMLElement[]) {
      const id = el.dataset.id!;
      now.set(id, el.offsetTop);
      const old = before.current.get(id);
      if (calm || !before.current.size) continue;
      const from = old === undefined ? 60 : old - el.offsetTop;
      if (from) el.animate([{ transform: `translateY(${from}px)`, opacity: old === undefined ? 0 : 1 }, { transform: "none", opacity: 1 }], { duration: 520, easing: "cubic-bezier(.2,.9,.25,1)" });
    }
    before.current = now;
  }, [order]);
  return ref;
}

export function Ranker({ group: stored, initial }: { group: Group; initial?: string }) {
  const live = useLiveGroup(stored);
  const { group } = live;
  // 이번에 새로 나타난 제품은 아직 상세 페이지가 없어 GenRank 페이지로 보낸다.
  const hasPage = useMemo(() => new Set(stored.products.map((p) => p.id)), [stored]);
  const keys = useMemo(() => group.situations.map((s) => s.key), [group]);
  const [weights, setWeights] = useState<Weights>(() => decodeWeights(keys, initial));
  const [notice, setNotice] = useState("");
  const picks = usePicks();
  const byId = useMemo(() => new Map(group.products.map((p) => [p.id, p])), [group]);
  const labelOf = (k: string) => group.situations.find((s) => s.key === k)!.label;

  const active = activeKeys(weights);
  const chosen = active.length > 0;
  const ranked = useMemo(() => rerank(group.products, weights), [group, weights]);
  const tip = useMemo(() => tippingPoint(group.products, weights), [group, weights]);
  const favorite = group.products[0];
  const favRank = ranked.find((r) => r.id === favorite.id)?.rank ?? null;
  const champion = byId.get(ranked[0].id)!;
  const toppled = chosen && champion.id !== favorite.id;
  const visible = ranked.slice(0, SHOWN);
  const code = encodeWeights(keys, weights);
  const listRef = useSlide(visible.map((r) => r.id).join());
  // 제품마다 가장 높은 순위를 받은 상황 = 그 제품의 주인
  const homes = useMemo(() => {
    const m = new Map<string, { key: string; rank: number }>();
    for (const s of group.situations) for (const r of rerank(group.products, { [s.key]: 1 })) {
      const old = m.get(r.id);
      if (!old || r.rank < old.rank) m.set(r.id, { key: s.key, rank: r.rank });
    }
    return m;
  }, [group]);
  const lead = active.reduce<string | null>((a, k) => (!a || weights[k] * (champion.s[k] || 0) > weights[a] * (champion.s[a] || 0) ? k : a), null);
  const nobodyCovers = active.length > 1 && !ranked.some((r) => r.covers === active.length);

  const update = (next: Weights) => {
    setWeights(next);
    setNotice("");
    const c = encodeWeights(keys, next);
    window.history.replaceState(null, "", activeKeys(next).length ? `/${group.slug}?w=${c}` : `/${group.slug}`);
  };
  const toggle = (k: string) => update({ ...weights, [k]: weights[k] ? 0 : 2 });

  const share = async () => {
    const url = `${window.location.origin}/${group.slug}?w=${code}`;
    const text = toppled
      ? `${group.name} 종합 1등은 ${favorite.name}. 그런데 내 진짜 주인공은 종합 ${champion.base}등 ${champion.name}.`
      : `내 조건으로 다시 매긴 ${group.name} 순위`;
    try {
      if (navigator.share) await navigator.share({ title: "1등만 추천하는 더러운 세상", text, url });
      else { await navigator.clipboard.writeText(`${text}\n${url}`); setNotice("주소를 복사했어요. 붙여 넣으면 같은 순위가 열려요."); }
    } catch (e) {
      if ((e as Error).name !== "AbortError") setNotice("공유하지 못했어요. 주소창의 주소를 복사해 주세요.");
    }
  };

  const why = active.flatMap((k) => (champion.why[k] || []).map((q) => ({ ...q, k }))).slice(0, 2);
  const picked = picks.some((p) => p.g === group.slug && p.id === champion.id);

  return (
    <section className="ranker" aria-label={`${group.name} 순위 다시 매기기`}>
      <div className="ask">
        <h2>요즘 뭐가 제일 짜증 나요?</h2>
        <div className="chips">
          {group.situations.map((s) => (
            <button key={s.key} type="button" className="chip" aria-pressed={weights[s.key] > 0} onClick={() => toggle(s.key)}>
              <b>{LINES[s.key].me}</b><span>{s.label}</span>
            </button>
          ))}
        </div>
        {chosen && (
          <div className="levels">
            {active.map((k) => (
              <div className="level" key={k} role="group" aria-label={`${labelOf(k)} 중요도`}>
                <span>{labelOf(k)}</span>
                {LEVELS.map((name, i) => (
                  <button key={name} type="button" aria-pressed={weights[k] === i + 1} onClick={() => update({ ...weights, [k]: i + 1 })}>{name}</button>
                ))}
              </div>
            ))}
            <button type="button" className="reset" onClick={() => update(decodeWeights(keys, null))}>처음으로</button>
          </div>
        )}
      </div>

      <div className="right">
        <Stage kind={group.slug} favorite={favorite} champion={champion} chosen={chosen} shout={lead ? LINES[lead].shout : ""} favRank={favRank} beat={champion.id + code} />
      <div className="board">
        <p className="verdict" aria-live="polite">
          {!chosen && <><b>{favorite.name}</b>. 사정도 안 물어보고 1등이래요. 짜증 나는 걸 하나 눌러 보세요.</>}
          {toppled && <><s>{favorite.name}</s> 말고 <b>{champion.name}</b>. 당신을 기다렸대요.</>}
          {chosen && !toppled && <><b>{champion.name}</b>. 이번엔 1등 말이 맞네요. 인정할 건 인정합시다.</>}
        </p>

        <ol className="rows" ref={listRef}>
          {visible.map((r) => {
            const p = byId.get(r.id)!;
            const top = r.rank === 1 && chosen;
            return (
              <li key={p.id} data-id={p.id} className={`row${top ? " top" : ""}${p.id === favorite.id ? " fav" : ""}`}>
                <span className="num">{r.rank}</span>
                <div className="who">
                  {hasPage.has(p.id) ? <Link href={productPath(group.slug, p.id)}>{p.name}</Link> : <a href={p.link ? genrankEntity(p.link) : genrankCategory(group.key)} target="_blank" rel="noreferrer">{p.name}</a>}
                  <small>
                    {chosen ? <Move base={p.base} rank={r.rank} /> : <Home home={homes.get(p.id)!} />}
                    {active.length > 1 && <> · 조건 {active.length}개 중 {r.covers}개에서 추천</>}
                    {p.link && <> · <a className="origin" href={genrankEntity(p.link)} target="_blank" rel="noreferrer" aria-label={`${p.name} GenRank 페이지`}>GenRank{p.genrank ? ` ${p.genrank}위` : ""}</a></>}
                  </small>
                </div>
                {r.score !== null && <span className="score" aria-label={`내 점수 ${Math.round(r.score)}점`}>{Math.round(r.score)}</span>}
              </li>
            );
          })}
        </ol>
        {toppled && (favRank === null || favRank > SHOWN) && (
          <p className="fallen"><span>{favRank ?? "밖"}</span>{favorite.name}<small>아까까지 1등이었던 제품</small></p>
        )}
        {chosen && <p className="asked">AI에게 물은 말: {active.map((k, i) => <span key={k}>{i > 0 && ", "}<a href={genrankQuestion(k)} target="_blank" rel="noreferrer">“{group.situations.find((s) => s.key === k)!.question}”</a></span>)}</p>}
        <SourceNote live={live} />
      </div>
      </div>

      {chosen && (
        <div className="result">
          <h3>{champion.name}, 왜 당신 거냐면요</h3>
          {why.length ? why.map((q) => (
            <blockquote key={q.text}>{q.text}<cite>{q.ai}, <a href={genrankQuestion(q.k)} target="_blank" rel="noreferrer">“{group.situations.find((s) => s.key === q.k)!.question}”</a>에 한 답</cite></blockquote>
          )) : <p className="none">이번 주 AI 답변에서 이 제품만 콕 집어 설명한 문장은 못 찾았어요. 자주 추천됐다는 것만 확인했어요.</p>}
          {champion.but[0] && <p className="but"><b>대신 이건 각오하세요</b>{champion.but[0].text}<cite>{champion.but[0].ai}</cite></p>}
          {nobodyCovers && <p className="split"><b>욕심이 좀 많으시네요.</b> 고른 조건 전부에서 추천된 제품은 없어요. 하나를 내려놓거나 두 대로 나눠 보세요.</p>}
          <div className="actions">
            <a className="go" href={shoppingUrl(champion.name)} target="_blank" rel="noreferrer">가격 보러 가기</a>
            <button type="button" aria-pressed={picked} onClick={() => togglePick({ g: group.slug, id: champion.id, w: code, rank: 1, week: live.week, name: champion.name })}>{picked ? "찜 취소" : "찜하기"}</button>
            <button type="button" onClick={share}>공유하기</button>
          </div>
          {notice && <p className="notice" role="status">{notice}</p>}
          {tip && (
            <p className="tip">
              <span>귀가 얇으시다면: <b>{labelOf(tip.key)}</b> {tip.to === 0 ? "포기" : `‘${LEVELS[tip.to - 1]}’`}, 그 순간 1등은 <b>{byId.get(tip.id)!.name}</b>.</span>
              <button type="button" onClick={() => update({ ...weights, [tip.key]: tip.to })}>바꿔 보기</button>
            </p>
          )}
        </div>
      )}
    </section>
  );
}

function Home({ home }: { home: { key: string; rank: number } }) {
  return <>찾는 주인: {LINES[home.key].owner}{home.rank === 1 && <b className="up"> (여기선 1등)</b>}</>;
}

function Move({ base, rank }: { base: number; rank: number }) {
  if (base === rank) return <>종합 {base}등 그대로</>;
  return <span className={base > rank ? "up" : "down"}>종합 {base}등 → {rank}등</span>;
}
