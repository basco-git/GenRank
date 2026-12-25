"use client";
import { useEffect, useRef, useState } from "react";
import { BEATS, calmPlease, drumFor, type Beat } from "@/lib/drama";
import { base, face, moodOf, type Who } from "@/lib/faces";
import { WHO } from "@/lib/family.mjs";
import { Character } from "./character";

// 첫 화면: 엄마의 겉말에 자막을 켜면 속말이 보이고 1등이 바뀐다. 박자는 lib/drama.ts
// 속말은 글자 수와 상관없이 같은 시간(WRITE) 안에 다 쓴다. 그래야 세 편의 길이가 같다.
const SPLIT = 600, WRITE = 800, FALL = 650;
// 편마다 말하지 않은 까닭을 보여 주는 두 번째 그림
const INSERT: Record<Who, { src: string; sfx: string; alt: string }> = {
  m: { src: "/scene/wrist.svg", sfx: "욱신", alt: "손목에 파스를 붙이고 청소기를 쥔 엄마의 손" },
  f: { src: "/scene/tiny.svg", sfx: "깨알깨알", alt: "글씨와 단추가 깨알 같은 휴대폰 앞에서 머뭇거리는 아빠의 손" },
  p: { src: "/scene/half.svg", sfx: "반만 보여", alt: "이불 속에 나란히 누운 두 분에게 문틀에 가려 반만 보이는 거실 TV" },
};

export const Sfx = () => <><span className="sfx s1" aria-hidden="true">두</span><span className="sfx s2" aria-hidden="true">두</span><span className="sfx s3" aria-hidden="true">둥!</span></>;

interface Pick { name: string; mentions: number }

export interface Episode { who: Who; thing: string; kind: string; say: string; inner: string; innerKey: string; favorite: Pick; winner: Pick; answers: number; source: string; more: React.ReactNode }

export function SubtitleScene({ episodes }: { episodes: Episode[] }) {
  const [at, setAt] = useState(0);
  const { who, thing, kind, say, inner, innerKey, favorite, winner, answers, source, more } = episodes[at];
  const insert = INSERT[who];
  const [step, setStep] = useState<"off" | Beat | "cut" | "fall" | "on">("off");
  const [typed, setTyped] = useState(0);
  const [loud, setLoud] = useState(true);
  const loudNow = useRef(true);
  const audio = useRef<AudioContext | null>(null);
  const timers = useRef<number[]>([]);
  const same = favorite.name === winner.name;
  const words = `(${inner})`;
  const clear = () => { timers.current.forEach((t) => window.clearTimeout(t)); timers.current = []; };
  useEffect(() => () => { clear(); void audio.current?.close().catch(() => {}); }, []);

  const finish = () => { clear(); setTyped(words.length); setStep("on"); };
  const play = () => {
    clear();
    if (calmPlease()) return finish();
    try { audio.current ??= new AudioContext(); audio.current.resume().catch(() => {}); } catch { /* 소리 없이 이어 간다 */ }
    let at = 0;
    const then = (fn: () => void) => { timers.current.push(window.setTimeout(fn, at)); };
    for (const beat of BEATS) {
      then(() => { setStep(beat[0]); if (loudNow.current) drumFor(audio.current, beat); });
      at += beat[1];
    }
    then(() => setStep("cut"));
    at += SPLIT;
    for (let i = 1; i <= words.length; i++) { then(() => setTyped(i)); at += WRITE / words.length; }
    at += 350;
    if (!same) { then(() => setStep("fall")); at += FALL; }
    then(finish);
  };
  const reset = () => { clear(); setTyped(0); setStep("off"); };
  const turnTo = (i: number) => { reset(); setAt(i); window.dispatchEvent(new CustomEvent("only-first:who", { detail: episodes[i].who })); };
  const on = step === "on", off = step === "off";
  const shock = !off && step !== "b1" && step !== "b2";
  const look = step === "fall" || on ? "cut" : step;

  return (
    <section className="drama" aria-label="예시 장면">
      <div className="drama-title">
        <div className="eps" role="group" aria-label="누구 편을 볼까요">{episodes.map((e, i) => <button key={e.who} type="button" aria-pressed={i === at} onClick={() => turnTo(i)}>{WHO[e.who]} 편</button>)}<span>{thing}</span></div>
        <h1>{who === "p" ? "두 분은" : `${WHO[who]}는`} 괜찮다고 했다</h1>
        <p className="what">링크로 부모님 속말을 듣고, 맞는 가전을 찾아요.</p>
      </div>
      <div className={`scene ${who} ${look}${shock ? " shock" : ""}`}>
        <div className="cam">
          <img src={base(who)} width={780} height={808} alt={`가족사진이 걸린 거실에서 전화를 받는 ${WHO[who]}`} />
          <img className="calm" src={face(who, "calm")} width={780} height={808} alt="" />
          <img className="true" src={face(who, moodOf([innerKey]))} width={780} height={808} alt="" />
        </div>
        <Sfx />
        <div className="insert"><img key={who} src={insert.src} width={780} height={412} alt={shock ? insert.alt : ""} /><span className="ache" aria-hidden="true">{insert.sfx}</span></div>
      </div>
      <div className="subs"><p>{say}</p><p className="inner" aria-hidden={!on}>{words.slice(0, typed)}</p></div>
      <div className="drama-go">
        <button type="button" className={off ? "cc" : "cc quiet"} onClick={off ? play : on ? reset : finish}>{off ? `${WHO[who]} 자막 켜기` : on ? "자막 끄고 다시 보기" : "건너뛰기"}</button>
        <button type="button" className="sound" onClick={() => { loudNow.current = !loud; setLoud(!loud); }}>{loud ? "소리 끄기" : "소리 켜기"}</button>
      </div>
      <div className="cast" role="status">
        <div className={`cast-one${step === "fall" ? " falls" : ""}`} hidden={on}>
          <Character kind={kind} mood={step === "fall" ? "shock" : "smug"} />
          <div><p>“괜찮다”를 믿으면</p><h2>{favorite.name}</h2><p>AI 추천 종합 1등</p></div>
        </div>
        <div className="cast-one" hidden={!on}>
          <Character kind={kind} mood="joy" color="#8fdca6" />
          <div><p>자막까지 읽으면</p><h2>{winner.name}</h2>
            <p><a href={source} target="_blank" rel="noreferrer">AI 답 {answers}개</a> 중 <b>{winner.mentions}번</b>{same ? ". 이번엔 종합 1등이 여기서도 1등이에요." : <> 나왔고, {favorite.name} 이름은 <b>{favorite.mentions}번</b></>}</p></div>
        </div>
        <div className="cast-more" hidden={!on}>{more}</div>
      </div>
    </section>
  );
}
