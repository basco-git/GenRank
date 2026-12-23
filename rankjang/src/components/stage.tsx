import type { Product } from "@/lib/data";
import { Character } from "./character";

// 조건을 고르기 전: 거만한 1등과 뒤에서 기웃대는 후순위. 고른 뒤: 1등이 넘어지고 새 1등이 뛰어나온다.
export function Stage({ kind, favorite, champion, chosen, shout, favRank, beat }: {
  kind: string; favorite: Product; champion: Product; chosen: boolean; shout: string; favRank: number | null; beat: string;
}) {
  const toppled = chosen && champion.id !== favorite.id;
  if (!chosen) return (
    <div className="stage idle">
      <div className="crowd">{["#bfe3c8", "#ffd0c7", "#c9d9ff"].map((c) => <Character key={c} kind={kind} mood="shy" color={c} />)}<p className="bubble small">저기요, 저희도 있는데…</p></div>
      <div className="actor king"><p className="bubble">뭘 고민해요? 1등은 저예요.</p><Character kind={kind} mood="smug" /><b className="plate">종합 1등</b></div>
    </div>
  );
  if (!toppled) return (
    <div className="stage" key={beat}>
      <div className="actor hero-in"><p className="bubble">거봐요. 이번엔 진짜 제가 맞다니까요?</p><Character kind={kind} mood="joy" /><b className="plate">여기서도 1등</b></div>
    </div>
  );
  return (
    <div className="stage" key={beat}>
      <div className="actor out"><p className="bubble small">잠깐, 저 1등인데요?!</p><Character kind={kind} mood="shock" /><b className="plate red">{favRank ? `${favRank}등으로` : "순위 밖으로"}</b></div>
      <div className="actor hero-in"><p className="bubble">{shout}</p><Character kind={kind} mood="joy" color="#8fdca6" /><b className="plate">종합 {champion.base}등 출신</b></div>
    </div>
  );
}
