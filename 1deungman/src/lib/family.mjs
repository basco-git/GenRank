// 부모님께 여쭤보는 말. 말마다 GenRank의 상황 질문 하나와 이어진다(맞는 질문이 없는 말은 넣지 않는다).
export const WHO = { m: "엄마", f: "아빠", p: "부모님" };
export const whoOf = (v) => (typeof v === "string" && Object.hasOwn(WHO, v) ? v : "m");
// 받침에 맞는 조사를 붙인다. josa("커피머신", "은", "는") → 커피머신은
export function josa(word, withFinal, without) {
  const c = word.charCodeAt(word.length - 1) - 0xac00;
  return word + (c >= 0 && c < 11172 && c % 28 > 0 ? withFinal : without);
}
export const topic = (name) => josa(name, "은", "는");

export const ASK = {
  vacuum: {
    question: "청소할 때 뭐가 제일 힘드세요?",
    example: "팔이 아파서 무거운 건 못 들어",
    // 이 답을 고르면 다른 조건은 볼 필요가 없다.
    only: "home-vacuums-best-robot-vacuum",
    says: {
      "home-vacuums-best-cordless-stick-2": "손목이 아파",
      "home-vacuums-best-cordless-stick": "부스러기가 잘 안 빨려",
      "home-vacuums-best-wet-dry-mop": "걸레질이 힘들어",
      "home-vacuums-best-bed-cleaning": "이불 먼지가 신경 쓰여",
      "home-vacuums-transactional-cordless-stick": "식탁 밑만 잠깐 치울래",
      "budget-friendly-vacuum-cleaners-ko": "비싼 건 싫어",
      "home-vacuums-best-robot-vacuum": "그냥 다 귀찮아",
    },
  },
  water: {
    question: "정수기에서 뭐가 제일 중요하세요?",
    example: "기사님 오시는 게 불편해",
    says: {
      "home-water-purifiers-best-general-2": "얼음이 나왔으면 좋겠어",
      "home-water-purifiers-best-general-3": "고인 물은 싫어",
      "home-water-purifiers-best-general-4": "집에 사람 오는 게 불편해",
      "home-water-purifiers-transactional-general": "다달이 돈 나가는 게 싫어",
      "home-water-purifiers-best-general-5": "부엌이 좁아",
    },
  },
  tv: {
    question: "TV 볼 때 뭐가 제일 중요하세요?",
    example: "눈이 침침해서 글씨가 안 보여",
    says: {
      "electronics-tvs-best-general-2": "크게 보고 싶어",
      "tvs-picture-quality-ko": "화면이 선명했으면 좋겠어",
      "electronics-tvs-best-general-4": "이 방 저 방 옮겨 가며 볼래",
      "budget-tvs-great-performance-ko": "비싼 건 싫어",
    },
  },
  air: {
    question: "집 공기, 뭐가 제일 신경 쓰이세요?",
    example: "강아지 털이 너무 날려",
    says: {
      "home-air-best-large-space": "거실이 넓어",
      "home-air-best-pet": "개털, 고양이털이 날려",
      "air-purifiers-offer-value-money-ko": "비싼 건 싫어",
    },
  },
  coffee: {
    question: "커피, 어떻게 드시고 싶으세요?",
    example: "씻기 번거로운 건 싫어",
    says: {
      "home-coffee-machines-best-fully-automatic": "씻는 게 귀찮아",
      "home-coffee-machines-best-drip-filter": "연하게 많이 마셔",
      "home-coffee-machines-transactional-capsule": "캡슐값 많이 드는 건 싫어",
      "home-coffee-machines-best-semi-automatic": "직접 내려 보고 싶어",
      "budget-coffee-machines-ko": "비싼 건 싫어",
    },
  },
  phone: {
    question: "전화기에서 뭐가 제일 중요하세요?",
    example: "글씨가 작아서 안 보여",
    says: {
      "electronics-phones-best-general-4": "쓰기 쉬운 게 최고야",
      "electronics-phones-best-general-3": "사진이 잘 나왔으면 좋겠어",
      "electronics-phones-best-general-5": "접는 거 한번 써 보고 싶어",
      "electronics-phones-best-general-2": "비싼 건 싫어",
    },
  },
  bidet: {
    question: "비데에서 뭐가 제일 신경 쓰이세요?",
    example: "기사 부르기 번거로워",
    says: {
      "home-bidets-best-general-2": "깨끗한지가 걱정돼",
      "home-bidets-best-general-3": "설치하러 누가 오는 건 싫어",
      "home-bidets-transactional-general": "비싼 건 싫어",
    },
  },
  massage: {
    question: "어디를 풀면 제일 시원하시겠어요?",
    example: "어깨가 돌덩이 같아",
    says: {
      "health-massage-best-neck-shoulder": "목이랑 어깨가 뭉쳐",
      "health-massage-best-leg-massager": "종아리가 무거워",
      "health-massage-transactional-massage-chair": "앉아서 온몸을 풀고 싶어",
      "massage-guns-offer-value-money-ko": "작고 싼 거면 돼",
    },
  },
};
export const MAX_SAYS = 3;
// 아프거나 불편하다는 말이 아니라 바람을 말한 것. 그림의 표정이 달라진다.
export const WISH = ["home-water-purifiers-best-general-2", "electronics-tvs-best-general-2", "tvs-picture-quality-ko", "electronics-tvs-best-general-4", "home-coffee-machines-best-drip-filter", "home-coffee-machines-best-semi-automatic", "electronics-phones-best-general-3", "electronics-phones-best-general-5", "health-massage-transactional-massage-chair"];

// 고른 말 → 다음 상태. "그냥 다 귀찮아"는 혼자만 남고, 셋을 넘으면 그대로 둔다.
export function toggleSay(ask, chosen, key) {
  if (chosen.includes(key)) return chosen.filter((k) => k !== key);
  if (key === ask.only) return [key];
  const rest = chosen.filter((k) => k !== ask.only);
  return rest.length >= MAX_SAYS ? rest : [...rest, key];
}

// AI 답변 문장에서 가격을 말한 것만 고른다. 지금 판매가가 아니라 AI가 한 말이다.
const PRICE = /\d[\d,.]*\s*만?\s*원/;
// 부모님 화면에 보일 추천 이유. 값이나 돈 얘기가 든 문장은 부담을 드릴 수 있어 뺀다.
const MONEY = /\d\s*(천|만|백만)?\s*원|가격|할인|최저가|저렴|가성비|비싸|비싼|비용|예산|값(이|은|도|을|에|대)/;
export const kindQuote = (product, keys) => keys.flatMap((k) => product.why[k] || []).find((q) => !MONEY.test(q.text)) ?? null;
export const priceQuote = (product) => [...Object.values(product.why).flat(), ...product.but].find((q) => PRICE.test(q.text)) || null;

// 제품 이름으로 직접 볼 만한 매장을 고른다. 제조사 매장이 있으면 먼저 보여 준다.
export function storesFor(name) {
  const own = /^LG/i.test(name) ? ["LG전자 베스트샵"] : /^(삼성|Samsung|갤럭시)/i.test(name) ? ["삼성스토어"] : [];
  return [...own, "롯데하이마트", "전자랜드"];
}

export const CHECKS = {
  vacuum: ["모델 번호가 끝자리까지 같은지", "배터리와 먼지통을 따로 살 수 있는지", "매장에서 직접 들어 보실 수 있는지"],
  water: ["사는 값과 빌리는 값을 전체 기간으로 견줬는지", "설치비와 필터값이 포함인지", "싱크대 옆 자리와 콘센트가 있는지"],
  tv: ["벽걸이인지 스탠드인지, 설치비가 포함인지", "TV 놓을 자리의 너비를 쟀는지", "옛날 TV를 가져가 주는지"],
  air: ["거실 넓이에 맞는 용량인지", "필터값과 바꾸는 때가 어떻게 되는지", "주무실 때 소리가 괜찮은지"],
  phone: ["통신사 약정인지, 기계만 사는 자급제인지", "지금 쓰시는 유심과 요금제를 그대로 쓸 수 있는지", "글씨를 크게 바꿔 보고 직접 쥐어 보셨는지"],
  bidet: ["댁의 변기 모양과 크기에 맞는지", "변기 옆에 콘센트가 있는지", "필터값과 바꾸는 때가 어떻게 되는지"],
  massage: ["심장 박동기를 쓰시거나 골다공증, 혈전, 최근 수술이 있으면 의사와 먼저 상의했는지", "세기를 약하게 줄일 수 있는지", "혼자 차고 벗거나 앉고 일어서기 쉬운지"],
  coffee: ["캡슐이나 원두를 계속 사기 쉬운지", "물통과 받침을 꺼내 씻기 쉬운지", "놓을 자리의 높이를 쟀는지"],
};

// 자녀가 찍은 말과 부모님이 고른 말을 견준다.
export const guessScore = (guess, said) => ({ hits: said.filter((k) => guess.includes(k)), missed: said.filter((k) => !guess.includes(k)) });
