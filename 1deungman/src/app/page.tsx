import type { Metadata } from "next";
import Link from "next/link";
import { AskGap } from "@/components/ask-gap";
import { MyRooms } from "@/components/my-rooms";
import { SendCard } from "@/components/send-card";
import { SubtitleScene } from "@/components/subtitle-scene";
import { UpsetList } from "@/components/upset-list";
import { findGroup, upsets, weekStart } from "@/lib/data";
import { ASK } from "@/lib/family.mjs";
import { genrankQuestion } from "@/lib/site";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const items = Object.keys(ASK).map((slug) => ({ slug, name: findGroup(slug)!.name }));
// 첫 화면의 세 편. 대사는 예시이고 제품, 횟수, 인용문은 데이터에서 읽는다.
const EPISODES = [
  { who: "m", key: "home-vacuums-best-cordless-stick-2", say: "괜찮다~ 아무거나 사." },
  { who: "f", key: "electronics-phones-best-general-4", say: "괜찮다~ 쓰던 거 쓰면 된다." },
  { who: "p", key: "electronics-tvs-best-general-4", say: "괜찮다~ 보던 거 보면 된다." },
] as const;
// 새 측정 주에 1등이 그대로인 상황이 되면 그 편은 쉰다. 넘어질 1등이 없기 때문이다.
const fell = (key: string) => key === EPISODES[0].key || upsets.some((u) => u.situation.key === key && u.winner.id !== u.favorite.id);
const asked = upsets.filter((u) => Object.hasOwn(ASK, u.group.slug) && Object.hasOwn(ASK[u.group.slug as keyof typeof ASK].says, u.situation.key));
const fallen = asked.filter((u) => u.winner.id !== u.favorite.id).length;
const silent = asked.filter((u) => !u.favorite.seen[u.situation.key]?.mentions).length;

export default function Home() {
  return (
    <>
      <MyRooms />
      <SubtitleScene episodes={EPISODES.filter(({ key }) => fell(key)).map(({ who, key, say }) => {
        const u = upsets.find((x) => x.situation.key === key)!;
        const quote = u.winner.why[key]?.at(-1);
        const code = u.group.situations.map((s) => (s.key === key ? 2 : 0)).join("");
        const pick = (p: typeof u.winner) => ({ name: p.name, mentions: p.seen[key]?.mentions ?? 0 });
        return {
          who, say, thing: `${u.group.name} 편`, kind: u.group.slug, innerKey: key, inner: (ASK[u.group.slug as keyof typeof ASK].says as Record<string, string>)[key], answers: u.situation.answers, source: genrankQuestion(key), favorite: pick(u.favorite), winner: pick(u.winner),
          more: <>
            {quote && <blockquote>{quote.text}<cite>{quote.ai}, <a href={genrankQuestion(key)} target="_blank" rel="noreferrer">“{u.situation.question}”</a>에 한 답. 측정 주 {weekStart}</cite></blockquote>}
            <Link className="textlink" href={`/answer/${u.group.slug}?who=${who}&w=${code}`}>가격과 가까운 매장까지 보기</Link>
            <p className="fine">인물과 대사는 예시예요. 실제로는 직접 고르신 말만 자막으로 달아요.</p>
          </>,
        };
      })} />
      <SendCard items={items} />
      <AskGap />
      <section className="teaser">
        <h2>제2화는 2주 뒤에<br />“써 보니까 어떠세요?”</h2>
        <p>사러 갈 날만 잡아 두면 2주 뒤 안부 묻는 날도 저절로 잡혀요. 이번엔 진짜 괜찮으신지, 부모님은 한 번만 누르시면 돼요.</p>
        <Link className="textlink" href="/again/example">제2화 미리 보기</Link>
      </section>
      <section className="finding">
        <h2>주인을 찾습니다</h2>
        <p>부모님 가전 {items.length}종에 상황 {asked.length}개를 물었더니 <b>종합 1등이 {fallen}번 밀려났어요.</b> 그중 {silent}개 상황에서는 AI 답변에 종합 1등 이름이 한 번도 안 나왔어요. 밀려난 자리에 올라온 제품들이에요. 측정 주 {weekStart}.</p>
        <Link className="textlink" href="/vacuum">내 것 고르기</Link>
        <details className="fold"><summary>상황 {asked.length}개 모두 보기</summary><UpsetList items={asked} /></details>
      </section>
    </>
  );
}
