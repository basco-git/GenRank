import { REPLIES } from "@/lib/replies.mjs";
import { Character } from "./character";

const COLORS = ["#8fdca6", "#ffc9bd", "#c9d9ff"];

// 부모님 화면 위의 무대. 말을 누를 때마다 캐릭터가 알아듣고 대답한다.
export function Listener({ kind, chosen }: { kind: string; chosen: string[] }) {
  const last = chosen.at(-1);
  const speech = last ? (REPLIES as Record<string, string>)[last] : "편하게 말씀해 주세요.";
  return (
    <div className="listener">
      <div className="listener-in">
        <div className="listener-who" key={last ?? "start"}><Character kind={kind} mood={last ? "joy" : "shy"} color={COLORS[chosen.length ? (chosen.length - 1) % COLORS.length : 0]} /></div>
        <p className="bubble" role="status">{speech}</p>
      </div>
    </div>
  );
}
