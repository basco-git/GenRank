// 휴대폰은 공유 창(카카오톡 등)을, PC는 복사를 쓴다.
export async function shareLink(title: string, text: string, url: string): Promise<string> {
  try {
    if (navigator.share) { await navigator.share({ title, text, url }); return ""; }
    await navigator.clipboard.writeText(`${text}\n${url}`);
    return "복사했어요. 카카오톡에 붙여 넣어 보내세요.";
  } catch (e) {
    return (e as Error).name === "AbortError" ? "" : `보내기 창을 열지 못했어요. 이 주소를 복사해 주세요: ${url}`;
  }
}
