// 보내기: 휴대폰 공유 창(카카오톡, 문자 등) → 공유 창이 없으면 카카오톡 보내기 → 둘 다 안 되면 복사.
// 카카오톡 안에서 열린 화면처럼 공유 창이 없는 곳을 위해 카카오 공유를 함께 둔다. JavaScript 키는 화면에 나와도 되는 공개 값이고, 등록한 주소에서만 쓸 수 있다.
interface KakaoSdk { init(k: string): void; isInitialized(): boolean; Share: { sendDefault(o: object): void } }
const KEY = process.env.NEXT_PUBLIC_KAKAO_JS_KEY;
const sdk = () => (window as unknown as { Kakao?: KakaoSdk }).Kakao;
// 누른 뒤에 불러오면 브라우저가 창을 막으므로, 공유 창이 없는 곳에서만 미리 불러 둔다.
export function readyKakao() {
  if (!KEY || "share" in navigator || document.getElementById("kakao-sdk")) return;
  const s = document.createElement("script");
  Object.assign(s, { id: "kakao-sdk", async: true, crossOrigin: "anonymous", src: "https://t1.kakaocdn.net/kakao_js_sdk/2.8.5/kakao.min.js", integrity: "sha384-v6JKY3z4FUkWq21oZDHZe74YvuPk/WUrVLrDHTBojHXClOSa3iXy7sCXPY1jkFbj" });
  s.onload = () => { try { const k = sdk(); if (k && !k.isInitialized()) k.init(KEY); } catch { /* 복사로 이어 간다 */ } };
  document.head.append(s);
}
export async function shareLink(title: string, text: string, url: string): Promise<string> {
  try {
    if ("share" in navigator) { await navigator.share({ title, text, url }); return ""; }
    const k = sdk();
    if (k?.isInitialized()) try { k.Share.sendDefault({ objectType: "text", text: text.slice(0, 200), link: { mobileWebUrl: url, webUrl: url }, buttonTitle: "열어 보기" }); return ""; } catch { /* 복사로 이어 간다 */ }
    await (navigator as Navigator).clipboard.writeText(`${text}\n${url}`);
    return "보낼 말과 링크를 복사했어요. 카카오톡 대화창을 길게 눌러 붙여 넣으세요.";
  } catch (e) {
    return (e as Error).name === "AbortError" ? "" : `보내기 창을 열지 못했어요. 이 주소를 복사해 주세요: ${url}`;
  }
}
