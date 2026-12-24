import type { Metadata } from "next";
import Link from "next/link";
import { MyRooms } from "@/components/my-rooms";
import { SendCard } from "@/components/send-card";
import { UpsetList } from "@/components/upset-list";
import { findGroup, upsets, weekStart } from "@/lib/data";
import { ASK } from "@/lib/family.mjs";
import { genrankQuestion } from "@/lib/site";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const items = Object.keys(ASK).map((slug) => ({ slug, name: findGroup(slug)!.name }));
const WRIST = "home-vacuums-best-cordless-stick-2";
const example = upsets.find((u) => u.situation.key === WRIST)!;
const quote = example.winner.why[WRIST]?.at(-1);
const exampleCode = example.group.situations.map((s) => (s.key === WRIST ? 2 : 0)).join("");
const asked = upsets.filter((u) => Object.hasOwn(ASK, u.group.slug) && Object.hasOwn(ASK[u.group.slug as keyof typeof ASK].says, u.situation.key));
const fallen = asked.filter((u) => u.winner.id !== u.favorite.id).length;
const silent = asked.filter((u) => !u.favorite.seen[u.situation.key]?.mentions).length;

export default function Home() {
  return (
    <>
      <div className="hero">
        <h1><span><s>1등</s>만 추천하는</span> <span>더러운 세상</span></h1>
        <p>AI는 엄마 손목을 몰라요. 링크로 여쭤보고, 우리 엄마한테 맞는 가전을 찾아 드리세요.</p>
      </div>
      <MyRooms />
      <SendCard items={items} />
      <section className="finding example">
        <h2>엄마가 답하면 이렇게 와요</h2>
        <ol className="talk">
          <li className="me">엄마, 청소할 때 뭐가 제일 힘드세요?</li>
          <li className="mom">손목이 아파</li>
          <li className="me">
            <p>AI 종합 1등은 {example.favorite.name}. {example.favoriteRank ? `손목 얘기에서는 ${example.favoriteRank}등이에요.` : "그런데 손목 얘기에는 최근 4주 동안 한 번도 안 나왔어요."}</p>
            <p><b>엄마 1등은 {example.winner.name}</b></p>
            {quote && <blockquote>{quote.text}<cite>{quote.ai}, <a href={genrankQuestion(WRIST)} target="_blank" rel="noreferrer">“{example.situation.question}”</a>에 한 답. 측정 주 {weekStart}</cite></blockquote>}
            <Link href={`/answer/vacuum?who=m&w=${exampleCode}`}>가격과 가까운 매장까지 보기</Link>
          </li>
        </ol>
      </section>
      <section className="finding">
        <h2>주인을 찾습니다</h2>
        <p>부모님 가전 {items.length}종에 상황 {asked.length}개를 물었더니 <b>종합 1등이 {fallen}번 밀려났어요.</b> 그중 {silent}개 상황에서는 AI 답변에 종합 1등 이름이 한 번도 안 나왔어요. 밀려난 자리에 올라온 제품들이에요. 측정 주 {weekStart}. 내 것을 고른다면 <Link href="/vacuum">내 조건으로 직접 고르기</Link>.</p>
        <UpsetList items={asked} />
      </section>
    </>
  );
}
