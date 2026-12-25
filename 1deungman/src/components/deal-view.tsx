"use client";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { allAgreed, amounts, badOffer, evenParts, MAX_PRICE, MIN_PRICE, PLACES, SEATS } from "@/lib/deal.mjs";
import type { FamilyDeal, Offer } from "@/lib/deal-types";
import { topic, WHO } from "@/lib/family.mjs";
import { whenText } from "@/lib/sequel.mjs";
import { shareLink } from "@/lib/share";
import { danawaUrl, shoppingUrl } from "@/lib/site";
import { weekStart } from "@/lib/week";
import { Credits } from "./credits";
import { TripBox } from "./trip-box";
import { rememberDeal, roomOf, useDeal } from "./deal-store";

const won = (n: number) => `${n.toLocaleString("ko-KR")}원`;
const WHY: Record<string, string> = {
  changed: "그사이 내용이 바뀌었어요. 새 내용을 보고 다시 눌러 주세요.",
  taken: "다른 분이 이미 고른 자리예요. 내 자리를 골라 주세요.",
  "not-owner": "값과 비율은 처음 만든 분만 바꿀 수 있어요.",
};

export function DealView({ id, first, name }: { id: string; first: FamilyDeal; name: string }) {
  const { deal, trouble, busy, send } = useDeal(id, first);
  const [notice, setNotice] = useState("");
  const [edit, setEdit] = useState(false);
  const who = WHO[deal.who];
  const item = deal.items[deal.pick];
  const { offer } = deal;
  const done = deal.parent === "yes" && allAgreed(offer);
  const [room, setRoom] = useState<string | null>(null);
  useEffect(() => setRoom(roomOf(id)), [id]);
  useEffect(() => { if (deal.owner) rememberDeal({ id, who: deal.who, name, tag: `${deal.grp}:${deal.who}:${deal.code}:${deal.items[0].id}` }); }, [id, deal.owner, deal.who, deal.grp, deal.code, deal.items, name]);

  const act = async (body: object) => { const r = await send(body); setNotice(r === null ? "" : WHY[r] ?? "저장하지 못했어요. 잠시 뒤 다시 눌러 주세요."); return r === null; };
  // 방이 있으면 처음 드린 링크를 그대로 쓴다. 그 링크를 열면 이 제품을 묻는 화면이 나온다.
  const toParent = async () => setNotice(await shareLink(`${who}, 이거 어때요?`, `${who}, ${topic(name)} 이거 어때요? 보고 한 번만 눌러 주세요!`, window.location.origin + (room ? `/ask/${deal.grp}?who=${deal.who}&r=${room}` : `/see/${deal.pid}`)));
  const toFamily = async () => setNotice(await shareLink(`${who} ${name}, 같이 정하자`, deal.trip && deal.trip.how === "store" ? `${who} ${name} 사러 ${whenText(deal.trip.at)}에 가자. 갈 수 있는지 눌러 줘.` : `${who} ${name} ${item.name} 어때? 보고 동의해 줘.`, `${window.location.origin}/deal/${id}`));

  return (
    <article className="answer deal">
      {done ? <Credits title="다 정해졌어요!" rows={[["출연", item.name], ["자막", `${who}께서 직접`], ...offer!.seats.map((s, i): [string, string] => [i ? "" : "제작 투자", `${SEATS[i]} ${s.pct}%`]), ["자료", "GenRank.com"], ["측정 주", weekStart]]} />
        : <h1 className="page-title">{who} {name}, {deal.owner ? "사러 가요" : "같이 정해요"}</h1>}
      <div className="answer-pick">
        <h2><small>{deal.parent === "yes" ? `${who}께서 고르셨어요` : deal.pick > 0 ? `${who}께서 넘기신 다음 ${deal.pick + 1}번째 후보` : "첫 번째 후보"}</small> {item.name}</h2>
        <p className="links"><a className="go" href={shoppingUrl(item.name)} target="_blank" rel="noreferrer">네이버 쇼핑 가격</a><a href={danawaUrl(item.name)} target="_blank" rel="noreferrer">다나와 가격 비교</a></p>
      </div>

      <section>
        <h2>1. {who} 마음</h2>
        <p className={`stamp ${deal.parent ?? "wait"}`} role="status">{deal.parent === "yes" ? "좋다, 이걸로!" : deal.parent === "none" ? "세 가지 다 마음에 안 드신대요." : "답을 기다리고 있어요."}</p>
        {deal.parent === "none" ? <div className="actions"><Link className="go" href={`/ask/${deal.grp}?who=${deal.who}&call=1`}>통화하면서 다시 고르기</Link></div>
          : deal.owner && deal.parent !== "yes" && <div className="actions"><button type="button" className="go" onClick={toParent}>{who}께 보내기</button></div>}
      </section>

      {deal.parent !== "none" && <section id="trip">
        <h2>2. 사러 갈 날</h2>
        <TripBox id={id} room={deal.owner ? room : null} who={who} thing={name} trip={deal.trip} owner={deal.owner} busy={busy} save={(t) => act({ do: "trip", ...t })} join={(ok) => act({ do: "join", v: deal.trip!.v, ok })} invite={toFamily} />
      </section>}

      {deal.parent !== "none" && <section>
        <h2>3. 비용 나누기</h2>
        {!offer && !deal.owner && <p>아직 값과 비율을 정하지 않았어요. 정해지면 이 화면에 떠요.</p>}
        {deal.owner && !offer && !edit && <><p>혼자 내실 거면 넘어가도 돼요.</p><div className="actions"><button type="button" onClick={() => setEdit(true)}>형제와 나눠 낼래요</button></div></>}
        {deal.owner && edit && <OfferForm key={offer?.v ?? 0} old={offer} busy={busy} cancel={() => setEdit(false)} save={async (o) => { if (await act({ do: "offer", pick: deal.pick, ...o })) setEdit(false); }} />}
        {offer && !edit && <>
          <p className="deal-price"><b>{won(offer.price)}</b> <span>{offer.place}에서 본 값</span></p>
          <Votes offer={offer} busy={busy} vote={(seat, ok) => act({ do: "vote", v: offer.v, seat, ok })} />
          {allAgreed(offer) && <p className="changed" role="status">모두 동의했어요.{deal.parent !== "yes" && ` 이제 ${who} 답만 남았어요.`}</p>}
          {deal.owner && <div className="actions"><button type="button" className="go" onClick={toFamily}>형제에게 알리기</button><button type="button" onClick={() => setEdit(true)}>값이나 비율 고치기</button></div>}
        </>}
        <p className="fine">서로 한 약속을 적어 두는 곳이에요. 돈을 보내거나 받지 않고, {who} 화면에는 값과 분담이 나오지 않아요. 마지막으로 바뀐 날부터 180일 동안 이 링크로 계속 볼 수 있어요.</p>
      </section>}
      {notice && <p className="notice" role="status">{notice}</p>}
      {trouble && <p className="wait-note bad" role="status">연결이 잠깐 끊겼어요. 계속 다시 확인하고 있어요.</p>}
    </article>
  );
}

// 줄마다 단추가 있어 한 번만 누르면 내 자리와 동의가 함께 정해진다.
function Votes({ offer, busy, vote }: { offer: Offer; busy: boolean; vote: (seat: number, ok: boolean) => void }) {
  const cash = amounts(offer.price, offer.seats.map((s) => s.pct));
  const mine = offer.seats.findIndex((s) => s.mine);
  return (
    <>
      <p className="deal-ask">{mine < 0 ? "내 줄에서 한 번만 눌러 주세요." : "내 답을 적어 뒀어요."}</p>
      <ul className="seats">
        {offer.seats.map((s, i) => (
          <li key={i} className={s.mine ? "me" : ""}>
            <p><b>{SEATS[i]}{s.mine && " (나)"}</b><span>{s.pct}%, {won(cash[i])}</span></p>
            {s.ok !== null && <em className={s.ok ? "yes" : "none"}>{s.ok ? "동의했어요" : "다시 얘기해요"}</em>}
            {(s.mine || (mine < 0 && !s.taken)) && <div>
              {s.ok !== true && <button type="button" className="go" disabled={busy} onClick={() => vote(i, true)}>내가 {won(cash[i])} 낼게요</button>}
              {s.ok !== false && <button type="button" disabled={busy} onClick={() => vote(i, false)}>다시 얘기해요</button>}
            </div>}
            {!s.mine && !s.taken && mine >= 0 && <em>기다리는 중</em>}
          </li>
        ))}
      </ul>
    </>
  );
}

function OfferForm({ old, busy, save, cancel }: { old: Offer | null; busy: boolean; save: (o: { price: number; place: string; parts: number[] }) => void; cancel?: () => void }) {
  const [price, setPrice] = useState(old ? String(old.price) : "");
  const [place, setPlace] = useState(old?.place ?? PLACES[0]);
  const [parts, setParts] = useState<string[]>(old ? old.seats.map((s) => String(s.pct)) : evenParts(2).map(String));
  const [tried, setTried] = useState(false);
  const offer = { price: Number(price || NaN), place, parts: parts.map((p) => (p === "" ? NaN : Number(p))) };
  const bad = badOffer(offer);
  const sum = offer.parts.reduce((a, b) => a + (b || 0), 0);
  const cash = bad ? null : amounts(offer.price, offer.parts);
  const digits = (v: string, max: number) => v.replace(/\D/g, "").slice(0, max);
  const resize = (n: number) => setParts(evenParts(n).map(String));
  // 둘이면 한쪽만 적어도 나머지가 채워진다.
  const change = (i: number, v: string) => setParts(parts.map((p, j) => (j === i ? v : parts.length === 2 && v !== "" && Number(v) <= 100 ? String(100 - Number(v)) : p)));
  const submit = (e: FormEvent) => { e.preventDefault(); setTried(true); if (!bad) save(offer); };
  return (
    <form className="offer" onSubmit={submit}>
      <label>실제 파는 값(원)<input inputMode="numeric" value={price ? Number(price).toLocaleString("ko-KR") : ""} onChange={(e) => setPrice(digits(e.target.value, 9))} placeholder="예: 389,000" autoComplete="off" /></label>
      <label>어디서 본 값이에요?<select value={place} onChange={(e) => setPlace(e.target.value)}>{PLACES.map((p) => <option key={p}>{p}</option>)}</select></label>
      <fieldset><legend>몇 명이 나눠요?</legend><div className="pills">{SEATS.slice(1).map((_, i) => <button key={i} type="button" aria-pressed={parts.length === i + 2} onClick={() => resize(i + 2)}>{i + 2}명</button>)}</div></fieldset>
      <fieldset><legend>비율</legend>
        <button type="button" className="textlink" onClick={() => resize(parts.length)}>{parts.length === 2 ? "반반으로" : "똑같이 나누기"}</button>
        <div className="parts">{parts.map((p, i) => <label key={i}><span>{SEATS[i]}</span><input inputMode="numeric" aria-label={`${SEATS[i]} 비율(%)`} value={p} onChange={(e) => change(i, digits(e.target.value, 3))} />%<b>{cash ? won(cash[i]) : ""}</b></label>)}</div>
      </fieldset>
      {sum !== 100 && <p className="bad" role="status">비율을 더하면 {sum}%예요. 100%로 맞춰 주세요.</p>}
      {tried && bad === "price" && <p className="bad" role="alert">값을 {won(MIN_PRICE)}부터 {won(MAX_PRICE)} 사이로 적어 주세요.</p>}
      {old && <p className="fine">고치면 앞서 받은 동의는 지워지고 모두 다시 동의해야 해요.</p>}
      <div className="actions"><button type="submit" className="go" disabled={busy}>이렇게 나누기</button>{cancel && <button type="button" onClick={cancel}>그대로 두기</button>}</div>
    </form>
  );
}
