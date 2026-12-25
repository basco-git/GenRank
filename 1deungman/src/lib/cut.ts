import { base, face, type Who } from "./faces";
// 그림 한 장(1080×1350)의 위쪽 장면을 그린다. 스틸컷과 자랑 카드가 함께 쓴다. 이 브라우저 안에서만 그린다.
export const W = 1080, SCENE = 960, H = 1350;
const load = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

export async function paintScene(canvas: HTMLCanvasElement | null, who: Who, mood: "calm" | "true" | "wish", alive: () => boolean) {
  const art = await Promise.all([base(who), face(who, mood)].map(load)).catch(() => []);
  const g = canvas?.getContext("2d");
  if (!g) return null;
  const font = getComputedStyle(document.body).fontFamily;
  const title = `${getComputedStyle(document.documentElement).getPropertyValue("--display") || "sans-serif"},${font}`;
  try { await document.fonts.load(`80px ${title}`, "괜찮다"); } catch { /* 기본 글꼴로 그린다 */ }
  if (!alive()) return null;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = "#0c0a09"; g.fillRect(0, 0, W, H);
  g.textAlign = "center"; g.fillStyle = "#fff";
  g.save(); g.beginPath(); g.rect(0, 0, W, SCENE); g.clip();
  for (const i of art) g.drawImage(i, -60, -170, 1200, 1243);
  if (!art.length) { g.font = `230px ${title}`; g.fillText("“괜찮다~”", W / 2, 560); }
  g.restore();
  g.fillStyle = "#cfc8c0"; g.font = `600 32px ${font}`; g.fillText("1등만 추천하는 더러운 세상 · 1deungman.vercel.app", W / 2, H - 46);
  g.fillStyle = "#fff";
  return { g, font, title };
}
// 그림을 보낸다. 돌려주는 글은 화면에 알릴 말이다.
export async function sendCut(canvas: HTMLCanvasElement, name: string, text: string) {
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
  if (!blob) return "그림을 만들지 못했어요. 화면을 찍어서 보내 주세요.";
  const file = new File([blob], name, { type: "image/png" });
  try {
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text }); return ""; }
  } catch (e) { if ((e as Error).name === "AbortError") return ""; }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  return "그림을 내려받았어요. 카카오톡에 붙여 보내 보세요.";
}
