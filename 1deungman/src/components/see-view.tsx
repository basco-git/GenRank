"use client";
import type { ParentDeal } from "@/lib/deal-types";
import type { Quote } from "@/lib/data";
import { topic, WHO } from "@/lib/family.mjs";
import { useState } from "react";
import { Character } from "./character";
import { useDeal } from "./deal-store";

// 부모님 화면: 제품 하나와 버튼 두 개. 값과 분담 얘기는 보여 주지 않는다.
export function SeeView({ id, first, name, quotes }: { id: string; first: ParentDeal; name: string; quotes: (Quote | null)[] }) {
  const { deal, busy, send } = useDeal(id, first);
  const [notice, setNotice] = useState("");
  const item = deal.items[deal.pick];
  const quote = quotes[deal.pick];
  const say = async (word: string) => {
    const reason = await send({ say: word, pick: deal.pick });
    setNotice(reason === null ? "" : reason === "changed" ? "그사이 제품이 바뀌었어요. 다시 보고 눌러 주세요." : "못 보냈어요. 한 번만 더 눌러 주세요.");
    if (reason === null) window.scrollTo(0, 0);
  };
  if (deal.parent) return (
    <div className="ask-page ask-done" role="status">
      <p className="ask-thanks">{deal.parent === "yes" ? "잘 전해졌어요!" : "알겠어요!"}</p>
      <p className="ask-hint">{deal.parent === "yes" ? <><b>{item.name}</b>, 이걸로 할게요.</> : "마음에 드는 게 없다고 전했어요."}</p>
      <p className="ask-hint">이제 이 화면은 닫으셔도 돼요.</p>
      <button type="button" className="textlink" disabled={busy} onClick={() => say("again")}>처음부터 다시 볼래</button>
      {notice && <p className="ask-wait bad" role="alert">{notice}</p>}
    </div>
  );
  return (
    <div className="ask-page see">
      <p className="ask-to">{WHO[deal.who]}, {topic(name)} 이거 어때요? <span className="week">({deal.pick + 1}/{deal.items.length})</span></p>
      <h1 aria-live="polite">{item.name}</h1>
      <div className="see-stage"><Character kind={deal.grp} mood="joy" color="#8fdca6" /></div>
      {quote && <blockquote>{quote.text}<cite>AI({quote.ai})가 한 말이에요.</cite></blockquote>}
      <div className="see-go">
        <button type="button" className="big" disabled={busy} onClick={() => say("yes")}>좋다, 이걸로</button>
        <button type="button" className="big plain" disabled={busy} onClick={() => say("other")}>{deal.pick + 1 < deal.items.length ? "다른 거 볼래" : "다 별로야"}</button>
      </div>
      {notice && <p className="ask-wait bad" role="alert">{notice}</p>}
    </div>
  );
}
