import type { Group } from "@/lib/data";
import { genrankQuestion } from "@/lib/site";
import { weekStart } from "@/lib/week";
import { coveredBy, rerank } from "@/lib/engine.mjs";
import { kindQuote, WHO } from "@/lib/family.mjs";
import { Character } from "./character";

// 부모님이 다 고르신 뒤: 어떤 제품이 나왔는지, 하신 말씀마다 무엇이 맞는지 보여 준다. 값은 보여 주지 않는다.
export function ParentResult({ group, who, chosen, says }: { group: Group; who: keyof typeof WHO; chosen: string[]; says: Record<string, string> }) {
  const best = group.products.find((p) => p.id === rerank(group.products, Object.fromEntries(chosen.map((k) => [k, 2])))[0].id)!;
  return (
    <div className="parent-result">
      <h2><small>{WHO[who]} 말씀에는 이게 맞아요</small>{best.name}</h2>
      <div className="see-stage"><Character kind={group.slug} mood="joy" color="#8fdca6" /></div>
      <ul>
        {chosen.map((k) => {
          const by = !best.s[k] && coveredBy(best, k, chosen);
          const quote = kindQuote(best, [k]);
          const seen = best.seen[k]?.mentions ?? 0;
          const answers = group.situations.find((s) => s.key === k)?.answers;
          return (
            <li key={k}>
              <h3>“{says[k]}”</h3>
              {quote && <blockquote>{quote.text}<cite>AI({quote.ai})가 한 말이에요.</cite></blockquote>}
              <p>{seen ? <>이 얘기로 AI에게 물었더니, <a href={genrankQuestion(k)} target="_blank" rel="noreferrer">답 {answers}개</a> 중 <b>{seen}개</b>에 이 제품이 나왔어요.</> : by ? <>값까지 함께 물어봤어요. <a href={genrankQuestion(by)} target="_blank" rel="noreferrer">“{group.situations.find((s) => s.key === by)?.question}”</a>에 나온 제품이에요.</> : "이 말씀으로 물은 답에는 이 제품 이름이 없었어요. 자녀분이 사기 전에 한 번 더 확인할 거예요."}</p>
            </li>
          );
        })}
      </ul>
      <p className="ask-hint small">출처: GenRank.com, 측정 주 {weekStart}</p>
      <p className="ask-hint">아직 산 건 아니에요. 같이 보고 정하시면 돼요.</p>
    </div>
  );
}
