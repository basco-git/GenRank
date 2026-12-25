import { WISH, type WHO } from "./family.mjs";
// 누구께 여쭤봤는지에 따라 다른 그림. 순서: 바탕, 웃는 얼굴, 난처한 얼굴, 바람을 말하는 얼굴
const ART = { m: ["mom", "calm", "true", "wish"], f: ["dad", "dad-calm", "dad-true", "dad-wish"], p: ["both", "both-calm", "both-true", "both-wish"] } as const;
export type Who = keyof typeof WHO;
export const face = (who: Who, mood: "calm" | "true" | "wish") => `/scene/${ART[who][mood === "calm" ? 1 : mood === "true" ? 2 : 3]}.webp`;
export const base = (who: Who) => `/scene/${ART[who][0]}.webp`;
// 고른 말이 모두 바람이면("얼음이 나왔으면 좋겠어") 아픈 표정 대신 수줍은 표정을 쓴다.
export const moodOf = (keys: string[]) => (keys.length > 0 && keys.every((k) => (WISH as string[]).includes(k)) ? "wish" as const : "true" as const);
