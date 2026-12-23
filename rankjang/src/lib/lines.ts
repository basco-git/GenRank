// 상황마다 쓰는 말. me: 사용자가 누르는 푸념, owner: 제품이 찾는 주인, shout: 1등으로 뛰어나온 제품의 대사.
// 대사는 만든 사람이 쓴 농담이고 AI 답변이 아니다. 순위와 근거 문장은 products.json에서 온다.
export interface Line { me: string; owner: string; shout: string }
export const LINES: Record<string, Line> = {
  "home-vacuums-best-cordless-stick": { me: "과자 부스러기가 안 빨려요", owner: "부스러기와 전쟁 중인 분", shout: "비켜 봐요. 빨아들이는 건 제 전공입니다." },
  "home-vacuums-best-cordless-stick-2": { me: "청소하다 손목 나가요", owner: "손목을 아끼는 분", shout: "주인님 손목, 이제 제가 지킵니다." },
  "budget-friendly-vacuum-cleaners-ko": { me: "통장이 먼저 청소됐어요", owner: "통장이 홀쭉한 분", shout: "통장 사정, 저는 이해합니다." },
  "home-vacuums-best-bed-cleaning": { me: "누우면 재채기가 나요", owner: "이불 속이 의심스러운 분", shout: "바닥은 몰라도 이불은 제 구역입니다." },
  "home-vacuums-best-wet-dry-mop": { me: "발바닥이 쩍쩍 붙어요", owner: "바닥이 끈적한 분", shout: "닦을 줄도 모르면서 1등이라뇨." },
  "home-vacuums-best-robot-vacuum": { me: "그냥 누워 있고 싶어요", owner: "청소가 남의 일이면 하는 분", shout: "누워 계세요. 제가 돕니다." },
  "home-vacuums-transactional-cordless-stick": { me: "차 안이 과자 봉지예요", owner: "차에서 자주 드시는 분", shout: "작다고 무시당했죠. 차 안에선 다릅니다." },
  "home-coffee-machines-best-fully-automatic": { me: "설거지가 제일 싫어요", owner: "씻는 게 귀찮은 분", shout: "씻기 귀찮으시죠? 그래서 제가 왔습니다." },
  "budget-coffee-machines-ko": { me: "커피값에 월급이 녹아요", owner: "월급이 커피로 녹는 분", shout: "비싼 척 안 합니다. 커피는 나옵니다." },
  "home-coffee-machines-transactional-capsule": { me: "캡슐값이 더 무서워요", owner: "캡슐 살 때 손 떨리는 분", shout: "사고 나서가 진짜죠. 캡슐값 얘기 좀 합시다." },
  "home-coffee-machines-best-semi-automatic": { me: "나도 바리스타 해 볼래요", owner: "이제 막 앞치마를 산 분", shout: "처음이시죠? 저도 초보 주인님이 좋습니다." },
  "espresso-machines-home-baristas-ko": { me: "우리 집이 카페였으면", owner: "원두 얘기만 30분 하는 분", shout: "원두 얘기, 밤새 들어 드립니다." },
  "home-coffee-machines-best-drip-filter": { me: "큰 컵으로 벌컥벌컥", owner: "머그잔이 국그릇만 한 분", shout: "에스프레소는 못 해도 한 주전자는 됩니다." },
  "home-coffee-machines-best-office-use": { me: "탕비실 줄이 너무 길어요", owner: "탕비실을 책임지는 분", shout: "월요일 아침 줄, 제가 세우겠습니다. 짧게요." },
  "home-water-purifiers-best-general-2": { me: "한겨울에도 얼음물이에요", owner: "얼어 죽어도 얼음물인 분", shout: "얼음 없는 1등이 무슨 소용입니까." },
  "home-water-purifiers-best-general-3": { me: "고인 물은 못 마셔요", owner: "고인 물이 싫은 분", shout: "저는 고이지 않습니다. 흐릅니다." },
  "home-water-purifiers-best-general-4": { me: "낯선 방문이 부담돼요", owner: "초인종이 무서운 분", shout: "아무도 안 부르셔도 됩니다. 필터는 직접!" },
  "home-water-purifiers-transactional-general": { me: "약정이라면 지긋지긋해요", owner: "약정에 데인 분", shout: "약정이요? 저는 그냥 주인님 겁니다." },
  "home-water-purifiers-best-general-5": { me: "싱크대에 자리가 없어요", owner: "원룸에 사는 분", shout: "구석이면 됩니다. 구석 전문입니다." },
  "air-purifiers-offer-value-money-ko": { me: "공기까지 비쌀 순 없죠", owner: "숨은 싸게 쉬고 싶은 분", shout: "숨 쉬는 데 돈 많이 쓰지 마세요." },
  "home-air-best-pet": { me: "개털이 밥에 들어가요", owner: "털 많은 식구가 있는 분", shout: "털 뭉치 상전 모신다면서요? 제가 맡죠." },
  "home-air-best-large-space": { me: "거실이 쓸데없이 넓어요", owner: "거실이 운동장인 분", shout: "넓을수록 좋습니다. 여기가 제 무대입니다." },
};
