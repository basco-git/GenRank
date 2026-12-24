"use client";
import Link from "next/link";
import { useState } from "react";
import { WHO } from "@/lib/family.mjs";
import { shareLink } from "@/lib/share";
import { Character } from "./character";

type Who = keyof typeof WHO;

export function SendCard({ items }: { items: { slug: string; name: string }[] }) {
  const [who, setWho] = useState<Who>("m");
  const [slug, setSlug] = useState(items[0].slug);
  const [notice, setNotice] = useState("");
  const name = items.find((i) => i.slug === slug)!.name;
  const path = `/ask/${slug}?who=${who}`;
  const send = async () => setNotice(await shareLink(`${WHO[who]}, ${name} 고르기 전에 하나만요`, `${WHO[who]}, ${name} 알아보고 있어요. 맞는 것만 눌러서 다시 보내 주세요!`, window.location.origin + path));
  return (
    <section className="send" aria-label="부모님께 여쭤보기">
      <div className="send-pick">
        <h2>누구 드릴 거예요?</h2>
        <div className="pills">{(Object.keys(WHO) as Who[]).map((k) => <button key={k} type="button" aria-pressed={who === k} onClick={() => { setWho(k); setNotice(""); }}>{WHO[k]}</button>)}</div>
        <h2>뭐가 필요하대요?</h2>
        <div className="pills">{items.map((i) => <button key={i.slug} type="button" aria-pressed={slug === i.slug} onClick={() => { setSlug(i.slug); setNotice(""); }}>{i.name}</button>)}</div>
      </div>
      <div className="send-go">
        <Character kind={slug} mood="joy" color="#8fdca6" />
        <button type="button" className="big" onClick={send}>{WHO[who]}께 여쭤보기</button>
        <Link href={`${path}&call=1`}>지금 통화 중이면, 들으면서 내가 누르기</Link>
        {notice && <p className="notice" role="status">{notice}</p>}
      </div>
    </section>
  );
}
