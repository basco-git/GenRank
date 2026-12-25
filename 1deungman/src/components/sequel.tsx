"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Group } from "@/lib/data";
import { WHO } from "@/lib/family.mjs";
import { AFTER, buyDays, daysLeft, dueText, googleCalendar, sequelTitle } from "@/lib/sequel.mjs";
import { shareLink } from "@/lib/share";
import { siteUrl } from "@/lib/site";

export interface SequelState { product: string; at: string; after: keyof typeof AFTER | null }

// 제2화: 사기 전에 살 날만 골라 두면 2주 뒤 여쭤볼 날이 잡히고, 부모님 소감이 오면 여기에 뜬다.
export function Sequel({ id, who, group, best, sequel, onChange }: { id: string; who: keyof typeof WHO; group: Group; best: { id: string; name: string }; sequel: SequelState | null; onChange: (s: SequelState | null) => void }) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [apple, setApple] = useState(false);
  useEffect(() => setApple(/iPhone|iPad|Macintosh/.test(navigator.userAgent)), []);
  const name = WHO[who];
  const buy = async (product: string | null, days = 0) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/room/${id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ do: "buy", product, days }) });
      if (res.ok) { onChange((await res.json()).sequel); setNotice(""); } else setNotice("저장하지 못했어요. 잠시 뒤 다시 눌러 주세요.");
    } catch { setNotice("저장하지 못했어요. 잠시 뒤 다시 눌러 주세요."); }
    setBusy(false);
  };
  if (!sequel) return (
    <section className="sequel" id="sequel">
      <h2>다음 이야기</h2>
      <p className="sequel-line">제2화 “써 보니까 어떠세요?”</p>
      <p>언제쯤 사실 거예요? 지금 골라 두면 그 2주 뒤가 달력에 잡혀요. 사고 나서 여기 다시 들어오지 않으셔도 돼요.</p>
      <div className="actions">{buyDays().map(([label, days]) => <button key={label} type="button" disabled={busy} onClick={() => buy(best.id, days as number)}>{label}</button>)}</div>
      {notice && <p className="notice" role="status">{notice}</p>}
    </section>
  );
  const product = group.products.find((p) => p.id === sequel.product)?.name ?? `새 ${group.name}`;
  const left = daysLeft(sequel.at);
  const here = () => `${window.location.origin}/room/${id}`;
  const keep = async () => setNotice(await shareLink(sequelTitle(name), `${dueText(sequel.at)}에 열 링크: ${sequelTitle(name)}`, here()));
  const send = async () => setNotice(await shareLink(`${name}, 써 보니까 어떠세요?`, `${name}, 새 ${group.name} 써 보니까 어떠세요? 한 번만 눌러 주세요!`, `${window.location.origin}/again/${id}?who=${who}`));
  return (
    <section className="sequel" id="sequel">
      <h2>{sequel.after ? `${name} 제2화 자막이 도착했어요` : left ? `제2화까지 ${left}일` : "오늘은 제2화 하는 날"}</h2>
      {sequel.after ? <>
        <p className="sequel-line">괜찮다~ <b>({AFTER[sequel.after]})</b></p>
        <p>{sequel.after === "ok" ? `${product}, 잘 고르셨어요. 이번 “괜찮다”는 진짜예요.` : `${product}만으로는 덜 풀리셨나 봐요. 무엇이 불편하신지 다시 여쭤보세요.`}</p>
        <div className="actions">{sequel.after === "still" && <Link className="go" href={`/ask/${group.slug}?who=${who}&r=${id}&call=1`}>통화하면서 다시 고르기</Link>}<Link className={sequel.after === "ok" ? "go" : ""} href="/#send">다른 가전 여쭤보기</Link></div>
      </> : <>
        <p className="sequel-line">“써 보니까 어떠세요?”</p>
        <p>{left ? `${dueText(sequel.at)}에 여쭤볼게요. 달력에 담으면 그날 알림에 이 화면 링크가 같이 떠요.` : `${product}, 써 보니 어떠신지 여쭤볼 때예요.`}</p>
        <div className="actions">
          {left > 0 && <>
            {apple ? <a className="go" href={`/api/room/${id}/calendar?open=1`}>아이폰 캘린더에 담기</a>
              : <a className="go" href={googleCalendar({ at: sequel.at, title: sequelTitle(name), url: `${siteUrl}/room/${id}` })} target="_blank" rel="noreferrer">구글 캘린더에 담기</a>}
            <button type="button" onClick={keep}>내 카톡에 링크 남기기</button>
          </>}
          {!left && <button type="button" className="go" onClick={send}>{name}께 제2화 보내기</button>}
          <button type="button" className="textlink" disabled={busy} onClick={() => buy(null)}>{left ? "날짜 바꾸기" : "아직 안 샀어요"}</button>
          {left > 0 && <button type="button" className="textlink" onClick={send}>벌써 써 보셨으면 지금 여쭤보기</button>}
          {left > 0 && !apple && <a className="textlink" href={`/api/room/${id}/calendar`}>다른 달력에 담기(파일)</a>}
        </div>
      </>}
      {notice && <p className="notice" role="status">{notice}</p>}
    </section>
  );
}
