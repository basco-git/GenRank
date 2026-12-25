"use client";
import { useEffect, useState } from "react";
import { josa } from "@/lib/family.mjs";
import { shareLink } from "@/lib/share";

// 형제에게 "너는 엄마를 얼마나 알아?"를 보내고, 형제가 맞힌 점수를 받는다.
export function Duel({ room, name, guess, total }: { room: string; name: string; guess: string[]; total: number }) {
  const [plays, setPlays] = useState<number[]>([]);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let gone = false;
    const check = async () => {
      if (document.hidden) return;
      try { const res = await fetch(`/api/duel?room=${room}`); if (res.ok && !gone) setPlays((await res.json()).plays); } catch { /* 다음에 다시 확인한다 */ }
    };
    check();
    const t = setInterval(check, 15_000);
    document.addEventListener("visibilitychange", check);
    return () => { gone = true; clearInterval(t); document.removeEventListener("visibilitychange", check); };
  }, [room]);
  const send = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/duel", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ room, guess }) });
      if (!res.ok) throw new Error();
      setNotice(await shareLink(`너는 ${josa(name, "을", "를")} 얼마나 알아?`, `너는 ${josa(name, "을", "를")} 얼마나 알아? ${name} 속말 맞히기, 나랑 붙어 보자.`, `${window.location.origin}/vs/${(await res.json()).id}`));
    } catch { setNotice("링크를 만들지 못했어요. 잠시 뒤 다시 눌러 주세요."); }
    setBusy(false);
  };
  return (
    <div className="duel">
      <p><b>형제 대결.</b> 형제에게 보내면 {name} 속말을 먼저 맞혀 보고, 점수가 여기에 떠요. 다 맞혀 본 뒤에는 {name}께서 고르신 말이 보이니, 먼저 괜찮으신지 여쭤보세요.</p>
      <button type="button" onClick={send} disabled={busy}>“너는 {josa(name, "을", "를")} 얼마나 알아?” 보내기</button>
      {plays.length > 0 && <ul role="status">{plays.map((h, i) => <li key={i}>{i + 1}번째로 해 본 사람: {total}개 중 <b>{h}개</b></li>)}</ul>}
      {notice && <p role="status">{notice}</p>}
    </div>
  );
}
