"use client";
import { useState } from "react";
import { WHO } from "@/lib/family.mjs";
import { shareLink } from "@/lib/share";

// 부모님이 다 누르신 뒤: 배우자 것도 물어봐 달라고 자녀에게, 또는 친구에게 보낸다. 고르신 말은 넣지 않는다.
export function PassOn({ who }: { who: keyof typeof WHO }) {
  const [notice, setNotice] = useState("");
  const other = who === "m" ? "f" : who === "f" ? "m" : null;
  const send = async (title: string, text: string, path: string) => setNotice(await shareLink(title, text, window.location.origin + path));
  return (
    <div className="pass-on">
      {other && <button type="button" className="big plain" onClick={() => send(`${WHO[other]} 것도 물어봐 줘`, `나는 다 눌렀다. ${WHO[other]} 것도 물어봐 줘.`, `/?who=${other}#send`)}>{WHO[other]} 것도 물어봐 줘</button>}
      <button type="button" className="big plain" onClick={() => send("우리 애가 이걸로 물어보더라", "우리 애가 이걸로 물어보더라. 너희 애한테도 보내 봐.", "/")}>친구한테 알려 주기</button>
      {notice && <p className="ask-hint" role="status">{notice}</p>}
    </div>
  );
}
