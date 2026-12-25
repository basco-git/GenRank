"use client";
import { useEffect, useRef, useState } from "react";
import { H, paintScene, SCENE, sendCut, W } from "@/lib/cut";
import { josa, WHO } from "@/lib/family.mjs";

// 자막이 박힌 그림 한 장. 그림은 이 브라우저에서만 그린다. 부모님이 고르신 말은 켜야만 들어간다.
export function StillCut({ who, mood, line, real }: { who: keyof typeof WHO; mood: "true" | "wish"; line: string; real: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [own, setOwn] = useState(false);
  const [notice, setNotice] = useState("");
  const words = `(${own ? real : line})`;
  useEffect(() => {
    let gone = false;
    (async () => {
      const p = await paintScene(canvas.current, who, mood, () => !gone);
      if (!p) return;
      const { g, font } = p;
      g.font = `700 50px ${font}`; g.fillText("괜찮다~", W / 2, SCENE + 84);
      let size = 84;
      do { size -= 2; g.font = `800 ${size}px ${font}`; } while (size > 40 && g.measureText(words).width > W - 100);
      // 아주 긴 말은 두 줄로 나눈다
      const cut = g.measureText(words).width > W - 100 ? words.indexOf(", ", words.length / 3) + 2 : 0;
      g.fillStyle = "#ffd81f";
      if (cut > 1) { g.fillText(words.slice(0, cut), W / 2, SCENE + 160, W - 60); g.fillText(words.slice(cut), W / 2, SCENE + 222, W - 60); } else g.fillText(words, W / 2, SCENE + 192, W - 60);
    })();
    return () => { gone = true; };
  }, [who, mood, words]);

  const send = async () => setNotice(await sendCut(canvas.current!, "still-cut.png", `너는 ${josa(WHO[who], "을", "를")} 얼마나 알아? ${window.location.origin}`));
  return (
    <section className="still">
      <h2>스틸컷 보내기</h2>
      <p>자막이 박힌 그림 한 장을 친구에게 보내요.</p>
      <canvas ref={canvas} width={W} height={H} role="img" aria-label={`괜찮다~ ${words}라고 자막이 달린 그림`} />
      <label className="still-own"><input type="checkbox" checked={own} onChange={(e) => setOwn(e.target.checked)} /> {WHO[who]}께서 고르신 말 넣기 <small>먼저 괜찮으신지 여쭤보세요.</small></label>
      <div className="actions"><button type="button" className="go" onClick={send}>스틸컷 보내기</button></div>
      {notice && <p className="notice" role="status">{notice}</p>}
    </section>
  );
}
