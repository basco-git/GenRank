"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { WHO } from "@/lib/family.mjs";
import { shareLink } from "@/lib/share";
import { Notebook } from "./notebook";
import { Portrait } from "./portrait";
import { readMine } from "./my-rooms";

type Who = keyof typeof WHO;

export function SendCard({ items }: { items: { slug: string; name: string }[] }) {
  const [who, setWho] = useState<Who>("m");
  const [slug, setSlug] = useState(items[0].slug);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [fallback, setFallback] = useState(false);
  const router = useRouter();
  // "아빠 것도 물어봐 줘" 링크(?who=f)와 첫 화면에서 고른 편을 따른다.
  useEffect(() => {
    const pick = (v: unknown) => { if (typeof v === "string" && Object.hasOwn(WHO, v)) setWho(v as Who); };
    pick(new URLSearchParams(window.location.search).get("who"));
    const on = (e: Event) => pick((e as CustomEvent).detail);
    window.addEventListener("only-first:who", on);
    return () => window.removeEventListener("only-first:who", on);
  }, []);
  const name = items.find((i) => i.slug === slug)!.name;
  const path = `/ask/${slug}?who=${who}`;
  const send = async () => {
    setBusy(true);
    try {
      // 같은 분께 같은 가전을 이미 여쭤봤으면 새 링크를 만들지 않고 그 화면으로 돌아간다.
      const old = readMine().find((r) => r.who === who && r.name === name);
      if (old && (await fetch(`/api/room/${old.id}`)).ok) return router.push(`/room/${old.id}`);
      const res = await fetch("/api/room", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ group: slug, who }) });
      if (res.ok) return router.push(`/room/${(await res.json()).id}`);
    } catch { /* 아래의 링크 답장 방식으로 이어 간다 */ }
    setBusy(false);
    setFallback(true);
  };
  const sendPlain = async () => setNotice(await shareLink(`${WHO[who]}, ${name} 고르기 전에 하나만요`, `${WHO[who]}, ${name} 알아보고 있어요. “괜찮다” 말고, 맞는 말만 눌러서 다시 보내 주세요!`, window.location.origin + path));
  return (
    <section className="send" id="send" aria-label="부모님께 여쭤보기">
      <p className="send-hook">우리 {WHO[who]}의 <span className="keep">“괜찮다”에는</span> 무슨 자막이 달릴까요?</p>
      <div className="send-pick">
        <h2>누구 드릴 거예요?</h2>
        <div className="pills">{(Object.keys(WHO) as Who[]).map((k) => <button key={k} type="button" aria-pressed={who === k} onClick={() => { setWho(k); setNotice(""); }}>{WHO[k]}</button>)}</div>
        <h2>뭐가 필요하대요?</h2>
        <div className="pills">{items.map((i) => <button key={i.slug} type="button" aria-pressed={slug === i.slug} onClick={() => { setSlug(i.slug); setNotice(""); }}>{i.name}</button>)}</div>
        <Notebook key={who} who={who} except={slug} erase />
      </div>
      <div className="send-go">
        <Portrait who={who} />
        <button type="button" className="big" onClick={send} disabled={busy}>{busy ? "링크 만드는 중…" : `${WHO[who]}께 자막 받기`}</button>
        {fallback && <p className="notice" role="status">지금은 답을 자동으로 받을 수 없어요. <button type="button" className="textlink" onClick={sendPlain}>링크만 보내기</button>를 누르면 {WHO[who]}께서 답을 다시 보내 주셔야 해요.</p>}
        <Link className="textlink" href={`${path}&call=1`}>통화 중이면 내가 대신 누르기</Link>
        {notice && <p className="notice" role="status">{notice}</p>}
      </div>
    </section>
  );
}
