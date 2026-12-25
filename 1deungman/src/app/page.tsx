import type { Metadata } from "next";
import Link from "next/link";
import { MyRooms } from "@/components/my-rooms";
import { SendCard } from "@/components/send-card";
import { SubtitleScene } from "@/components/subtitle-scene";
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
      <MyRooms />
      <SubtitleScene
        kind={example.group.slug} inner={ASK.vacuum.says[WRIST]} answers={example.situation.answers} source={genrankQuestion(WRIST)}
        favorite={{ name: example.favorite.name, mentions: example.favorite.seen[WRIST]?.mentions ?? 0 }}
        winner={{ name: example.winner.name, mentions: example.winner.seen[WRIST]?.mentions ?? 0 }}
        more={<>
          {quote && <blockquote>{quote.text}<cite>{quote.ai}, <a href={genrankQuestion(WRIST)} target="_blank" rel="noreferrer">“{example.situation.question}”</a>에 한 답. 측정 주 {weekStart}</cite></blockquote>}
          <Link href={`/answer/vacuum?who=m&w=${exampleCode}`}>가격과 가까운 매장까지 보기</Link>
          <p className="fine">엄마와 대사는 예시예요. 실제로는 엄마가 직접 고르신 말만 자막으로 달아요.</p>
        </>}
      >
        <p>주말 가족드라마 제1화 {example.group.name} 편</p>
        <h1>엄마는 괜찮다고 했다</h1>
        <p className="what">링크로 부모님 속말을 듣고, 맞는 가전을 찾아요.</p>
      </SubtitleScene>
      <SendCard items={items} />
      <section className="teaser">
        <h2>제2화는 2주 뒤에<br />“써 보니까 어떠세요?”</h2>
        <p>사셨다고 눌러 두면 2주 뒤에 여쭤볼 날을 달력에 담아 드려요. 이번엔 진짜 괜찮으신지, 부모님은 한 번만 누르시면 돼요.</p>
        <Link href="/again/example">제2화 미리 보기</Link>
      </section>
      <section className="finding">
        <h2>주인을 찾습니다</h2>
        <p>부모님 가전 {items.length}종에 상황 {asked.length}개를 물었더니 <b>종합 1등이 {fallen}번 밀려났어요.</b> 그중 {silent}개 상황에서는 AI 답변에 종합 1등 이름이 한 번도 안 나왔어요. 밀려난 자리에 올라온 제품들이에요. 측정 주 {weekStart}. 내 것을 고른다면 <Link href="/vacuum">내 조건으로 직접 고르기</Link>.</p>
        <UpsetList items={asked} />
      </section>
    </>
  );
}
