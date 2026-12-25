"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { moodOf, type Who } from "@/lib/faces";
import { josa, MAX_SAYS, WHO } from "@/lib/family.mjs";
import { winner } from "@/lib/score.mjs";
import { shareLink } from "@/lib/share";
import { Boast } from "./boast";
import { Portrait } from "./portrait";

interface Score { mine: One; said: string[]; first: One | null }
type One = { hits: number; picks: number; score: number };
const KEY = "only-first:vs";

export function DuelView({ id, who, thing, says, total, first }: { id: string; who: Who; thing: string; says: Record<string, string>; total: number; first: boolean }) {
  const name = WHO[who], obj = josa(name, "을", "를");
  const [guess, setGuess] = useState<string[]>([]);
  const [score, setScore] = useState<Score | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  // 한 번 채점한 결과는 이 브라우저에 남겨 다시 와도 같은 결과를 본다.
  useEffect(() => { try { const v = JSON.parse(localStorage.getItem(KEY) || "{}")[id]; if (v && Array.isArray(v.said) && typeof v.mine?.score === "number") setScore(v); } catch { /* 새로 한다 */ } }, [id]);
  // 형제가 받는 링크도 이것 하나다. 맞혀 본 뒤에는 사러 갈 날과 비용을 정하는 화면으로 이어진다.
  const [deal, setDeal] = useState<string | null>(null);
  useEffect(() => {
    if (!score) return;
    const look = async () => { try { const res = await fetch(`/api/duel/${id}`); if (res.ok) setDeal((await res.json()).deal); } catch { /* 다음에 다시 본다 */ } };
    look(); document.addEventListener("visibilitychange", look);
    return () => document.removeEventListener("visibilitychange", look);
  }, [id, score]);
  const check = async () => {
    setBusy(true);
    try {
      const res = await fetch(`/api/duel/${id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ guess }) });
      if (!res.ok) throw new Error();
      const got: Score = await res.json();
      try { localStorage.setItem(KEY, JSON.stringify({ ...Object.fromEntries(Object.entries(JSON.parse(localStorage.getItem(KEY) || "{}")).filter(([k]) => k !== id).slice(-9)), [id]: got })); } catch { /* 이번에만 보인다 */ }
      setScore(got); setNotice(""); window.scrollTo(0, 0);
    } catch { setNotice("채점하지 못했어요. 잠시 뒤 다시 눌러 주세요."); }
    setBusy(false);
  };
  const share = async () => setNotice(await shareLink(`${name} 속말 맞히기`, `나는 ${name} 속말 맞히기 ${score!.mine.score}점.${score!.first ? ` 너는 ${score!.first.score}점!` : ""}`, window.location.href));
  if (score) {
    const { mine, first: theirs } = score;
    const verdict = theirs ? winner(mine.score, theirs.score) : mine.score === 100 ? "다 맞혔어요!" : mine.hits ? `${mine.score}점이에요` : "하나도 못 맞혔어요";
    return (
      <article className="vs">
        <h1>{verdict}</h1>
        <Portrait who={who} mood={moodOf(score.said)} />
        <p className="vs-sub">괜찮다~ <b>({score.said.map((k) => says[k]).join(", ")})</b></p>
        <dl><div><dt>나</dt><dd>{mine.score}점<small>{mine.picks}개 찍어 {mine.hits}개</small></dd></div>{theirs && <div><dt>보낸 사람</dt><dd>{theirs.score}점<small>{theirs.picks}개 찍어 {theirs.hits}개</small></dd></div>}</dl>
        {theirs && mine.score > theirs.score && <Boast who={who} mine={mine.score} theirs={theirs.score} />}
        <p>{name}께서 {thing} 때문에 직접 고르신 속말 {total}개예요.</p>
        <p className="fine">점수는 맞힌 말 ÷ (고르신 말 + 헛짚은 말)이에요. 많이 찍는다고 오르지 않아요.</p>
        {deal && <Link className="big" href={`/deal/${deal}`}>언제 사러 갈지 같이 정하기</Link>}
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
      <p>{name}께서 {thing} 고르면서 속말을 {total}개 고르셨어요. 뭐라고 하셨을까요? {MAX_SAYS}개까지 찍을 수 있지만, 헛짚으면 점수가 깎여요.{first && " 보낸 사람 점수는 찍고 나면 보여요."}</p>
      <div className="pills">{Object.entries(says).map(([k, text]) => <button key={k} type="button" aria-pressed={guess.includes(k)} disabled={full && !guess.includes(k)} onClick={() => setGuess(guess.includes(k) ? guess.filter((x) => x !== k) : [...guess, k])}>{text}</button>)}</div>
      <button type="button" className="cc" disabled={!guess.length || busy} onClick={check}>{guess.length ? `${name} 자막 켜기` : "하나를 찍어 주세요"}</button>
      {notice && <p role="alert">{notice}</p>}
    </article>
  );
}
