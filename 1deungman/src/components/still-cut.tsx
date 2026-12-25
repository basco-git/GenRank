"use client";
import { useEffect, useRef, useState } from "react";
import { WHO } from "@/lib/family.mjs";

const W = 1080, SCENE = 960, H = 1350;
export const ART = { m: "mom", f: "dad", p: null } as const;
const faces = { m: ["mom", "true"], f: ["dad", "dad-true"], p: [] } as const;
const load = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

// 자막이 박힌 그림 한 장. 그림은 이 브라우저에서만 그린다. 부모님이 고르신 말은 켜야만 들어간다.
export function StillCut({ who, line, real }: { who: keyof typeof WHO; line: string; real: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [own, setOwn] = useState(false);
  const [notice, setNotice] = useState("");
  const words = `(${own ? real : line})`;
  useEffect(() => {
    let gone = false;
    (async () => {
      const art = await Promise.all(faces[who].map((n) => load(`/scene/${n}.svg`))).catch(() => []);
      const g = canvas.current?.getContext("2d");
      if (gone || !g) return;
      const font = getComputedStyle(document.body).fontFamily;
      const title = `${getComputedStyle(document.documentElement).getPropertyValue("--display") || "sans-serif"},${font}`;
      try { await document.fonts.load(`80px ${title}`, "괜찮다"); } catch { /* 기본 글꼴로 그린다 */ }
      if (gone) return;
      g.fillStyle = "#0c0a09"; g.fillRect(0, 0, W, H);
      g.textAlign = "center"; g.fillStyle = "#fff";
      g.save(); g.beginPath(); g.rect(0, 0, W, SCENE); g.clip();
      for (const i of art) g.drawImage(i, -60, -170, 1200, 1243);
      if (!art.length) { g.font = `230px ${title}`; g.fillText("“괜찮다~”", W / 2, 560); }
      g.restore();
      g.font = `700 50px ${font}`; g.fillText("괜찮다~", W / 2, SCENE + 84);
      let size = 84;
      do { size -= 2; g.font = `800 ${size}px ${font}`; } while (size > 40 && g.measureText(words).width > W - 100);
      // 아주 긴 말은 두 줄로 나눈다
      const cut = g.measureText(words).width > W - 100 ? words.indexOf(", ", words.length / 3) + 2 : 0;
      g.fillStyle = "#ffd81f";
      if (cut > 1) { g.fillText(words.slice(0, cut), W / 2, SCENE + 160, W - 60); g.fillText(words.slice(cut), W / 2, SCENE + 222, W - 60); } else g.fillText(words, W / 2, SCENE + 192, W - 60);
      g.fillStyle = "#cfc8c0"; g.font = `600 32px ${font}`; g.fillText("1등만 추천하는 더러운 세상 · 1deungman.vercel.app", W / 2, H - 46);
    })();
    return () => { gone = true; };
  }, [who, words]);

  const send = async () => {
    const blob = await new Promise<Blob | null>((r) => canvas.current!.toBlob(r, "image/png"));
    if (!blob) return setNotice("그림을 만들지 못했어요. 화면을 찍어서 보내 주세요.");
    const file = new File([blob], "still-cut.png", { type: "image/png" });
    const text = `너는 ${WHO[who]}를 얼마나 알아? ${window.location.origin}`.replace("부모님를", "부모님을");
    try {
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text }); return setNotice(""); }
    } catch (e) { if ((e as Error).name === "AbortError") return; }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
    setNotice("그림을 내려받았어요. 카카오톡에 붙여 보내 보세요.");
  };
  return (
    <section className="still">
      <h2>스틸컷 보내기</h2>
      <p>형제나 친구도 {WHO[who]} 속말을 아는지 물어보세요.</p>
      <canvas ref={canvas} width={W} height={H} role="img" aria-label={`괜찮다~ ${words}라고 자막이 달린 그림`} />
      <label className="still-own"><input type="checkbox" checked={own} onChange={(e) => setOwn(e.target.checked)} /> {WHO[who]}께서 고르신 말 넣기 <small>먼저 괜찮으신지 여쭤보세요.</small></label>
      <div className="actions"><button type="button" className="go" onClick={send}>스틸컷 보내기</button></div>
      {notice && <p className="notice" role="status">{notice}</p>}
    </section>
  );
}
