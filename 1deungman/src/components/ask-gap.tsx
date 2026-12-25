import Link from "next/link";
import weeks from "@/data/asks.json";
import { sumWeeks } from "@/lib/asks.mjs";
import { genrankCategory, genrankQuestion } from "@/lib/site";

const n = sumWeeks(weeks);
const ROWS = [["예산", n.budget], ["반려동물", n.pet], ["손목", n.wrist]] as const;

// AI가 되묻지 않는 것. 이 앱이 부모님께 여쭤보는 까닭이다.
export function AskGap() {
  return (
    <section className="gap">
      <h2>AI가 반려동물은 {n.pet}번,<br />손목은 <em>{n.wrist}번</em> 물었어요</h2>
      <p>청소기를 추천한 AI 답 {n.answers}개에서 “알려 주시면 더 좁혀 드릴게요”라며 되물은 것을 셌어요.</p>
      <dl>
        {ROWS.map(([name, v]) => <div key={name} className={name === "손목" ? "few" : undefined}><dt>{name}</dt><dd><i style={{ width: `${(v / n.answers) * 100}%` }} /><b>{v}번</b></dd></div>)}
      </dl>
      <p>손목이라는 말은 답 {n.wristSaid}개에 나와요. 그런데 쓰실 분 손목이 어떤지는 거의 묻지 않아요. <b>그래서 부모님께 직접 여쭤봐요.</b></p>
      <p className="fine">측정 주 {n.from}부터 {n.to}까지 {n.weeks}주, 청소기 질문 7개. 출처 <a href={genrankCategory("products-home-vacuums")} target="_blank" rel="noreferrer">GenRank.com 청소기</a>, 예: <a href={genrankQuestion("home-vacuums-best-cordless-stick-2")} target="_blank" rel="noreferrer">“가벼운 무선청소기 추천해 줘”</a>. <Link href="/how#asks">어떻게 셌나요</Link></p>
    </section>
  );
}
