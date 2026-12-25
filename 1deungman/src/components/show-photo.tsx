"use client";
import { useState } from "react";
import { WHO } from "@/lib/family.mjs";
import { shareLink } from "@/lib/share";

const SIDE = 1280, LIMIT = 390_000;
// 휴대폰 안에서 줄여 다시 그린다. 다시 그리면 찍은 장소 같은 사진 정보는 남지 않는다.
async function shrink(file: File): Promise<string | null> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; await img.decode();
    for (const [side, q] of [[SIDE, 0.82], [1000, 0.75], [800, 0.6], [600, 0.5]]) {
      const k = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas");
      c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      const out = c.toDataURL("image/jpeg", q);
      if (out.length * 0.75 < LIMIT) return out;
    }
  } catch { /* 열 수 없는 사진 */ } finally { URL.revokeObjectURL(url); }
  return null;
}

// 부모님이 새 가전을 찍어 친구에게 자랑한다. 고른 사진만 올리고, 언제든 지울 수 있다.
export function ShowPhoto({ room, who, thing, first }: { room: string; who: keyof typeof WHO; thing: string; first: string | null }) {
  const [id, setId] = useState(first), [stamp, setStamp] = useState(0);
  const [busy, setBusy] = useState(false), [notice, setNotice] = useState("");
  const put = async (photo: string | null) => {
    const res = await fetch("/api/show", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ room, photo }) });
    if (!res.ok) throw new Error();
    setId((await res.json()).id); setStamp(Date.now());
  };
  const choose = async (file?: File) => {
    if (!file) return;
    setBusy(true); setNotice("");
    try { const photo = await shrink(file); if (photo) await put(photo); else setNotice("이 사진은 열 수 없어요. 다른 사진으로 해 주세요."); } catch { setNotice("사진을 올리지 못했어요. 한 번만 더 해 주세요."); }
    setBusy(false);
  };
  const drop = async () => { setBusy(true); try { await put(null); setNotice("사진을 지웠어요."); } catch { setNotice("지우지 못했어요. 한 번만 더 눌러 주세요."); } setBusy(false); };
  const send = async () => setNotice(await shareLink(`새 ${thing} 왔다!`, `우리 애가 골라 준 새 ${thing} 왔다! 사진 봐라.`, `${window.location.origin}/show/${id}`));
  const pick = (text: string, plain: boolean) => <label className={`big${plain ? " plain" : ""}`}>{busy ? "올리는 중…" : text}<input className="hide-input" type="file" accept="image/*" disabled={busy} onChange={(e) => { choose(e.target.files?.[0]); e.target.value = ""; }} /></label>;
  return (
    <section className="show-photo">
      <h2>새 {thing} 자랑하기</h2>
      {id ? <>
        <img src={`/api/show/${id}?${stamp}`} alt={`${WHO[who]}께서 찍은 새 ${thing}`} />
        <button type="button" className="big" onClick={send}>친구한테 사진 보내기</button>
        {pick("다른 사진으로 바꾸기", true)}
        <button type="button" className="textlink" disabled={busy} onClick={drop}>사진 지우기</button>
      </> : pick("사진 찍어 자랑하기", true)}
      <p className="ask-hint small">링크를 받은 사람만 볼 수 있어요. 얼굴이나 집 주소는 안 나오게 찍어 주세요.</p>
      {notice && <p className="ask-hint" role="status">{notice}</p>}
    </section>
  );
}
