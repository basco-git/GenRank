import type { Metadata } from "next";
import { GroupTabs } from "@/components/group-tabs";
import { Ranker } from "@/components/ranker";
import { UpsetList } from "@/components/upset-list";
import { groups, toppled, upsets } from "@/lib/data";

export const metadata: Metadata = { alternates: { canonical: "/" } };

// 가장 아래에서 1등으로 올라온 제품
const longshot = upsets.reduce((a, b) => (b.winner.base > a.winner.base ? b : a));

export default function Home() {
  return (
    <>
      <div className="hero">
        <h1><span><s>1등</s>만 추천하는</span> <span>더러운 세상</span></h1>
        <p>종합 {longshot.winner.base}등한테도 주인은 있습니다. 어쩌면 당신이요.</p>
      </div>
      <GroupTabs current={groups[0].slug} />
      <Ranker group={groups[0]} />
      <section className="finding">
        <h2>주인을 찾습니다</h2>
        <p>제품군 {groups.length}종에 상황 {upsets.length}개를 물었더니 <b>종합 1등이 {toppled.length}번 밀려났어요.</b> 그 자리에 올라온 제품들이에요.</p>
        <UpsetList items={upsets} />
      </section>
    </>
  );
}
