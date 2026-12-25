"use client";
import { useEffect, useRef, useState } from "react";
import { BEATS, calmPlease, drumFor, type Beat } from "@/lib/drama";
import { ART } from "./still-cut";
import { Sfx } from "./subtitle-scene";

// 부모님 답이 처음 도착했을 때 한 번만 보여 준다. 자막을 켜야 고르신 말이 보인다.
export function Arrival({ who, name, onOpen }: { who: keyof typeof ART; name: string; onOpen: () => void }) {
  const [step, setStep] = useState<"off" | Beat>("off");
  const timers = useRef<number[]>([]);
  const audio = useRef<AudioContext | null>(null);
  const clear = () => { timers.current.forEach((t) => window.clearTimeout(t)); timers.current = []; };
  useEffect(() => () => { clear(); void audio.current?.close().catch(() => {}); }, []);
  const art = ART[who];
  const play = () => {
    if (step !== "off" || calmPlease()) { clear(); return onOpen(); }
    try { audio.current = new AudioContext(); audio.current.resume().catch(() => {}); } catch { /* 소리 없이 이어 간다 */ }
    let at = 0;
    for (const beat of BEATS) {
      timers.current.push(window.setTimeout(() => { setStep(beat[0]); drumFor(audio.current, beat); }, at));
      at += beat[1];
    }
    timers.current.push(window.setTimeout(onOpen, at));
  };
  return (
    <section className="drama arrival" aria-label={`${name} 자막 도착`}>
      <div className="drama-title" role="status"><h1>자막이 도착했어요</h1><p className="what">{name}께서 직접 고르신 말이에요.</p></div>
      <div className={`scene ${step}${step === "b3" ? " shock" : ""}${art ? "" : " words"}`}>
        <div className="cam">
          {art ? <>
            <img src={`/scene/${art}.svg`} width={780} height={808} alt={`전화를 받는 ${name} 그림`} />
            <img className="calm" src={who === "f" ? "/scene/dad-calm.svg" : "/scene/calm.svg"} width={780} height={808} alt="" />
            <img className="true" src={who === "f" ? "/scene/dad-true.svg" : "/scene/true.svg"} width={780} height={808} alt="" />
          </> : <p>“괜찮다~”</p>}
        </div>
        <Sfx />
      </div>
      <div className="drama-go"><button type="button" className={step === "off" ? "cc" : "cc quiet"} onClick={play}>{step === "off" ? `${name} 자막 켜기` : "건너뛰기"}</button></div>
    </section>
  );
}
