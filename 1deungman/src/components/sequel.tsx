"use client";
import Link from "next/link";
import { useState } from "react";
import type { Group } from "@/lib/data";
import { WHO } from "@/lib/family.mjs";
import { AFTER, daysLeft, whenText } from "@/lib/sequel.mjs";
import { shareLink } from "@/lib/share";

export interface SequelState { product: string; at: string; ask: string; after: keyof typeof AFTER | null }

// 날을 잡은 뒤의 이야기: 사러 가는 날 → 여쭤볼 날 → 소감 도착. 지금 할 일 하나만 큰 단추로 둔다.
export function Sequel({ id, who, group, sequel, deal, show }: { id: string; who: keyof typeof WHO; group: Group; sequel: SequelState; deal: string | null; show: string | null }) {
  const [notice, setNotice] = useState("");
  const name = WHO[who];
  const product = group.products.find((p) => p.id === sequel.product)?.name ?? `새 ${group.name}`;
  const trip = Date.parse(sequel.at) > Date.now(), left = daysLeft(sequel.ask), toTrip = daysLeft(sequel.at);
  // 처음 드린 링크와 같은 주소다. 살 날이 지나면 그 화면이 소감을 묻는 화면으로 바뀐다.
  const send = async () => setNotice(await shareLink(`${name}, 써 보니까 어떠세요?`, `${name}, 새 ${group.name} 써 보니까 어떠세요? 한 번만 눌러 주세요!`, `${window.location.origin}/ask/${group.slug}?who=${who}&r=${id}`));
  const change = deal && <Link className="textlink" href={`/deal/${deal}`}>{trip ? "날 바꾸기, 형제에게 보내기" : "아직 안 샀어요, 날 바꾸기"}</Link>;
  return (
    <section className="sequel" id="sequel">
      {sequel.after ? <>
        <h2>{name} 제2화 자막이 도착했어요</h2>
        <p className="sequel-line">괜찮다~ <b>({AFTER[sequel.after]})</b></p>
        <p>{sequel.after === "ok" ? `${product}, 잘 고르셨어요. 이번 “괜찮다”는 진짜예요.` : `${product}만으로는 덜 풀리셨나 봐요. 무엇이 불편하신지 다시 여쭤보세요.`}</p>
        <div className="actions">{sequel.after === "still" && <Link className="go" href={`/ask/${group.slug}?who=${who}&r=${id}&call=1`}>통화하면서 다시 고르기</Link>}<Link className={sequel.after === "ok" ? "go" : ""} href="/#send">다른 가전 여쭤보기</Link></div>
      </> : trip ? <>
        <h2>{toTrip ? `사러 가는 날까지 ${toTrip}일` : "오늘 사러 가는 날"}</h2>
        <p className="sequel-line">{whenText(sequel.at)}</p>
        <p>{name}께는 {whenText(sequel.ask)}에 “써 보니까 어떠세요?” 여쭤봐요.</p>
        <div className="actions">{change}</div>
      </> : <>
        <h2>구매하셨나요?</h2>
        <p className="sequel-line">{name}께 “써 보니까 어떠세요?” 여쭤보세요.</p>
        <p>{left ? `${whenText(sequel.ask)}에 여쭤보기로 했어요. 벌써 써 보셨으면 지금 보내도 돼요.` : `${product}, 써 보신 지 이만큼 됐어요.`} 처음 드린 링크가 소감을 누르는 화면으로 바뀌어 있어요.</p>
        <div className="actions"><button type="button" className="go" onClick={send}>{name}께 여쭤보기</button>{change}</div>
      </>}
      {show && <p className="actions"><Link href={`/show/${show}`}>{name}께서 올린 사진 보기</Link></p>}
      {notice && <p className="notice" role="status">{notice}</p>}
    </section>
  );
}
