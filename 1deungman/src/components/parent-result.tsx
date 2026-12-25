"use client";
import { useState } from "react";
import type { Group } from "@/lib/data";
import { genrankQuestion } from "@/lib/site";
import { weekStart } from "@/lib/week";
import { coveredBy, rerank } from "@/lib/engine.mjs";
import { kindQuote, WHO } from "@/lib/family.mjs";
import { Character } from "./character";

// 부모님이 다 고르신 뒤: 어떤 제품이 나왔는지, 하신 말씀마다 무엇이 맞는지 보여 준다. 값은 보여 주지 않는다.
export function ParentResult({ group, who, chosen, says, room = null, liked = null, after }: { group: Group; who: keyof typeof WHO; chosen: string[]; says: Record<string, string>; room?: string | null; liked?: string | null; after?: React.ReactNode }) {
  // 자녀가 따로 묻지 않아도 되게, 같은 화면에서 제품까지 고르신다. 후보는 자녀 화면과 같은 위에서 셋이다.
  const list = rerank(group.products, Object.fromEntries(chosen.map((k) => [k, 2]))).slice(0, 3).map((r) => group.products.find((p) => p.id === r.id)!);
  const [at, setAt] = useState(Math.max(0, list.findIndex((p) => p.id === liked)));
  const [yes, setYes] = useState(liked);
  const [busy, setBusy] = useState(false), [bad, setBad] = useState(false);
  const best = list[at];
  const pick = async (product: string | null) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/room/${room}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ do: "pick", product }) });
      setBad(!res.ok);
      if (res.ok) { setYes(product); window.scrollTo(0, 0); }
    } catch { setBad(true); }
    setBusy(false);
  };
  return (
    <div className="parent-result">
      {room && <p className="ask-thanks">{yes ? "잘 전해졌어요!" : "하나만 더요!"}</p>}
      <h2><small>{WHO[who]}{yes === best.id ? "께서 고르신 제품" : ` 말씀에는 ${at ? "이것도" : "이게"} 맞아요`}</small>{best.name}</h2>
      <div className="see-stage"><Character kind={group.slug} mood="joy" color="#8fdca6" /></div>
      {room && (yes === best.id ? <div className="see-go"><p className="stamp yes" role="status">좋다, 이걸로! 자녀분께 전했어요.</p><p className="ask-hint">이제 닫으셔도 돼요. 이 링크는 계속 열려요.</p><button type="button" className="textlink" disabled={busy} onClick={() => pick(null)}>다른 제품 볼래</button></div>
        : <div className="see-go"><button type="button" className="big" disabled={busy} onClick={() => pick(best.id)}>좋다, 이걸로</button>{list.length > 1 && <button type="button" className="big plain" disabled={busy} onClick={() => setAt((at + 1) % list.length)}>다른 거 볼래 ({at + 1}/{list.length})</button>}</div>)}
      {bad && <p className="ask-wait bad" role="alert">못 보냈어요. 한 번만 더 눌러 주세요.</p>}
      <ul>
        {chosen.map((k) => {
          const by = !best.s[k] && coveredBy(best, k, chosen);
          const quote = kindQuote(best, [k]);
          const seen = best.seen[k]?.mentions ?? 0;
          const answers = group.situations.find((s) => s.key === k)?.answers;
          return (
            <li key={k}>
              <h3>“{says[k]}”</h3>
              {quote && <blockquote>{quote.text}<cite>AI({quote.ai})가 한 말이에요.</cite></blockquote>}
              <p>{seen ? <>이 얘기로 AI에게 물었더니, <a href={genrankQuestion(k)} target="_blank" rel="noreferrer">답 {answers}개</a> 중 <b>{seen}개</b>에 이 제품이 나왔어요.</> : by ? <>값까지 함께 물어봤어요. <a href={genrankQuestion(by)} target="_blank" rel="noreferrer">“{group.situations.find((s) => s.key === by)?.question}”</a>에 나온 제품이에요.</> : "이 말씀으로 물은 답에는 이 제품 이름이 없었어요. 자녀분이 사기 전에 한 번 더 확인할 거예요."}</p>
            </li>
          );
        })}
      </ul>
      <p className="ask-hint small">출처: GenRank.com, 측정 주 {weekStart}</p>
      <p className="ask-hint">아직 산 건 아니에요. 같이 보고 정하시면 돼요.</p>
      {yes && after}
    </div>
  );
}
