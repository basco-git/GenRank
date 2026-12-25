"use client";
import Link from "next/link";
import { useState } from "react";
import type { Group } from "@/lib/data";
import { coveredBy, decodeWeights, fit, rerank } from "@/lib/engine.mjs";
import { ASK, CHECKS, priceQuote, storesFor, topic, WHO } from "@/lib/family.mjs";
import { LINES } from "@/lib/lines";
import { shareLink } from "@/lib/share";
import { danawaUrl, genrankEntity, genrankQuestion, shoppingUrl } from "@/lib/site";
import { SourceNote, useLiveGroup } from "./live-group";
import { DecideButton } from "./decide-button";
import { PickButton } from "./pick-button";
import { Stage } from "./stage";
import { Tabs } from "./tabs";
import { StoreFinder } from "./store-finder";

export function Answer({ group: stored, code, who, room, liked, planned = false, family, note }: { group: Group; code: string; who: keyof typeof WHO; room?: string; liked?: string | null; planned?: boolean; family?: React.ReactNode; note?: string }) {
  const live = useLiveGroup(stored);
  const { group } = live;
  const [notice, setNotice] = useState("");
  const slug = group.slug as keyof typeof ASK;
  const says = ASK[slug].says as Record<string, string>;
  const weights = decodeWeights(group.situations.map((s) => s.key), code);
  const chosen = group.situations.filter((s) => weights[s.key] > 0);
  const ranked = rerank(group.products, weights);
  const of = (id: string) => group.products.find((p) => p.id === id)!;
  const best = of(ranked[0].id);
  const favorite = group.products[0];
  const favRank = ranked.find((r) => r.id === favorite.id)?.rank ?? null;
  const same = best.id === favorite.id;
  const lead = chosen.reduce((a, s) => ((best.s[s.key] || 0) > (best.s[a.key] || 0) ? s : a));
  const why = chosen.flatMap((s) => (best.why[s.key] || []).map((q) => ({ ...q, s }))).slice(0, 2);
  const price = priceQuote(best);
  const name = WHO[who];
  const answers = chosen.reduce((n, s) => n + s.answers, 0);
  const favSeen = favorite.seen[lead.key]?.mentions ?? 0;
  const bestSeen = best.seen[lead.key]?.mentions ?? 0;
  const counted = !same && bestSeen > favSeen;
  const keys = chosen.map((s) => s.key);
  const missed = chosen.filter((s) => !fit(best, s.key, keys));
  const also = chosen.flatMap((s) => { const by = !best.s[s.key] && coveredBy(best, s.key, keys); return by ? [{ s, by: group.situations.find((x) => x.key === by)! }] : []; });

  const ask = async () => setNotice(await shareLink(`${name}, 이거 어때요?`, `${name}, ${topic(group.name)} ${best.name} 어때요?`, `${window.location.origin}/answer/${slug}?who=${who}&w=${code}`));

  return (
    <article className="answer">
      <h1 className="answer-sub"><small>{name}의 “괜찮다”에 달린 자막</small> <span>({chosen.map((s) => says[s.key] || s.label).join(", ")})</span>{note && <small className="note">{note}</small>}</h1>
      <Tabs label="결과 나눠 보기" tabs={[
        { key: "pick", name: "추천 제품", body: <>
      <Stage kind={group.slug} favorite={favorite} champion={best} chosen shout={LINES[lead.key].shout} favRank={favRank} beat={best.id + code} />
      <div className="answer-pick">
        {counted && (
          <div className="fact">
            <p>AI에게 <a href={genrankQuestion(lead.key)} target="_blank" rel="noreferrer">“{lead.question}”</a>라고 물어 받은 답 <b>{lead.answers}개</b>에서</p>
            <dl><div className="lost"><dt>AI 종합 1등<br />{favorite.name}</dt><dd>{favSeen}번</dd></div><div><dt>{name} 1등<br />{best.name}</dt><dd>{bestSeen}번</dd></div></dl>
          </div>
        )}
        {!counted && <p>{same ? `이번엔 AI 1등이 ${name}한테도 1등이에요.` : favRank ? <>AI 종합 1등 {favorite.name}, 이 얘기에서는 {favRank}등이에요.</> : <>AI 종합 1등 {favorite.name}, 이 얘기에서는 최근 4주 동안 한 번도 안 나왔어요.</>}</p>}
        <h2><small>{name} 1등</small> {best.name}</h2>
        {liked && <p className="liked" role="status">{liked === best.id ? `${name}께서 “좋다, 이걸로” 하셨어요.` : <>{name}께서는 <b>{of(liked)?.name ?? "다른 제품"}</b>을 보고 “좋다, 이걸로” 하셨어요.</>}</p>}
        {also.map(({ s, by }) => <p key={s.key} className="split">“{says[s.key]}”도 챙겼어요. AI에게 <a href={genrankQuestion(by.key)} target="_blank" rel="noreferrer">“{by.question}”</a>라고 값까지 함께 물었어요.</p>)}
        {missed.map((s) => { const alt = of(rerank(group.products, { [s.key]: 1 })[0].id); return <p key={s.key} className="split">“{says[s.key] || s.label}”로 물은 답에는 이 제품 이름이 없었어요. 안 맞는다는 뜻은 아니니 사기 전에 확인해 보세요. {name}께 이 말이 더 중요하면 <a href={shoppingUrl(alt.name)} target="_blank" rel="noreferrer">{alt.name}</a>도 같이 보세요.</p>; })}
        <p className={`from ${live.status}`}>{live.status === "live" ? "GenRank API에서 받은 순위" : "저장해 둔 GenRank 순위"} · AI 답변 {answers}개 기준</p>
      </div>
      <section>
        <h2>AI가 이걸 고른 이유</h2>
        {why.length ? why.map((q) => <blockquote key={q.text}>{q.text}<cite>{q.ai}, <a href={genrankQuestion(q.s.key)} target="_blank" rel="noreferrer">“{q.s.question}”</a>에 한 답</cite></blockquote>)
          : <p className="none">추천은 받았는데, 이 제품만 콕 집어 설명한 문장은 못 찾았어요. <a href={genrankQuestion(lead.key)} target="_blank" rel="noreferrer">GenRank에서 답변 원문 보기</a></p>}
        {best.but[0] && <p className="but"><b>{name}께 미리 말씀드릴 것</b>{best.but[0].text}<cite>{best.but[0].ai}</cite></p>}
      </section>

      {ranked.length > 1 && (
        <section>
          <h2>{name}께서 마음에 안 드신다면</h2>
          <ul className="next">{ranked.slice(1, 3).map((r) => { const p = of(r.id); return <li key={p.id}><b>{p.name}</b> <a className="origin" href={shoppingUrl(p.name)} target="_blank" rel="noreferrer">가격</a>{p.link && <> <a className="origin" href={genrankEntity(p.link)} target="_blank" rel="noreferrer">GenRank</a></>}</li>; })}</ul>
        </section>
      )}
      <div className="actions">
        <PickButton g={group.slug} id={best.id} w={code} rank={1} week={live.week} name={best.name} />
        <Link href={`/ask/${slug}?who=${who}${room ? `&r=${room}` : ""}&call=1`}>다시 고르기</Link>
      </div>
      <p className="asked">AI에게 물은 말: {chosen.map((s, i) => <span key={s.key}>{i > 0 && ", "}<a href={genrankQuestion(s.key)} target="_blank" rel="noreferrer">“{s.question}”</a></span>)}</p>
      <SourceNote live={live} />
        </> },
        { key: "buy", name: "가격·매장", body: <>
      <section className="buy">
        <h2>얼마고, 어디서 사요?</h2>
        <dl>
          <dt>가격</dt>
          <dd>
            {price ? <>AI는 이렇게 말했어요. “{price.text}”<cite>{price.ai}. 지금 파는 값과 다를 수 있어요.</cite></> : "이번 주 AI 답변에는 가격 얘기가 없어요. 아래에서 지금 파는 값을 확인하세요."}
            <span className="links"><a className="go" href={shoppingUrl(best.name)} target="_blank" rel="noreferrer">네이버 쇼핑 가격</a><a href={danawaUrl(best.name)} target="_blank" rel="noreferrer">다나와 가격 비교</a></span>
          </dd>
          <dt>가까운 매장</dt>
          <dd>
            모시고 가서 직접 들어 보고 만져 보세요. 매장마다 있는 제품이 다르니 먼저 전화해 보시고요.
            <StoreFinder key={best.id} chains={storesFor(best.name)} name={name} />
          </dd>
          <dt>결제 전에</dt>
          <dd><ul>{CHECKS[slug].map((c) => <li key={c}>{c}</li>)}</ul></dd>
        </dl>
      </section>

        </> },
        ...(family ? [{ key: "duel", name: "형제 대결", body: family }] : []),
      ]} />
      {notice && <p className="notice" role="status">{notice}</p>}
      <div className="next-step"><DecideButton room={room} slug={slug} who={who} code={code} ids={ranked.slice(0, 3).map((r) => r.id)} fallback={ask} planned={planned} /></div>
    </article>
  );
}
