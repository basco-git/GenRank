import { base, face, type Who } from "@/lib/faces";
import { WHO } from "@/lib/family.mjs";
// 엄마, 아빠, 두 분의 작은 초상
export const Portrait = ({ who, mood = "calm" }: { who: Who; mood?: "calm" | "true" | "wish" }) => <span className={`portrait ${who}`} role="img" aria-label={`${WHO[who]} 그림`}><img src={base(who)} alt="" /><img src={face(who, mood)} alt="" /></span>;
