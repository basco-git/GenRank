"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Group } from "@/lib/data";
import { ASK, WHO } from "@/lib/family.mjs";
import { shareLink } from "@/lib/share";
import { Answer } from "./answer";
import { Character } from "./character";
import { GuessBox, GuessResult } from "./guess";
import { remember } from "./my-rooms";

const EVERY_MS = 4000;

export function RoomView({ id, group, who, first, outdated }: { id: string; group: Group; who: keyof typeof WHO; first: string | null; outdated: boolean }) {
  const [code, setCode] = useState(first);
  const [changed, setChanged] = useState(false);
  const known = useRef(first);
  const [trouble, setTrouble] = useState(false);
  const [notice, setNotice] = useState("");
  const name = WHO[who];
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
        if (res.ok && body.code && body.code !== known.current) {
          setChanged(known.current !== null);
          known.current = body.code;
          setCode(body.code);
          document.title = `${name} 답이 왔어요!`;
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
  const send = async () => setNotice(await shareLink(`${name}, ${group.name} 고르기 전에 하나만요`, `${name}, ${group.name} 알아보고 있어요. 맞는 것만 눌러 주세요!`, window.location.origin + ask));
  if (code) return (
    <>
      {changed && <p className="changed" role="status">{name}께서 다시 고르셨어요. 새 답으로 바꿨어요.</p>}
      <GuessResult id={id} name={name} said={group.situations.filter((_, i) => Number(code[i]) > 0 && says[group.situations[i].key]).map((s) => s.key)} says={says} />
      <Answer key={code} group={group} code={code} who={who} room={id} />
      <p className="same-link">{name}께 드린 링크는 그대로 살아 있어요. 다시 고르시면 이 화면도 바뀌어요. <button type="button" className="textlink" onClick={send}>같은 링크 다시 보내기</button></p>
      {notice && <p className="notice" role="status">{notice}</p>}
    </>
  );
  return (
    <article className="waiting">
      <h1 className="page-title">{name}께 링크를 보내세요</h1>
      <p className="lead">{name}께서 고르고 한 번만 누르시면 이 화면에 바로 떠요. 답장을 따로 받지 않아도 돼요.</p>
      {outdated && <p className="notice" role="status">그사이 질문이 바뀌어 전에 받은 답을 쓸 수 없어요. 링크를 다시 보내 한 번 더 여쭤봐 주세요.</p>}
      <button type="button" className="big" onClick={send}>링크 보내기</button>
      {notice && <p className="notice" role="status">{notice}</p>}
      <div className="stage idle"><div className="actor king"><p className="bubble">{name} 말씀 기다리는 중…</p><Character kind={group.slug} mood="shy" color="#8fdca6" /></div></div>
      <GuessBox id={id} name={name} says={says} />
      <p className={trouble ? "wait-note bad" : "wait-note"} role="status">{trouble ? "연결이 잠깐 끊겼어요. 계속 다시 확인하고 있어요." : "답이 오면 저절로 바뀌어요. 닫았다면 첫 화면에서 다시 열 수 있어요."}</p>
      <p><Link href={`${ask}&call=1`}>지금 통화 중이면, 들으면서 내가 누르기</Link></p>
    </article>
  );
}
