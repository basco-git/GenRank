import { REPLIES } from "@/lib/replies.mjs";
import { Character } from "./character";

const COLORS = ["#8fdca6", "#ffc9bd", "#c9d9ff"];

// 부모님 화면 위의 자막판. 말을 누를 때마다 "괜찮다" 아래에 자막이 달리고 캐릭터가 대답한다.
export function Listener({ kind, chosen, says }: { kind: string; chosen: string[]; says: Record<string, string> }) {
  const last = chosen.at(-1);
  const speech = last ? (REPLIES as Record<string, string>)[last] : "편하게 말씀해 주세요.";
  return (
    <div className="listener">
      <div className="listener-in">
        <div className="listener-who" key={last ?? "start"}><Character kind={kind} mood={last ? "joy" : "shy"} color={COLORS[chosen.length ? (chosen.length - 1) % COLORS.length : 0]} /></div>
        <p className="bubble">{speech}</p>
      </div>
      <p className="listener-sub" role="status">괜찮다~ <span>{chosen.length ? `(${chosen.map((k) => says[k]).join(", ")})` : "(속말을 골라 주세요)"}</span></p>
    </div>
  );
}
