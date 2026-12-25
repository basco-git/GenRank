"use client";
import { useEffect, useState, type FormEvent } from "react";
import type { Trip } from "@/lib/deal-types";
import { askTitle, autoAsk, badTrip, fromKst, quickDays, toKst, tripTitle, whenText } from "@/lib/sequel.mjs";
import { KeepDate } from "./keep-date";

const HOURS = ["10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00", "20:00"];
const hourText = (t: string) => { const h = Number(t.slice(0, 2)); return `${h < 12 ? "오전" : h < 18 ? "오후" : "저녁"} ${h % 12 || 12}시`; };
const times = (now: string) => (HOURS.includes(now) ? HOURS : [...HOURS, now].sort());

// 사러 갈 날: 날을 누르고 시각을 고르면 끝. 여쭤볼 날은 저절로 2주 뒤 저녁으로 잡히고 원하면 바꾼다.
export function TripBox({ id, room, who, thing, trip, owner, busy, save, join, invite }: { id: string; room: string | null; who: string; thing: string; trip: Trip | null; owner: boolean; busy: boolean; save: (t: { at: string | null; ask?: string; how?: string }) => Promise<boolean>; join: (ok: boolean) => void; invite: () => void }) {
  const [edit, setEdit] = useState<"trip" | "ask" | null>(null);
  if (!trip || edit === "trip") return owner
    ? <TripForm trip={trip} busy={busy} save={async (t) => { if (await save(t)) setEdit(null); }} cancel={trip ? () => setEdit(null) : undefined} />
    : <p>아직 날을 안 잡았어요. 정해지면 이 화면에 떠요.</p>;
  const net = trip.how === "net";
  return (
    <>
      <p className="when" role="status"><small>{net ? "인터넷으로 사는 날" : "매장 가는 날"}</small>{whenText(trip.at)}</p>
      {!net && !owner && trip.mine === null && <div className="see-go two">
        <button type="button" className="big" disabled={busy} onClick={() => join(true)}>같이 갈게요</button>
        <button type="button" className="big plain" disabled={busy} onClick={() => join(false)}>저는 못 가요</button>
      </div>}
      {!net && (trip.yes > 0 || trip.no > 0) && <p className="go-count">형제 중 <b>{trip.yes}명</b> 같이 가요{trip.no > 0 && `, ${trip.no}명은 못 가요`}</p>}
      {!owner && trip.mine === true && <div className="see-go"><KeepDate items={[{ label: "사러 가는 날", at: trip.at, minutes: 120, title: tripTitle(who, thing) }]} ics={`/api/deal/${id}/calendar`} path={`/deal/${id}`} /><button type="button" className="textlink" disabled={busy} onClick={() => join(false)}>못 가게 됐어요</button></div>}
      {!owner && trip.mine === false && <div className="actions"><button type="button" disabled={busy} onClick={() => join(true)}>같이 갈 수 있게 됐어요</button></div>}
      {owner && <>
        {room && (edit === "ask" ? <AskForm trip={trip} busy={busy} save={async (ask) => { if (await save({ at: trip.at, how: trip.how, ask })) setEdit(null); }} cancel={() => setEdit(null)} />
          : <p className="when next-day"><small>{who}께 “써 보니까 어떠세요?” 여쭤볼 날. 2주 뒤 저녁이 기본이에요</small>{whenText(trip.ask)}<button type="button" className="textlink" onClick={() => setEdit("ask")}>바꾸기</button></p>)}
        <div className="see-go">
          {!net && <button type="button" className="big" onClick={invite}>형제에게 같이 가자고 보내기</button>}
          <KeepDate items={[{ label: net ? "사는 날" : "사러 가는 날", at: trip.at, minutes: 120, title: tripTitle(who, thing) }, ...(room ? [{ label: "여쭤볼 날", at: trip.ask, title: askTitle(who) }] : [])]} ics={room ? `/api/room/${room}/calendar` : `/api/deal/${id}/calendar`} path={room ? `/room/${room}` : `/deal/${id}`} />
          <button type="button" className="textlink" onClick={() => setEdit("trip")}>날 바꾸기</button>
        </div>
        <p className="fine">웹이라 저절로 알림이 울리지는 않아요. 캘린더에 담아 두면 그때 알림이 이 화면 링크와 함께 떠요.</p>
      </>}
    </>
  );
}

function TripForm({ trip, busy, save, cancel }: { trip: Trip | null; busy: boolean; save: (t: { at: string; ask: string; how: string }) => void; cancel?: () => void }) {
  const old = trip && toKst(trip.at);
  const [quick, setQuick] = useState<string[][]>([]);
  const [day, setDay] = useState(old?.day ?? "");
  const [time, setTime] = useState(old?.time ?? "14:00");
  const [how, setHow] = useState<string>(trip?.how ?? "store");
  const [bad, setBad] = useState(false);
  useEffect(() => { const q = quickDays() as string[][]; setQuick(q); setDay((d) => d || q[0][1]); }, []);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const at = day ? fromKst(day, time) : "", next = { at, ask: at && autoAsk(at) };
    if (badTrip(next)) return setBad(true);
    setBad(false); save({ ...next, how });
  };
  return (
    <form className="offer" onSubmit={submit}>
      <div className="pills" role="group" aria-label="어디서 사요?">{[["store", "매장에 가요"], ["net", "인터넷으로 사요"]].map(([k, t]) => <button key={k} type="button" aria-pressed={how === k} onClick={() => setHow(k)}>{t}</button>)}</div>
      <div className="pills" role="group" aria-label="빠른 날짜">{quick.map(([t, d]) => <button key={t} type="button" aria-pressed={day === d} onClick={() => setDay(d)}>{t}</button>)}</div>
      <div className="date-row"><label>날짜<input type="date" value={day} onChange={(e) => setDay(e.target.value)} required /></label>
        <label>시각<select value={time} onChange={(e) => setTime(e.target.value)}>{times(time).map((h) => <option key={h} value={h}>{hourText(h)}</option>)}</select></label></div>
      {bad && <p className="bad" role="alert">오늘부터 석 달 안의 날짜로 골라 주세요.</p>}
      <button type="submit" className="big" disabled={busy}>이날로 정하기</button>
      {cancel && <button type="button" className="textlink" onClick={cancel}>그대로 두기</button>}
    </form>
  );
}
function AskForm({ trip, busy, save, cancel }: { trip: Trip; busy: boolean; save: (ask: string) => void; cancel: () => void }) {
  const old = toKst(trip.ask);
  const [day, setDay] = useState(old.day), [time, setTime] = useState(old.time), [bad, setBad] = useState(false);
  const submit = (e: FormEvent) => { e.preventDefault(); const ask = day ? fromKst(day, time) : ""; if (badTrip({ at: new Date(Math.max(Date.parse(trip.at), Date.now())).toISOString(), ask })) return setBad(true); save(ask); };
  return (
    <form className="offer" onSubmit={submit}>
      <div className="date-row"><label>여쭤볼 날<input type="date" value={day} onChange={(e) => setDay(e.target.value)} required /></label>
        <label>시각<select value={time} onChange={(e) => setTime(e.target.value)}>{times(time).map((h) => <option key={h} value={h}>{hourText(h)}</option>)}</select></label></div>
      {bad && <p className="bad" role="alert">사는 날보다 뒤로 골라 주세요.</p>}
      <button type="submit" className="big" disabled={busy}>이날 여쭤보기</button>
      <button type="button" className="textlink" onClick={cancel}>그대로 두기</button>
    </form>
  );
}
