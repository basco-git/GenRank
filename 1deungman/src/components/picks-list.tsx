"use client";
import Link from "next/link";
import { decodeWeights, rerank } from "@/lib/engine.mjs";
import { productPath, shoppingUrl } from "@/lib/site";
import { weekStart } from "@/lib/week";
import { togglePick, usePicks } from "./picks-store";

export interface SlimGroup { slug: string; name: string; situations: { key: string; label: string }[]; products: { id: string; name: string; base: number; s: Record<string, number> }[] }

export function PicksList({ groups }: { groups: SlimGroup[] }) {
  const picks = usePicks();
  if (!picks.length) return <p className="lead">아직 담은 제품이 없어요. <Link href="/">조건을 고르고</Link> 마음에 드는 제품을 담아 두세요. 매주 새 순위와 비교해 드려요.</p>;
  return (
    <ul className="cases">
      {picks.map((p) => {
        const g = groups.find((x) => x.slug === p.g);
        const item = g?.products.find((x) => x.id === p.id);
        if (!g || !item) return (
          <li key={p.g + p.id}><span className="num">–</span><div><b>{p.name ?? p.id}</b><small>이번 주 AI 답변에는 거의 나오지 않아 순위에서 빠졌어요.</small><div className="actions"><button type="button" onClick={() => togglePick(p)}>찜 취소</button></div></div></li>
        );
        const keys = g.situations.map((s) => s.key);
        const weights = decodeWeights(keys, p.w);
        const now = rerank(g.products, weights).find((x) => x.id === p.id)?.rank;
        const labels = g.situations.filter((s) => weights[s.key]).map((s) => s.label).join(", ");
        return (
          <li key={p.g + p.id}>
            <span className="num">{now ?? "밖"}</span>
            <div>
              <b><Link href={productPath(g.slug, item.id)}>{item.name}</Link></b>
              <small>{g.name}, {labels || "종합"} 기준. {p.week >= weekStart ? "이번 주에 담았어요. 새 측정이 나오면 순위 변화를 알려 드려요." : now === p.rank ? `담을 때와 같은 ${p.rank}등이에요.` : `담을 때 ${p.rank}등에서 ${now ? `${now}등으로` : "순위 밖으로"} 바뀌었어요.`}</small>
              <div className="actions"><a className="go" href={shoppingUrl(item.name)} target="_blank" rel="noreferrer">가격 보러 가기</a><Link href={`/${g.slug}?w=${p.w}`}>같은 조건으로 보기</Link><button type="button" onClick={() => togglePick(p)}>찜 취소</button></div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
