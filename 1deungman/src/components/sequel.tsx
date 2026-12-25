"use client";
import Link from "next/link";
import { useState } from "react";
import type { Group } from "@/lib/data";
import { WHO } from "@/lib/family.mjs";
import { AFTER, daysLeft, dueText } from "@/lib/sequel.mjs";
import { shareLink } from "@/lib/share";

export interface SequelState { product: string; at: string; after: keyof typeof AFTER | null }

// 제2화: 샀다고 누르면 2주 뒤 여쭤볼 날을 잡고, 부모님 소감이 오면 여기에 뜬다.
export function Sequel({ id, who, group, best, sequel, onChange }: { id: string; who: keyof typeof WHO; group: Group; best: { id: string; name: string }; sequel: SequelState | null; onChange: (s: SequelState | null) => void }) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const name = WHO[who];
  const buy = async (product: string | null) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/room/${id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ do: "buy", product }) });
      if (res.ok) { onChange((await res.json()).sequel); setNotice(""); } else setNotice("저장하지 못했어요. 잠시 뒤 다시 눌러 주세요.");
    } catch { setNotice("저장하지 못했어요. 잠시 뒤 다시 눌러 주세요."); }
    setBusy(false);
  };
  if (!sequel) return (
    <section className="sequel">
      <h2>다음 이야기</h2>
      <p className="sequel-line">제2화 “써 보니까 어떠세요?”</p>
      <p>사셨으면 눌러 두세요. 2주 뒤에 {name}께 정말 괜찮은지 여쭤볼 날을 잡아 드려요.</p>
      <div className="actions"><button type="button" className="go" disabled={busy} onClick={() => buy(best.id)}>{best.name} 샀어요</button></div>
      {notice && <p className="notice" role="status">{notice}</p>}
    </section>
  );
  const product = group.products.find((p) => p.id === sequel.product)?.name ?? `새 ${group.name}`;
  const left = daysLeft(sequel.at);
  const send = async () => setNotice(await shareLink(`${name}, 써 보니까 어떠세요?`, `${name}, 새 ${group.name} 써 보니까 어떠세요? 한 번만 눌러 주세요!`, `${window.location.origin}/again/${id}`));
  return (
    <section className="sequel">
      <h2>{sequel.after ? `${name} 제2화 자막이 도착했어요` : left ? `제2화까지 ${left}일` : "오늘은 제2화 하는 날"}</h2>
      {sequel.after ? <>
        <p className="sequel-line">괜찮다~ <b>({AFTER[sequel.after]})</b></p>
        <p>{sequel.after === "ok" ? `${product}, 잘 고르셨어요. 이번 “괜찮다”는 진짜예요.` : `${product}만으로는 덜 풀리셨나 봐요. 무엇이 불편하신지 다시 여쭤보세요.`}</p>
        <div className="actions">{sequel.after === "still" && <Link className="go" href={`/ask/${group.slug}?who=${who}&r=${id}&call=1`}>통화하면서 다시 고르기</Link>}<Link className={sequel.after === "ok" ? "go" : ""} href="/#send">다른 가전 여쭤보기</Link></div>
      </> : <>
        <p className="sequel-line">“써 보니까 어떠세요?”</p>
        <p>{left ? `${dueText(sequel.at)}에 ${name}께 링크를 보내세요. 이 화면은 산 날부터 30일 동안 열려요.` : `${product}, 써 보니 어떠신지 여쭤볼 때예요.`}</p>
        <div className="actions">
          {left > 0 && <a className="go" href={`/api/room/${id}/calendar`}>내 달력에 담기</a>}
          <button type="button" className={left ? "" : "go"} onClick={send}>{left ? "지금 바로 여쭤보기" : `${name}께 제2화 보내기`}</button>
          <button type="button" className="textlink" disabled={busy} onClick={() => buy(null)}>아직 안 샀어요</button>
        </div>
      </>}
      {notice && <p className="notice" role="status">{notice}</p>}
    </section>
  );
}
