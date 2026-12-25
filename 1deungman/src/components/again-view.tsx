"use client";
import Link from "next/link";
import { useState } from "react";
import { WHO } from "@/lib/family.mjs";
import { AFTER } from "@/lib/sequel.mjs";
import { moodOf } from "@/lib/faces";
import { PassOn } from "./pass-on";
import { ShowPhoto } from "./show-photo";
import { Portrait } from "./portrait";

// 부모님이 보는 제2화. 누를 것은 두 개뿐이다. id가 없으면 저장하지 않는 예시 화면이다.
export function AgainView({ id, who, keys, product, thing, said, first, show = null }: { id: string | null; who: keyof typeof WHO; keys: string[]; product: string; thing: string; said: string; first: keyof typeof AFTER | null; show?: string | null }) {
  const [after, setAfter] = useState(first);
  const [busy, setBusy] = useState(false);
  const [bad, setBad] = useState(false), [notYet, setNotYet] = useState(false);
  const say = async (word: keyof typeof AFTER) => {
    if (!id) return setAfter(word);
    setBusy(true);
    try {
      const res = await fetch(`/api/room/${id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ do: "say", word }) });
      setBad(!res.ok);
      if (res.ok) { setAfter(word); window.scrollTo(0, 0); }
    } catch { setBad(true); }
    setBusy(false);
  };
  return (
    <div className="ask-page again">
      <p className="ask-to">{WHO[who]}, 제2화예요.{!id && " (예시 화면이라 저장하지 않아요)"}</p>
      <h1>써 보니까 어떠세요?</h1>
      <div className="again-sub" role="status">
        <Portrait who={who} mood={after === "still" ? "true" : after === "ok" ? "calm" : moodOf(keys)} />
        <p>{product}</p>
        {said && <p className={after ? "was" : ""}><small>제1화</small> 괜찮다~ <b>({said})</b></p>}
        <p><small>제2화</small> 괜찮다~ <b>({after ? AFTER[after] : "골라 주세요"})</b></p>
      </div>
      {after ? <>
        <p className="ask-thanks">{id ? "잘 전해졌어요!" : "이렇게 전해져요!"}</p>
        <p className="ask-hint">{id ? "닫으셔도 돼요. 이 링크는 계속 열려요." : "자녀 화면에 제2화 자막이 도착해요."}</p>
        <button type="button" className="textlink" onClick={() => setAfter(null)}>다시 고를래</button>
        {id && <ShowPhoto room={id} who={who} thing={thing} first={show} />}
        {id && <PassOn who={who} />}
        {!id && <p className="ask-hint"><Link href="/">처음으로</Link></p>}
      </> : <div className="see-go">
        <button type="button" className="big" disabled={busy} onClick={() => say("ok")}>{AFTER.ok}</button>
        <button type="button" className="big plain" disabled={busy} onClick={() => say("still")}>{AFTER.still}</button>
        {id && <button type="button" className="textlink" onClick={() => setNotYet(true)}>아직 안 왔어</button>}
        {notYet && <p className="ask-hint" role="status">알겠어요. 받아서 써 보시고 이 화면을 다시 열어 주세요.</p>}
      </div>}
      {bad && <p className="ask-wait bad" role="alert">못 보냈어요. 한 번만 더 눌러 주세요.</p>}
    </div>
  );
}
