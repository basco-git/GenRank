// AI가 청소기를 추천하면서 되물은 것을 센다. 답변의 문장 가운데 묻는 문장만 보고, 설명하는 문장은 세지 않는다.
const TELL = /(알려|말씀|공유|얘기|이야기|적어|남겨|답해)\s?(해\s?)?(주|줘|달라)/;
const ITEM = /^([-•·\d]|[①-⑨])/;

export function askLines(text) {
  const lines = text.replace(/https?:\S+/g, "").split(/\n+/).map((s) => s.replace(/[*#>`]/g, "").trim()).filter(Boolean);
  const out = new Set();
  lines.forEach((line, i) => {
    for (const s of line.split(/(?<=[.!?。])\s+/)) if (/\?["”')\s]*$/.test(s) || TELL.test(s)) out.add(s);
    // "아래를 알려 주세요" 다음에 붙은 목록도 묻는 말이다.
    if (TELL.test(line)) for (let j = i + 1; j < i + 9 && ITEM.test(lines[j] ?? ""); j++) out.add(lines[j]);
  });
  return [...out];
}

export const TOPICS = {
  budget: /예산|가격대/,
  pet: /반려|강아지|고양이|애완|(?<!카)펫(?!트)/, // "카펫"의 "펫"은 반려동물이 아니다
  wrist: /손목/,
};

// 답변 글 여러 개 → { answers, budget, pet, wrist, wristSaid }
export function countAsks(texts) {
  const n = { answers: texts.length, budget: 0, pet: 0, wrist: 0, wristSaid: 0 };
  for (const t of texts) {
    const asked = askLines(t).join("\n");
    for (const [k, re] of Object.entries(TOPICS)) if (re.test(asked)) n[k]++;
    if (TOPICS.wrist.test(t)) n.wristSaid++;
  }
  return n;
}

export function sumWeeks(weeks) {
  const keys = Object.keys(weeks).sort(), total = { from: keys[0], to: keys.at(-1), weeks: keys.length, answers: 0, budget: 0, pet: 0, wrist: 0, wristSaid: 0 };
  for (const k of keys) for (const f of ["answers", "budget", "pet", "wrist", "wristSaid"]) total[f] += weeks[k][f];
  return total;
}
