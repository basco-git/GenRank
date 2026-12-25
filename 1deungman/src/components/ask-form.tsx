"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { encodeWeights } from "@/lib/engine.mjs";
import { ASK, MAX_SAYS, toggleSay, WHO } from "@/lib/family.mjs";
import { hear } from "@/lib/hear.mjs";
import type { Group } from "@/lib/data";
import { shareLink } from "@/lib/share";
import { Listener } from "./listener";
import { useLiveGroup } from "./live-group";
import { ParentResult } from "./parent-result";
import { PassOn } from "./pass-on";

export function AskForm({ slug, group: stored, name, keys, who, call, room, said, liked }: { slug: keyof typeof ASK; group: Group; name: string; keys: string[]; who: keyof typeof WHO; call: boolean; room: string | null; said: string[]; liked: string | null }) {
  const ask = ASK[slug] as { question: string; example: string; only?: string; says: Record<string, string> };
  const { group } = useLiveGroup(stored); // 자녀 화면과 같은 순위로 결과를 보여 준다
  const [chosen, setChosen] = useState<string[]>(said);
  const [notice, setNotice] = useState("");
  const [sent, setSent] = useState(false);
  const [words, setWords] = useState("");
  const [heard, setHeard] = useState<string[] | null>(null);
  const listen = () => {
    const keys = hear(slug, words);
    setHeard(keys);
    if (keys.length) { choose(keys); setSent(false); setNotice(""); }
  };
  const path = `/answer/${slug}?who=${who}&w=${encodeWeights(keys, Object.fromEntries(chosen.map((k) => [k, 2])))}`;
  const [state, setState] = useState<"idle" | "sending" | "done" | "failed">(room && !call && said.length ? "done" : "idle");
  // 아직 안 보내고 나갔다 와도 누른 말이 남아 있게 이 브라우저에 적어 둔다. 보낸 뒤에는 서버에 있는 답이 먼저다.
  const draft = `only-first:draft:${room ?? `${slug}:${who}`}`;
  useEffect(() => { if (!said.length) try { const v = JSON.parse(localStorage.getItem(draft) || "[]"); if (Array.isArray(v)) setChosen(v.filter((k) => Object.hasOwn(ask.says, k)).slice(0, MAX_SAYS)); } catch { /* 처음부터 고른다 */ } }, []); // eslint-disable-line react-hooks/exhaustive-deps -- 처음 한 번만
  const choose = (next: string[]) => { setChosen(next); try { localStorage.setItem(draft, JSON.stringify(next)); } catch { /* 이번에만 남는다 */ } };
  // 다 고르신 뒤 화면을 열어 두셨으면, 자녀가 다음으로 넘어갔을 때 이 화면도 따라간다.
  const router = useRouter();
  useEffect(() => {
    if (!room || state !== "done") return;
    const look = () => { if (!document.hidden) router.refresh(); };
    const t = setInterval(look, 15_000);
    document.addEventListener("visibilitychange", look);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", look); };
  }, [room, state, router]);
  // 답을 맡아 두는 곳으로 바로 보낸다. 부모님은 복사하거나 다시 보낼 필요가 없다.
  const deliver = async () => {
    setState("sending");
    try {
      const code = encodeWeights(keys, Object.fromEntries(chosen.map((k) => [k, 2])));
      const res = await fetch(`/api/room/${room}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) });
      if (res.ok && call) return window.location.replace(`/room/${room}`); // 자녀가 대신 눌렀으면 바로 결과로
      setState(res.ok ? "done" : "failed");
      if (res.ok) window.scrollTo(0, 0);
    } catch { setState("failed"); }
  };
  const full = chosen.length >= MAX_SAYS;
  const send = async () => {
    const said = chosen.map((k) => `“${ask.says[k]}”`).join(", ");
    const message = await shareLink(`${name} 답장`, `${name}, 나는 ${said}`, window.location.origin + path);
    setNotice(message);
    setSent(true);
  };
  if (state === "done") return (
    <section className="ask-form ask-done" role="status">
      <ParentResult key={chosen.join()} group={group} who={who} chosen={chosen} says={ask.says} room={room} liked={[...chosen].sort().join() === [...said].sort().join() ? liked : null} after={<PassOn who={who} />} />
      <button type="button" className="textlink" onClick={() => setState("idle")}>말을 다시 고를래</button>
    </section>
  );
  return (
    <section className="ask-form">
      <Listener kind={slug} chosen={chosen} says={ask.says} />
      <p className="ask-hint">맞는 말을 누르시면 자막이 달려요. {MAX_SAYS}개까지 돼요.</p>
      <div className="ask-says">
        {Object.entries(ask.says).map(([k, text]) => {
          const on = chosen.includes(k);
          return <button key={k} type="button" aria-pressed={on} disabled={!on && full && k !== ask.only} onClick={() => { choose(toggleSay(ask, chosen, k)); setNotice(""); setSent(false); }}>{text}</button>;
        })}
      </div>
      <form className="ask-words" onSubmit={(e) => { e.preventDefault(); listen(); }}>
        <label htmlFor="words">여기 없으면 편하게 적어 주세요</label>
        <textarea id="words" rows={2} maxLength={200} value={words} onChange={(e) => { setWords(e.target.value); setHeard(null); }} placeholder={`예: ${ask.example}`} />
        <small>자판의 마이크를 누르면 말로도 돼요. 이 앱은 적은 글을 보내거나 저장하지 않아요.</small>
        <button type="submit" disabled={!words.trim()}>이 말로 고르기</button>
        <p role="status">{heard && (heard.length ? <>이렇게 알아들었어요: <b>{heard.map((k) => `“${ask.says[k]}”`).join(", ")}</b>. 다르면 위에서 고쳐 주세요.</> : "잘 못 알아들었어요. 위에서 비슷한 말을 골라 주시겠어요?")}</p>
      </form>
      {chosen.length === 0 ? <p className="ask-wait">하나를 누르면 보낼 수 있어요.</p>
        : room ? <button type="button" className="big" onClick={deliver} disabled={state === "sending"}>{state === "sending" ? "보내는 중…" : "이 자막 보내기"}</button>
        : call ? <Link className="big" href={path}>{WHO[who]}한테 맞는 {name} 보기</Link>
        : <button type="button" className="big" onClick={send}>{sent ? "다시 보내기" : "이 자막 보내기"}</button>}
      {state === "failed" && <p className="ask-wait bad" role="alert">못 보냈어요. 한 번만 더 눌러 주세요.</p>}
      {notice && <p className="notice" role="status">{notice}</p>}
      {sent && !call && <ParentResult group={group} who={who} chosen={chosen} says={ask.says} />}
    </section>
  );
}
