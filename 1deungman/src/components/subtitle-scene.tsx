"use client";
import { useEffect, useRef, useState } from "react";
import { BEATS, calmPlease, drumFor, type Beat } from "@/lib/drama";
import { Character } from "./character";

// 첫 화면: 엄마의 겉말에 자막을 켜면 속말이 보이고 1등이 바뀐다. 박자는 lib/drama.ts
const SPLIT = 650, LETTER = 95, FALL = 750;

export const Sfx = () => <><span className="sfx s1" aria-hidden="true">두</span><span className="sfx s2" aria-hidden="true">두</span><span className="sfx s3" aria-hidden="true">둥!</span></>;

interface Pick { name: string; mentions: number }

export function SubtitleScene({ kind, inner, favorite, winner, answers, source, more, children }: {
  kind: string; inner: string; favorite: Pick; winner: Pick; answers: number; source: string; more: React.ReactNode; children: React.ReactNode;
}) {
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
    for (let i = 1; i <= words.length; i++) { then(() => setTyped(i)); at += LETTER; }
    at += 400;
    if (!same) { then(() => setStep("fall")); at += FALL; }
    then(finish);
  };
  const reset = () => { clear(); setTyped(0); setStep("off"); };
  const on = step === "on", off = step === "off";
  const shock = !off && step !== "b1" && step !== "b2";
  const look = step === "fall" || on ? "cut" : step;

  return (
    <section className="drama" aria-label="예시 장면">
      <div className="drama-title">{children}</div>
      <div className={`scene ${look}${shock ? " shock" : ""}`}>
        <div className="cam">
          <img src="/scene/mom.svg" width={780} height={808} alt="가족사진이 걸린 거실에서 전화를 받는 엄마" />
          <img className="calm" src="/scene/calm.svg" width={780} height={808} alt="" />
          <img className="true" src="/scene/true.svg" width={780} height={808} alt="" />
        </div>
        <Sfx />
        <div className="insert"><img src="/scene/wrist.svg" width={780} height={412} alt={shock ? "손목에 파스를 붙이고 청소기를 쥔 엄마의 손" : ""} /><span className="ache" aria-hidden="true">욱신</span></div>
      </div>
      <div className="subs"><p>괜찮다~ 아무거나 사.</p><p className="inner" aria-hidden={!on}>{words.slice(0, typed)}</p></div>
      <div className="drama-go">
        <button type="button" className={off ? "cc" : "cc quiet"} onClick={off ? play : on ? reset : finish}>{off ? "엄마 자막 켜기" : on ? "자막 끄고 다시 보기" : "건너뛰기"}</button>
        <button type="button" className="sound" onClick={() => { loudNow.current = !loud; setLoud(!loud); }}>{loud ? "소리 끄기" : "소리 켜기"}</button>
      </div>
      <div className="cast" role="status">
        <div className={`cast-one${step === "fall" ? " falls" : ""}`} hidden={on}>
          <Character kind={kind} mood={step === "fall" ? "shock" : "smug"} />
          <div><p>“아무거나”를 믿으면</p><h2>{favorite.name}</h2><p>AI 추천 종합 1등</p></div>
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
