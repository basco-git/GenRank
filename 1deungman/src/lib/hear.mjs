// 부모님이 쓰거나 말한 문장을 GenRank 상황 질문과 이어 주는 낱말 규칙.
// 브라우저 안에서만 돌고 문장을 밖으로 보내지 않는다. 생성형 AI가 아니라서 모르는 말은 모른다고 한다.
import { ASK, MAX_SAYS } from "./family.mjs";

const CHEAP = /비싸(?!도)|값싼|연금|부담\s*(안|없|스럽)|형편|비싼|비쌀|싼\s*(거|게|걸|것|데|제품)|싸고|싸게|싸면|저렴|가성비|돈\s*(이|도)?\s*(없|아까|많이|부담)|가격이?\s*(부담|제일|중요)|만\s*원\s*(이하|안|밑)|알뜰/;
const TOO_MUCH = /다\s*귀찮|청소(하기|가|는)?\s*(귀찮|싫|하기\s*싫)|알아서\s*(해|하|돌|청소)|로봇|대신\s*(해|청소)|누워|안\s*하고\s*싶|허리|무릎|청소\s*(를|는|도)?\s*(이제\s*)?못|기운\s*(이)?\s*없/;
// 이 말이 같은 토막에 있으면 그 조건은 필요 없다는 뜻이다.
const DONT_CARE = /상관\s*(은|이)?\s*없|괜찮|안\s*중요|중요하지\s*않|신경\s*안|문제\s*없|안\s*아프|안\s*아파|멀쩡|튼튼|아직\s*좋|(네|니|너)가\s*(알아서|골라)|너\s*알아서/;
const NO_NEED = /필요\s*(는|도|가)?\s*없|됐어|됐고|안\s*(먹|마셔|마시|써|쓰|봐|키워|키우|찍)|없어도|싫/;

// yes: 알아들을 말, wish: "필요 없다"가 붙으면 반대가 되는 바람인지
const RULES = {
  vacuum: {
    "home-vacuums-best-cordless-stick-2": { yes: /손목|팔\s*(이|도)?\s*(아|저|힘)|팔목|어깨|(?<!아)무거|무겁|무게|가벼|가볍|가뿐|결려|결리|들기\s*힘|들고\s*다니/ },
    "home-vacuums-best-cordless-stick": { yes: /부스러기|머리카락|흡입|안\s*빨|빨아들|힘\s*(이)?\s*(좋|센|세|없)|먼지가\s*(안|남|그대로)|모래|과자/ },
    "home-vacuums-best-wet-dry-mop": { yes: /걸레|닦|끈적|쩍쩍|끈끈|물청소|얼룩|찐득/ },
    "home-vacuums-best-bed-cleaning": { yes: /이불|침대|침구|매트리스|진드기|베개|재채기|자고\s*(나|일어나)|코가\s*(간지|막)/ },
    "home-vacuums-transactional-cordless-stick": { yes: /식탁|차\s*(안|에서|에)|자동차|책상|소파|잠깐|틈새|작은\s*거|핸디|한\s*손/ },
    "budget-friendly-vacuum-cleaners-ko": { yes: CHEAP },
    "home-vacuums-best-robot-vacuum": { yes: TOO_MUCH, wish: true },
  },
  water: {
    "home-water-purifiers-best-general-2": { yes: /얼음|아이스|냉커피|시원한\s*물/, wish: true },
    "home-water-purifiers-best-general-3": { yes: /고인|고여|오래된\s*물|묵은\s*물|직수|물때|물통\s*(이|은)?\s*(더|찜|싫)|저수조|세균|위생/ },
    "home-water-purifiers-best-general-4": { yes: /사람\s*(이|들)?\s*(오|집에|들락|들이)|들이기\s*싫|방문|기사|낯선|누가\s*오|직접\s*(갈|교체|관리)|내가\s*(갈|교체)|셀프/ },
    "home-water-purifiers-transactional-general": { yes: /다달이|매달|달마다|렌탈|렌털|약정|월\s*요금|빌리|한\s*번에\s*사/ },
    "home-water-purifiers-best-general-5": { yes: /좁|코딱지|비좁|작은\s*(거|게|걸|것)|자리\s*(가|도)?\s*(없|적|안)|조그|원룸|작았으면/ },
  },
  tv: {
    "electronics-tvs-best-general-2": { yes: /크게|큰\s*(거|게|걸|것|화면|티비|TV)|대형|눈이?\s*(침침|나빠|안\s*좋|어두)|잘\s*안\s*보|글씨|글자|자막|작아서|작아/i, wish: true },
    "tvs-picture-quality-ko": { yes: /화질|선명|또렷|흐릿|색\s*(이|감)|뿌옇|깨끗하게/ },
    "electronics-tvs-best-general-4": { yes: /옮겨|옮기|이동|방마다|방에서도|거실에서도|들고|바퀴|안방에서도|부엌에서도|누워서/, wish: true },
    "budget-tvs-great-performance-ko": { yes: CHEAP },
  },
  air: {
    "home-air-best-large-space": { yes: /거실|넓|평수|평이|평\s*(짜리|넘)|큰\s*집|집이\s*커|온\s*집/ },
    "home-air-best-pet": { yes: /개털|털|강아지|고양이|멍멍이|반려|냄새/, wish: true },
    "air-purifiers-offer-value-money-ko": { yes: CHEAP },
  },
  coffee: {
    "home-coffee-machines-best-fully-automatic": { yes: /씻|설거지|닦|버튼\s*(만|하나)|간단|간편|귀찮|복잡|알아서/ },
    "home-coffee-machines-best-drip-filter": { yes: /연하게|연한|많이\s*마|큰\s*컵|물처럼|하루\s*종일|하루에\s*(몇|여러|다섯|네|세)|보리차처럼|여러\s*잔|드립|구수/, wish: true },
    "home-coffee-machines-transactional-capsule": { yes: /캡슐/ },
    "home-coffee-machines-best-semi-automatic": { yes: /직접\s*(내|뽑)|내가\s*(내|뽑)|배워|배우|에스프레소|바리스타|라떼|카페처럼/, wish: true },
    "budget-coffee-machines-ko": { yes: CHEAP },
  },
  phone: {
    "electronics-phones-best-general-4": { yes: /쉬운|쉽게|쉬웠|간단|단순|복잡|어려|전화만|통화만|글씨|글자|버튼|효도폰|잘\s*안\s*(보|들)|까막눈|모르겠/ },
    "electronics-phones-best-general-3": { yes: /사진|카메라|손주|손녀|손자|꽃|동영상|찍/, wish: true },
    "electronics-phones-best-general-5": { yes: /접는|접히|접었|접어|폴더|폴드|플립/, wish: true },
    "electronics-phones-best-general-2": { yes: CHEAP },
  },
  bidet: {
    "home-bidets-best-general-2": { yes: /깨끗|더러|위생|세균|살균|노즐|곰팡|찝찝|청결|때가?\s*끼/ },
    "home-bidets-best-general-3": { yes: /설치|내가\s*(달|붙)|직접\s*(달|붙)|기사|사람\s*(이|을)?\s*(오|부르|불러)|누가\s*오/ },
    "home-bidets-transactional-general": { yes: CHEAP },
  },
  massage: {
    "health-massage-best-neck-shoulder": { yes: /어깨|(?<![발손골])목(?!욕|요일|소리|돈|적)|승모|뒷덜미/ },
    "health-massage-best-leg-massager": { yes: /종아리|다리|발(?!매|견|코)|붓|부어|부었|쥐가/ },
    "health-massage-transactional-massage-chair": { yes: /온\s*몸|전신|의자|앉아|누워|허리|등\s*(이|도|판)/, wish: true },
    "massage-guns-offer-value-money-ko": { yes: new RegExp(CHEAP.source + "|작은\\s*(거|게|걸|것)|조그|마사지건|두드리는\\s*(거|게)") },
  },
};

const pieces = (text) => text.split(/[,.!?~\n]+|(?<=지만|는데|은데|운데|인데|픈데|하고|프고|없고|좋고|싫고|되고|렵고|겁고|쁘고|니까|어서)\s+/).filter((s) => s.trim());

// 알아들은 상황 질문들(최대 3개). 못 알아들으면 빈 배열.
export function hear(slug, text) {
  const rules = RULES[slug];
  if (!rules || typeof text !== "string") return [];
  const found = [];
  for (const piece of pieces(text.slice(0, 200))) {
    for (const [key, { yes, wish }] of Object.entries(rules)) {
      if (!yes.test(piece) || DONT_CARE.test(piece) || (wish && NO_NEED.test(piece.replace(/청소(하기|는|가)?\s*싫|하기\s*싫|안\s*하고\s*싶/g, "")))) continue;
      if (!found.includes(key)) found.push(key);
    }
  }
  const only = ASK[slug].only;
  const rest = found.filter((k) => k !== only);
  // "그냥 다 귀찮아"는 다른 조건이 없을 때만 고른다.
  return (rest.length ? rest : found).slice(0, MAX_SAYS);
}
