"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Group } from "@/lib/data";
import { decodeWeights, rerank } from "@/lib/engine.mjs";
import { ASK, guessScore, WHO } from "@/lib/family.mjs";
import { shareLink } from "@/lib/share";
import { Answer } from "./answer";
import { Arrival } from "./arrival";
import { GuessBox, guessOf, GuessResult } from "./guess";
import { remember } from "./my-rooms";
import { Sequel, type SequelState } from "./sequel";
import { StillCut } from "./still-cut";
import { Duel } from "./duel";
import { writeNote } from "./notebook";
import { Portrait } from "./portrait";
import { moodOf } from "@/lib/faces";
import { weekStart } from "@/lib/week";

const EVERY_MS = 4000;
// 한 번 켠 자막은 다시 와도 켜져 있다. 이 브라우저에만 적어 둔다.
const OPENED = "only-first:opened";
const openedIds = (): string[] => { try { const v = JSON.parse(localStorage.getItem(OPENED) || "[]"); return Array.isArray(v) ? v : []; } catch { return []; } };

export function RoomView({ id, group, who, first, sequel: firstSequel = null, outdated }: { id: string; group: Group; who: keyof typeof WHO; first: string | null; sequel?: SequelState | null; outdated: boolean }) {
  const [code, setCode] = useState(first);
  const [changed, setChanged] = useState(false);
  const known = useRef(first);
  const [trouble, setTrouble] = useState(false);
  const [notice, setNotice] = useState("");
  const [opened, setOpened] = useState(false);
  const [sequel, setSequel] = useState(firstSequel);
  const [pick, setPick] = useState<string | null>(null), [deal, setDeal] = useState<string | null>(null), [show, setShow] = useState<string | null>(null);
  const [guess, setGuess] = useState<string[]>([]);
  const name = WHO[who];
  useEffect(() => { setOpened(openedIds().includes(id)); setGuess(guessOf(id)); }, [id, code]);
  const open = () => {
    try { localStorage.setItem(OPENED, JSON.stringify([id, ...openedIds().filter((x) => x !== id)].slice(0, 20))); } catch { /* 저장이 막히면 다음에 한 번 더 켠다 */ }
    setOpened(true);
    window.scrollTo(0, 0);
  };
  useEffect(() => remember({ id, who, name: group.name }), [id, who, group.name]);

  // 화면이 보이는 동안 계속 확인한다. 답이 온 뒤에도 부모님이 다시 고르실 수 있어 멈추지 않는다.
  useEffect(() => {
    let busy = false;
    const check = async () => {
      if (document.hidden || busy) return;
      busy = true;
      try {
        const res = await fetch(`/api/room/${id}`);
        const body = await res.json();
        setTrouble(!res.ok);
        if (res.ok) { setSequel(body.sequel ?? null); setPick(body.pick ?? null); setDeal(body.deal ?? null); setShow(body.show ?? null); }
        if (res.ok && body.code && body.code !== known.current) {
          setChanged(known.current !== null);
          known.current = body.code;
          setCode(body.code);
          document.title = `${name} 자막이 도착했어요!`;
          window.scrollTo(0, 0);
        }
      } catch { setTrouble(true); }
      busy = false;
    };
    check(); // 뒤로 가기로 돌아오면 예전 화면이 남아 있을 수 있어 바로 확인한다.
    const t = setInterval(check, EVERY_MS);
    document.addEventListener("visibilitychange", check);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", check); };
  }, [id, name]);

  const says = ASK[group.slug as keyof typeof ASK].says as Record<string, string>;
  const ask = `/ask/${group.slug}?who=${who}&r=${id}`;
  const send = async () => setNotice(await shareLink(`${name}, ${group.name} 고르기 전에 하나만요`, `${name}, ${group.name} 알아보고 있어요. “괜찮다” 말고, 맞는 말만 눌러 주세요!`, window.location.origin + ask));
  const said = code ? group.situations.filter((s, i) => Number(code[i]) > 0 && says[s.key]).map((s) => s.key) : [];
  const best = code ? group.products.find((p) => p.id === rerank(group.products, decodeWeights(group.situations.map((s) => s.key), code))[0].id)! : null;
  useEffect(() => {
    if (code && opened && best) writeNote({ room: id, who, g: group.slug as keyof typeof ASK, name: group.name, said, code, best: best.id, bestName: best.name, week: weekStart });
  }, [id, who, code, opened, group.slug]); // eslint-disable-line react-hooks/exhaustive-deps -- 답이 바뀔 때만 적는다
  if (code && !opened) return <Arrival who={who} mood={moodOf(said)} name={name} onOpen={open} />;
  if (code && best) {
    const { hits, missed } = guessScore(guess, said);
    const line = !guess.length ? "자식은 자막 켜고 알았다" : !missed.length ? "자식은 다 알고 있었다" : hits.length ? `자식은 ${said.length}개 중 ${hits.length}개만 알았다` : "자식은 하나도 몰랐다";
    const next = sequel && <Sequel id={id} who={who} group={group} sequel={sequel} deal={deal} show={show} />;
    const now = sequel && (sequel.after || Date.parse(sequel.at) < Date.now()); // 살 날이 지났거나 소감이 왔으면 맨 위로 올린다
    return (
    <>
      {now && next}
      {changed && <p className="changed" role="status">{name}께서 다시 고르셨어요. 새 답으로 바꿨어요.</p>}
      <GuessResult id={id} name={name} said={said} says={says} />
      <Answer key={code} group={group} code={code} who={who} room={id} liked={pick} planned={Boolean(sequel)} />
      {!now && next}
      <section className="guess-result"><Duel room={id} who={who} name={name} guess={guess} said={said} /></section>
      <details className="fold"><summary>친구에게 보낼 그림 만들기</summary><StillCut who={who} mood={moodOf(said)} line={line} real={said.map((k) => says[k]).join(", ")} /></details>
      <div className="same-link"><p>{name}께 드린 링크는 하나로 계속 쓰여요. 다시 고르시면 이 화면도 바뀌어요.</p><button type="button" className="textlink" onClick={send}>같은 링크 다시 보내기</button></div>
      {notice && <p className="notice" role="status">{notice}</p>}
    </>
    );
  }
  return (
    <article className="waiting">
      <h1 className="page-title">{name} 자막을 기다려요</h1>
      <p className="lead">링크를 보내면 {name}께서 속말을 고르세요. 다 고르시면 이 화면에 바로 떠요.</p>
      {outdated && <p className="notice" role="status">그사이 질문이 바뀌어 전에 받은 답을 쓸 수 없어요. 링크를 다시 보내 한 번 더 여쭤봐 주세요.</p>}
      <button type="button" className="big" onClick={send}>{name}께 링크 보내기</button>
      {notice && <p className="notice" role="status">{notice}</p>}
      <div className="waiting-sub"><Portrait who={who} /><div><p>괜찮다~ 아무거나 사.</p><p className="inner">(자막 기다리는 중…)</p></div></div>
      <GuessBox id={id} who={who} slug={group.slug} name={name} says={says} />
      <p className={trouble ? "wait-note bad" : "wait-note"} role="status">{trouble ? "연결이 잠깐 끊겼어요. 계속 다시 확인하고 있어요." : "자막이 오면 저절로 바뀌어요. 닫았다면 첫 화면에서 다시 열 수 있어요."}</p>
      <p><Link className="textlink" href={`${ask}&call=1`}>통화 중이면 내가 대신 누르기</Link></p>
    </article>
  );
}
