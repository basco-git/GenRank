"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { moodOf, type Who } from "@/lib/faces";
import { josa, MAX_SAYS, WHO } from "@/lib/family.mjs";
import { shareLink } from "@/lib/share";
import { Portrait } from "./portrait";

interface Score { hits: number; said: string[]; first: number | null }
const KEY = "only-first:vs";

export function DuelView({ id, who, thing, says, total, first }: { id: string; who: Who; thing: string; says: Record<string, string>; total: number; first: number | null }) {
  const name = WHO[who], obj = josa(name, "을", "를");
  const [guess, setGuess] = useState<string[]>([]);
  const [score, setScore] = useState<Score | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  // 한 번 채점한 결과는 이 브라우저에 남겨 다시 와도 같은 결과를 본다.
  useEffect(() => { try { const v = JSON.parse(localStorage.getItem(KEY) || "{}")[id]; if (v && Array.isArray(v.said)) setScore(v); } catch { /* 새로 한다 */ } }, [id]);
  const check = async () => {
    setBusy(true);
    try {
      const res = await fetch(`/api/duel/${id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ guess }) });
      if (!res.ok) throw new Error();
      const got: Score = await res.json();
      try { localStorage.setItem(KEY, JSON.stringify({ [id]: got })); } catch { /* 이번에만 보인다 */ }
      setScore(got); setNotice(""); window.scrollTo(0, 0);
    } catch { setNotice("채점하지 못했어요. 잠시 뒤 다시 눌러 주세요."); }
    setBusy(false);
  };
  const share = async () => setNotice(await shareLink(`${name} 속말 맞히기`, `나는 ${name} 속말 ${total}개 중 ${score!.hits}개 맞혔어.${score!.first === null ? "" : ` 너는 ${score!.first}개!`}`, window.location.href));
  if (score) {
    const { hits } = score;
    const verdict = score.first === null ? (hits === total ? "다 맞혔어요!" : hits ? `${total}개 중 ${hits}개 맞혔어요` : "하나도 못 맞혔어요") : hits > score.first ? "이겼어요!" : hits === score.first ? "비겼어요" : "졌어요";
    return (
      <article className="vs">
        <h1>{verdict}</h1>
        <Portrait who={who} mood={moodOf(score.said)} />
        <p className="vs-sub">괜찮다~ <b>({score.said.map((k) => says[k]).join(", ")})</b></p>
        <dl><div><dt>나</dt><dd>{hits}개</dd></div>{score.first !== null && <div><dt>보낸 사람</dt><dd>{score.first}개</dd></div>}</dl>
        <p>{name}께서 {thing} 때문에 직접 고르신 속말 {total}개예요.</p>
        <div className="actions"><button type="button" className="go" onClick={share}>내 점수 알리기</button><Link href={`/?who=${who}#send`}>나도 {name}께 여쭤보기</Link></div>
        {notice && <p role="status">{notice}</p>}
      </article>
    );
  }
  const full = guess.length >= MAX_SAYS;
  return (
    <article className="vs">
      <h1>너는 {obj} 얼마나 알아?</h1>
      <Portrait who={who} />
      <p className="vs-sub">괜찮다~ <b>(맞혀 보세요)</b></p>
      <p>{name}께서 {thing} 고르면서 속말을 {total}개 고르셨어요. 뭐라고 하셨을까요? {MAX_SAYS}개까지 찍을 수 있어요.{first !== null && " 보낸 사람 점수는 찍고 나면 보여요."}</p>
      <div className="pills">{Object.entries(says).map(([k, text]) => <button key={k} type="button" aria-pressed={guess.includes(k)} disabled={full && !guess.includes(k)} onClick={() => setGuess(guess.includes(k) ? guess.filter((x) => x !== k) : [...guess, k])}>{text}</button>)}</div>
      <button type="button" className="cc" disabled={!guess.length || busy} onClick={check}>{guess.length ? `${name} 자막 켜기` : "하나를 찍어 주세요"}</button>
      {notice && <p role="alert">{notice}</p>}
    </article>
  );
}
