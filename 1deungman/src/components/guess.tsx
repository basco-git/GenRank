"use client";
import { useEffect, useState } from "react";
import { Notebook } from "./notebook";
import { duelScore } from "@/lib/score.mjs";
import { guessScore, josa, MAX_SAYS, type WHO } from "@/lib/family.mjs";

// 자녀가 찍은 답은 이 브라우저에만 둔다. 부모님 화면이나 서버로 보내지 않는다.
const KEY = "only-first:guess";
type Saved = [string, string[]][];
function read(): Saved {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(v) ? v.filter((x) => Array.isArray(x) && typeof x[0] === "string" && Array.isArray(x[1])) : [];
  } catch { return []; }
}
export const guessOf = (id: string) => read().find(([r]) => r === id)?.[1] ?? [];

export function GuessBox({ id, who, slug, name, says }: { id: string; who: keyof typeof WHO; slug: string; name: string; says: Record<string, string> }) {
  const [guess, setGuess] = useState<string[]>([]);
  useEffect(() => setGuess(guessOf(id)), [id]);
  const toggle = (k: string) => {
    const next = guess.includes(k) ? guess.filter((x) => x !== k) : [...guess, k];
    setGuess(next);
    try { localStorage.setItem(KEY, JSON.stringify([[id, next], ...read().filter(([r]) => r !== id)].slice(0, 5))); } catch { /* 저장이 막히면 맞히기만 빠진다 */ }
  };
  return (
    <section className="guess">
      <h2>나는 {josa(name, "을", "를")} 얼마나 알까?</h2>
      <p>자막이 오기 전에, {josa(name, "이", "가")} 고를 속말을 찍어 보세요. {MAX_SAYS}개까지 되지만 헛짚으면 점수가 깎여요. {name}께는 안 보여요.</p>
      <Notebook who={who} except={slug} />
      <div className="pills">{Object.entries(says).map(([k, text]) => <button key={k} type="button" aria-pressed={guess.includes(k)} disabled={!guess.includes(k) && guess.length >= MAX_SAYS} onClick={() => toggle(k)}>{text}</button>)}</div>
      {guess.length > 0 && <p role="status"><b>찍어 뒀어요.</b> 답이 오면 몇 점인지 알려 드려요.</p>}
    </section>
  );
}

export function GuessResult({ id, name, said, says, children }: { id: string; name: string; said: string[]; says: Record<string, string>; children?: React.ReactNode }) {
  const [guess, setGuess] = useState<string[]>([]);
  useEffect(() => setGuess(guessOf(id)), [id]);
  if (!guess.length) return <section className="guess-result">{children}</section>;
  const { hits, missed } = guessScore(guess, said);
  const list = (keys: string[]) => keys.map((k) => `“${says[k]}”`).join(", ");
  return (
    <section className="guess-result" role="status">
      <p>나는 {josa(name, "을", "를")} 얼마나 알까?</p>
      <h2>{hits.length === 0 ? "하나도 못 맞혔어요" : missed.length === 0 && guess.length === said.length ? "다 맞혔어요!" : `${said.length}개 중 ${hits.length}개 맞혔어요`}, {duelScore(guess, said).score}점</h2>
      <dl>
        <dt>내가 찍은 말</dt><dd>{list(guess)}</dd>
        {missed.length > 0 && <><dt>몰랐던 {name} 마음</dt><dd><b>{list(missed)}</b></dd></>}
      </dl>
      {children}
    </section>
  );
}
