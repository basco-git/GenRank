"use client";
import { useEffect, useRef, useState } from "react";
import { H, paintScene, SCENE, sendCut, W } from "@/lib/cut";
import type { Who } from "@/lib/faces";
import { WHO } from "@/lib/family.mjs";

// 형제 대결에서 이긴 사람이 부모님께 보내는 자랑 카드. 점수만 넣고 고르신 말은 넣지 않는다.
export function Boast({ who, mine, theirs }: { who: Who; mine: number; theirs: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [notice, setNotice] = useState("");
  const name = WHO[who], line = `${who === "p" ? "부모님은" : `${name}는`} 내가 더 잘 알아요~`;
  useEffect(() => {
    let gone = false;
    (async () => {
      const p = await paintScene(canvas.current, who, "calm", () => !gone);
      if (!p) return;
      const { g, font, title } = p;
      // 도장: 빨강은 가장 중요한 것 하나에만
      g.save(); g.translate(905, 175); g.rotate(-0.2); g.fillStyle = "#c81e1e"; g.beginPath(); g.arc(0, 0, 118, 0, 7); g.fill();
      g.strokeStyle = "#fff"; g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 99, 0, 7); g.stroke(); g.fillStyle = "#fff"; g.font = `92px ${title}`; g.fillText("1등", 0, 32); g.restore();
      g.font = `82px ${title}`; g.fillText(line, W / 2, SCENE + 118, W - 80);
      g.font = `800 58px ${font}`; g.fillText(`나 ${mine}점, 형제 ${theirs}점`, W / 2, SCENE + 208);
      g.fillStyle = "#cfc8c0"; g.font = `600 38px ${font}`; g.fillText(`${name} 속말 맞히기 결과`, W / 2, SCENE + 272);
    })();
    return () => { gone = true; };
  }, [who, name, line, mine, theirs]);
  const send = async () => setNotice(await sendCut(canvas.current!, "boast.png", `${name}! 속말 맞히기에서 ${mine}점으로 제가 이겼어요. ${line}`));
  return (
    <div className="boast">
      <canvas ref={canvas} width={W} height={H} role="img" aria-label={`${line} 나 ${mine}점, 형제 ${theirs}점`} />
      <button type="button" onClick={send}>{name}께 자랑하기</button>
      {notice && <p role="status">{notice}</p>}
    </div>
  );
}
