// AI 답변 원문에서 특정 제품을 말한 문장만 골라낸다. 문장은 고치지 않고 마크다운 기호와 출처 표시만 지운다.
const squash = (s) => s.toLowerCase().replace(/[\s()[\]{}'’"“”°˚·,./\-_*]/g, "");
const CON = /단점|아쉽|아쉬[운웠]|불편(?:할|합|하|함|해)|시끄|소음이 (?:있|큰|크|다소)|비싸|비싼|비쌉|(?:가격|비용|금액|렌탈료)[^.]{0,14}(?:높|큽|부담)|부담(?:이|스러)[^.]{0,6}(?:있|될|될 수|크|큽|운|울|습)|무거(?:운|워|울)|무겁|번거[로롭]|한계가|짧(?:은|아|습)|별도 구매|(?:기능|방식|자동화)[은는이가]? ?(?:없|아니)|주의(?:가 필요|하세요|해야)|어렵(?:습|다)|어려[울워운]/;
// 단점 낱말이 있어도 "없앴다, 줄였다"처럼 장점으로 말한 문장
const NOT_CON = /(?:부담|걱정|불편|번거로움|소음|단점|무게|한계)[을를도이]? ?(?:거의 |크게 |대폭 |확 )?(?:없|적|줄|덜|최소|낮|해결|보완)|무겁지 않|비싸지 않|어렵지 않|번거롭지 않/;
const BRANDS = ["삼성", "lg", "다이슨", "로보락", "드리미", "샤오미", "디베아", "비브르", "아이닉", "에코백스", "샤크", "한경희", "레이캅", "파나소닉", "보아르", "신일",
  "필립스", "드롱기", "브레빌", "네스프레소", "돌체구스토", "유라", "가찌아", "일리", "카누", "제니퍼룸", "위즈웰", "코웨이", "sk매직", "쿠쿠", "청호", "브리타", "위닉스", "발뮤다", "블루에어", "데디카", "마그니피카", "소니", "하이센스", "tcl", "레노버", "애플", "맥북", "에이서", "베이직북", "보스", "앤커", "qcy", "샥즈", "젠하이저", "에어팟", "갤럭시버즈", "anker", "soundcore", "tcl", "giga", "밤비노", "버츄오", "모카마스터", "노비타", "블루밍", "이누스", "대림바스", "모토로라", "아이폰", "픽셀"];
const REASON = /무게|손목|가벼|kg|흡입|Pa|세척|분리|살균|열풍|필터|가격|만 ?원|가성비|저렴|편리|간편|쉬|자동|용량|리터|\dL|평|㎡|소음|조용|배터리|분 사용|온수|냉수|얼음|직수|무전원|슬림|컴팩트|콤팩트|크기|폭|추출|스팀|캡슐|그라인더|초보|입문|털|냄새|탈취|A\/S|AS|관리|성능|화질|밝기|명암|주사율|화면|인치|이동|발열|그래픽|RTX|메모리|램|키보드|휴대|음질|노이즈|통화|착용|방수|귀|배터리|적합|좋|카메라|사진|화소|글씨|버튼|접|노즐|설치/;

export function aliasesOf(name) {
  const out = new Set([squash(name)]);
  const noParen = name.replace(/\([^)]*\)/g, " ");
  out.add(squash(noParen));
  // 모델 번호(문자+숫자 4자 이상)는 그것만으로 제품을 특정할 수 있다.
  for (const m of name.matchAll(/[A-Za-z]{1,6}[-]?\d[\dA-Za-z]*(?:[-/][\dA-Za-z]+)*/g)) {
    if (/\d{2,}/.test(m[0]) && squash(m[0]).length >= 5) out.add(squash(m[0]));
    const head = m[0].split("/")[0];
    if (/\d{3,}/.test(head) && squash(head).length >= 5) out.add(squash(head));
  }
  // 브랜드를 뗀 이름은 충분히 길 때만 쓴다.
  const rest = noParen.trim().split(/\s+/).slice(1).join(" ");
  if (squash(rest).length >= 6 && !/^(무선|공기청정기|정수기|직수|펫전용|로봇)/.test(squash(rest))) out.add(squash(rest));
  return [...out].filter((a) => a.length >= 4);
}

export function cleanLine(s) {
  return s
    .replace(/\[강조 표시 (?:시작|끝)\]/g, "")
    .replace(/\(\s*\[[^\]]*\]\([^)]*\)\s*\)/g, "")
    .replace(/\[([^\]]*)\]\((?:https?:)?[^)]*\)/g, "$1")
    .replace(/\s*\([^()]*가격 보기(?:\([^()]*\))?\)/g, "")
    .replace(/\[\d+(?:\s*,\s*\d+)*\]/g, "")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/[*_`#>]+/g, "")
    .replace(/^\s*(?:[-•]\s*|\d+[.)]\s+)+/, "")
    .replace(/\s+/g, " ")
    .trim();
}

// 제품 이름만 적은 줄이 아니라 서술어가 있는 문장인지
const isStatement = (s) => /(?:다|요|죠|음|함|됨|임|편|가능|적합|우수|강점|장점|추천)[.!)\s]*$/.test(s.replace(/\([^)]*\)\s*$/, "").trim());
// 다른 브랜드나 다른 모델을 주어로 함께 말하는 문장은 누구 이야기인지 섞이므로 버린다.
function mixes(s, aliases) {
  const flat = squash(s);
  if (BRANDS.some((b) => flat.includes(b) && !aliases.some((a) => a.includes(b)))) return true;
  // "삼성 S90H: ..."처럼 줄 머리에 다른 모델 번호가 있으면 다른 제품 이야기다.
  const head = /^([^:]{2,60}):/.exec(s)?.[1] || "";
  const codes = [...head.matchAll(/[A-Za-z]+\d[\dA-Za-z]*/g)].map((m) => squash(m[0]));
  if (codes.length && !codes.some((c) => aliases.some((a) => a.includes(c) || c.includes(a)))) return true;
  return [...s.matchAll(/([A-Za-z]+\d[\dA-Za-z]*)(?:은|는|이|가)(?:\s|,)/g)].some((m) => !aliases.some((a) => a.includes(squash(m[1]))));
}

// 특정 제품이 아니라 고르는 법을 말하는 문장, 조건문으로 권하는 문장
const GENERIC = /^(?:아래|위) (?:내용|가격|표)|^[^가-힣A-Za-z0-9“"'‘(]|상세 페이지로 이동|^(?:참고|중요|고려 사항|선택|그리고|단,|스테이션 기능|무전원 제품)|제품을 우선|먼저 확인하세요|우선으로 (?:보세요|생각)/;
const CONDITIONAL = /다면|싶을 때|원하(?:면|는|시는)|귀찮|노리는/;

const sentences = (s) => s.split(/(?<=[.!?。])\s+(?=[^\d])/).map((x) => x.trim()).filter(Boolean);

// 한 답변에서 제품별 문장을 찾는다. aliasMap: Map<제품id, 별칭[]>
export function extractEvidence(text, aliasMap) {
  const found = new Map();
  let current = null;
  let titled = false; // 바로 윗줄이 이 제품 하나만 적은 제목인지
  for (const raw of (text || "").split(/\r?\n/)) {
    const underTitle = titled;
    titled = false;
    if (!raw.trim() || /^\s*(?:-{3,}|\|?[\s:|-]+\|?)\s*$/.test(raw)) continue;
    const line = cleanLine(raw.replace(/\|/g, " · "));
    if (!line) continue;
    const flat = squash(line);
    const hits = [...aliasMap].filter(([, al]) => al.some((a) => flat.includes(a))).map(([id]) => id);
    const heading = /^\s*#{1,6}\s/.test(raw);
    if (hits.length === 1) {
      current = hits[0];
      titled = heading || /^\s*(?:\d+\.\s*)?\*\*[^*]+\*\*\s*$/.test(raw);
    }
    else if (hits.length > 1 || heading) current = null;
    // 들여쓰지 않은 새 문단에 제품 이름이 없으면 앞 제품 설명으로 보지 않는다. 제목 바로 아래 줄은 그 제품 설명이다.
    else if (!/^\s*[-*•]/.test(raw) && !underTitle) current = null;
    if (!current || raw.includes("|")) continue;
    for (const whole of sentences(line)) {
      const s = whole.replace(/^(?:특징|장점|추천 이유|강점|단점)\s*:\s*/, "");
      if (s.length < 20 || s.length > 170 || !/[가-힣]/.test(s) || !isStatement(s) || GENERIC.test(s) || mixes(s, aliasMap.get(current))) continue;
      const other = [...aliasMap].some(([id, al]) => id !== current && al.some((a) => squash(s).includes(a)));
      if (other || !(REASON.test(s) || CON.test(s))) continue;
      const list = found.get(current) || [];
      if (!list.some((x) => x.text === s)) list.push({ text: s, con: CON.test(s) && !NOT_CON.test(s) && !CONDITIONAL.test(s) });
      found.set(current, list);
    }
  }
  return found;
}
