import Link from "next/link";
import type { Upset } from "@/lib/data";
import { LINES } from "@/lib/lines";
import { genrankQuestion, situationPath } from "@/lib/site";
import { Character } from "./character";

const COLORS = ["#8fdca6", "#ffc9bd", "#c9d9ff", "#ffe89a"];

// 1등이 아닌데 특정 상황에서 1등인 제품들의 구인 광고
export function UpsetList({ items }: { items: Upset[] }) {
  return (
    <ul className="ads">
      {items.map((u, i) => {
        const same = u.winner.id === u.favorite.id;
        return (
          <li key={u.situation.key}>
            <Link href={situationPath(u.group.slug, u.situation.key)}>
              <Character kind={u.group.slug} mood={same ? "smug" : "shy"} color={same ? "#fff" : COLORS[i % COLORS.length]} />
              <div>
                <small>{u.group.name} 종합 {u.winner.base}등{same ? ", 여기서도 1등" : ""}</small>
                <b>{u.winner.name}</b>
                <p>{LINES[u.situation.key].owner} 구함.</p>
                <small className="q">“{u.situation.question}” 1등{!same && `. 종합 1등은 ${u.favoriteRank ? `${u.favoriteRank}등` : "순위 밖"}`}</small>
              </div>
            </Link>
            <a className="origin" href={genrankQuestion(u.situation.key)} target="_blank" rel="noreferrer">GenRank에서 이 질문의 AI 답변 보기</a>
          </li>
        );
      })}
    </ul>
  );
}
