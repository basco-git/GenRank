// 내 방 물품은 "순위 매길 수 있는 브랜드 제품"으로 구성한다.
// 물품명에 브랜드/제품명이 들어가고, 연결 순위는 그 브랜드의 실제 GenRank 순위다.
// 브랜드 로고·상표 이미지는 쓰지 않고 이름과 순위만 텍스트로 표시한다.
// 측정 주 2026-12-20 데이터 기준. 인기 카테고리 20개 안의 브랜드는 종목 상세로,
// 홈·리빙 계열 카테고리(가구·매트리스·가전 등)는 GenRank 카테고리 페이지로 연결한다.

export type RoomGroup = "가구" | "가전" | "소품" | "생활";
export type RoomItem = {
  id: string;
  name: string; // 브랜드/제품명이 들어간 물품명
  group: RoomGroup;
  slot: string;
  slotLabel: string;
  price: number;
  desc: string;
  brand: string; // 연결 브랜드/제품명 (데이터 표기 그대로)
  categoryKey: string;
  categoryName: string;
  rank: number;
  href: string; // 종목 상세 또는 GenRank 카테고리 페이지
  external?: boolean;
};

const stock = (cat: string, slug: string) => `/stock/${cat}/${encodeURIComponent(slug)}`;
const genrank = (cat: string) => `https://www.genrank.com/ko-kr/c/${cat}`;

export const ROOM_ITEMS: RoomItem[] = [
  // 가구 — 가구 카테고리 실제 순위 (한샘 1위, 이케아 2위, 리바트 3위, 일룸 4위)
  { id: "sofa", name: "한샘 소파", group: "가구", slot: "sofa", slotLabel: "소파 자리", price: 45000, desc: "가구 AI 추천 1위 한샘의 소파예요. 방 가운데 앉아 시장을 보는 자리예요.", brand: "한샘", categoryKey: "products-home-furniture", categoryName: "가구", rank: 1, href: genrank("products-home-furniture"), external: true },
  { id: "rug", name: "이케아 러그", group: "가구", slot: "rug", slotLabel: "바닥 자리", price: 24000, desc: "가구 AI 추천 2위 이케아의 러그예요. 방 가운데를 채워요.", brand: "이케아", categoryKey: "products-home-furniture", categoryName: "가구", rank: 2, href: genrank("products-home-furniture"), external: true },
  { id: "wardrobe", name: "리바트 옷장", group: "가구", slot: "wardrobe", slotLabel: "옷장 자리", price: 52000, desc: "가구 AI 추천 3위 리바트의 옷장이에요. 시즌 옷을 정리해요.", brand: "리바트", categoryKey: "products-home-furniture", categoryName: "가구", rank: 3, href: genrank("products-home-furniture"), external: true },
  { id: "desk", name: "일룸 책상", group: "가구", slot: "desk", slotLabel: "책상 자리", price: 38000, desc: "가구 AI 추천 4위 일룸의 책상이에요. 다음 주 순위를 예측하며 메모해요.", brand: "일룸", categoryKey: "products-home-furniture", categoryName: "가구", rank: 4, href: genrank("products-home-furniture"), external: true },
  { id: "bed", name: "시몬스 침대", group: "가구", slot: "bed", slotLabel: "침대 자리", price: 60000, desc: "매트리스 AI 추천 2위 시몬스의 침대예요. 주간 순위 발표를 기다리며 쉬어요.", brand: "시몬스", categoryKey: "products-home-mattresses", categoryName: "매트리스", rank: 2, href: genrank("products-home-mattresses"), external: true },
  { id: "storage", name: "다이소 수납 박스", group: "가구", slot: "rug", slotLabel: "바닥 자리", price: 12000, desc: "수납 AI 추천 2위 다이소의 수납 박스예요. 물건을 차곡차곡 정리해요.", brand: "다이소", categoryKey: "products-home-storage", categoryName: "수납 및 정리용품", rank: 2, href: genrank("products-home-storage"), external: true },

  // 가전 — 대형 가전·커피머신·조명·청소기·공기청정기 실제 순위
  { id: "tv", name: "LG전자 TV", group: "가전", slot: "tv", slotLabel: "TV 자리", price: 55000, desc: "대형 가전 AI 추천 1위 LG전자의 TV예요. 주간 순위 발표를 큰 화면으로 봐요.", brand: "LG전자", categoryKey: "products-home-appliances-major", categoryName: "대형 가전", rank: 1, href: genrank("products-home-appliances-major"), external: true },
  { id: "styler", name: "LG 스타일러", group: "가전", slot: "wardrobe", slotLabel: "옷장 자리", price: 58000, desc: "대형 가전 AI 추천 2위 LG 스타일러예요. 옷을 걸어 두고 관리해요.", brand: "LG 스타일러", categoryKey: "products-home-appliances-major", categoryName: "대형 가전", rank: 2, href: genrank("products-home-appliances-major"), external: true },
  { id: "coffee", name: "Breville Barista Express 커피머신", group: "가전", slot: "coffee", slotLabel: "커피 자리", price: 48000, desc: "커피머신 AI 추천 1위 Breville Barista Express예요. 아침 출석 후 한 잔 내려요.", brand: "Breville Barista Express", categoryKey: "products-home-coffee-machines", categoryName: "커피머신", rank: 1, href: genrank("products-home-coffee-machines"), external: true },
  { id: "lamp", name: "필립스 휴 조명", group: "가전", slot: "lamp", slotLabel: "조명 자리", price: 26000, desc: "조명 AI 추천 1위 필립스 휴예요. 방 분위기를 바꿔요.", brand: "필립스 휴", categoryKey: "products-home-lighting", categoryName: "조명", rank: 1, href: genrank("products-home-lighting"), external: true },
  { id: "vacuum", name: "로보락 S10 MaxV Ultra 로봇청소기", group: "가전", slot: "rug", slotLabel: "바닥 자리", price: 42000, desc: "청소기 AI 추천 1위 로보락 S10 MaxV Ultra예요. 방을 알아서 청소해요.", brand: "로보락 S10 MaxV Ultra", categoryKey: "products-home-vacuums", categoryName: "청소기 및 로봇청소기", rank: 1, href: genrank("products-home-vacuums"), external: true },
  { id: "airpurifier", name: "LG전자 공기청정기", group: "가전", slot: "plant", slotLabel: "가전 자리", price: 40000, desc: "공기청정기 AI 추천 1위 LG전자의 공기청정기예요.", brand: "LG전자", categoryKey: "products-home-air", categoryName: "공기청정기 및 냉난방 가전", rank: 1, href: genrank("products-home-air"), external: true },
  { id: "camera", name: "Canon EOS R50 카메라", group: "가전", slot: "desk", slotLabel: "책상 자리", price: 68000, desc: "전자기기 AI 추천 1위 Canon EOS R50이에요. 방 사진을 찍어 남겨요.", brand: "Canon EOS R50", categoryKey: "products-electronics", categoryName: "전자기기 및 가젯", rank: 1, href: stock("products-electronics", "canon-eos-r50-2") },
  { id: "phone", name: "삼성 갤럭시 S26 울트라", group: "가전", slot: "phone", slotLabel: "거치대 자리", price: 65000, desc: "전자기기 AI 추천 2위 삼성 갤럭시 S26 울트라예요. 급등·급락 소식을 바로 확인해요.", brand: "삼성 갤럭시 S26 울트라", categoryKey: "products-electronics", categoryName: "전자기기 및 가젯", rank: 2, href: stock("products-electronics", "삼성-갤럭시-s26-울트라") },
  { id: "earbuds", name: "Apple AirPods Pro 3", group: "가전", slot: "phone", slotLabel: "거치대 자리", price: 32000, desc: "전자기기 AI 추천 3위 Apple AirPods Pro 3예요. 체결 알림과 음악을 들어요.", brand: "Apple AirPods Pro 3", categoryKey: "products-electronics", categoryName: "전자기기 및 가젯", rank: 3, href: stock("products-electronics", "apple-airpods-pro-3-2") },
  { id: "speaker", name: "JBL 플립 7 스피커", group: "가전", slot: "speaker", slotLabel: "스피커 자리", price: 22000, desc: "전자기기 AI 추천 20위 JBL 플립 7이에요. 체결 피드를 보며 음악을 들어요.", brand: "JBL 플립 7", categoryKey: "products-electronics", categoryName: "전자기기 및 가젯", rank: 20, href: stock("products-electronics", "jbl-플립-7") },

  // 소품 — 홈 데코·영화·여행·게임 실제 순위
  { id: "plant", name: "헤이 인테리어 소품", group: "소품", slot: "plant", slotLabel: "소품 자리", price: 18000, desc: "홈 데코 AI 추천 1위 헤이의 인테리어 소품이에요.", brand: "헤이", categoryKey: "products-home-decor", categoryName: "홈 데코 및 인테리어 소품", rank: 1, href: genrank("products-home-decor"), external: true },
  { id: "poster", name: "기생충 영화 포스터", group: "소품", slot: "poster", slotLabel: "벽 액자 자리", price: 18000, desc: "영화 AI 추천 2위 기생충의 포스터 액자예요.", brand: "기생충", categoryKey: "content-film", categoryName: "영화 및 시네마", rank: 2, href: stock("content-film", "기생충") },
  { id: "map", name: "일본 여행 지도", group: "소품", slot: "poster", slotLabel: "벽 액자 자리", price: 20000, desc: "여행지 AI 추천 1위 일본의 여행 지도예요. 다음 시즌 목표를 표시해요.", brand: "일본", categoryKey: "places-travel", categoryName: "여행지 및 관광", rank: 1, href: stock("places-travel", "일본") },
  { id: "console", name: "Stardew Valley 게임", group: "소품", slot: "console", slotLabel: "게임기 자리", price: 34000, desc: "게임 AI 추천 1위 Stardew Valley예요. 장 마감 후 농장 게임을 해요.", brand: "Stardew Valley", categoryKey: "content-gaming", categoryName: "게임", rank: 1, href: stock("content-gaming", "stardew-valley-2") },
  { id: "piggy", name: "카카오뱅크 저금통", group: "소품", slot: "desk", slotLabel: "책상 자리", price: 15000, desc: "금융 서비스 AI 추천 2위 카카오뱅크의 저금통이에요. 배당 포인트를 모아 둬요.", brand: "카카오뱅크", categoryKey: "services-financial", categoryName: "금융 서비스", rank: 2, href: stock("services-financial", "카카오뱅크") },

  // 생활 — 카페·건강·차량·쇼핑·뷰티·패션·반려동물 실제 순위
  { id: "takeout", name: "컴포즈커피 테이크아웃 커피", group: "생활", slot: "coffee", slotLabel: "커피 자리", price: 12000, desc: "카페 AI 추천 1위 컴포즈커피에서 사 온 테이크아웃 커피예요.", brand: "컴포즈커피", categoryKey: "places-cafes", categoryName: "카페 및 베이커리", rank: 1, href: stock("places-cafes", "컴포즈커피") },
  { id: "supplement", name: "정관장 홍삼", group: "생활", slot: "desk", slotLabel: "책상 자리", price: 30000, desc: "건강 제품 AI 추천 6위 정관장의 홍삼이에요. 주간 발표를 기다리며 챙겨 먹어요.", brand: "정관장 (KGC인삼공사 브랜드)", categoryKey: "products-health", categoryName: "건강 및 웰빙 제품", rank: 6, href: stock("products-health", "정관장-kgc인삼공사-브랜드") },
  { id: "car", name: "기아 EV3 전기차", group: "생활", slot: "car", slotLabel: "주차 자리", price: 90000, desc: "차량 AI 추천 1위 기아 EV3예요. 방 한쪽 주차 자리에 세워 둬요.", brand: "기아 EV3", categoryKey: "products-vehicles", categoryName: "차량 및 교통", rank: 1, href: stock("products-vehicles", "기아-ev3") },
  { id: "delivery", name: "쿠팡 배달 박스", group: "생활", slot: "rug", slotLabel: "바닥 자리", price: 20000, desc: "이커머스 AI 추천 2위 쿠팡에서 배달 온 박스예요.", brand: "쿠팡", categoryKey: "software-ecommerce", categoryName: "이커머스 및 쇼핑", rank: 2, href: stock("software-ecommerce", "쿠팡") },
  { id: "cream", name: "Aestura Atobarrier 365 Cream", group: "생활", slot: "lamp", slotLabel: "화장대 자리", price: 18000, desc: "뷰티 AI 추천 2위 Aestura Atobarrier 365 Cream이에요. 자기 전 발라요.", brand: "Aestura Atobarrier 365 Cream", categoryKey: "products-beauty", categoryName: "뷰티 및 퍼스널케어", rank: 2, href: stock("products-beauty", "aestura-atobarrier-365-cream-2") },
  { id: "clothes", name: "유니클로 옷", group: "생활", slot: "wardrobe", slotLabel: "옷장 자리", price: 26000, desc: "패션 AI 추천 1위 유니클로의 옷이에요. 옷장에 걸어 둬요.", brand: "유니클로", categoryKey: "products-fashion", categoryName: "패션 및 의류", rank: 1, href: stock("products-fashion", "유니클로") },
  { id: "suitcase", name: "일본 여행 가방", group: "생활", slot: "bed", slotLabel: "침대 자리", price: 42000, desc: "여행지 AI 추천 1위 일본으로 떠날 여행 가방이에요.", brand: "일본", categoryKey: "places-travel", categoryName: "여행지 및 관광", rank: 1, href: stock("places-travel", "일본") },
  { id: "petfood", name: "로얄캐닌 사료", group: "생활", slot: "petbed", slotLabel: "반려동물 자리", price: 22000, desc: "반려동물 용품 AI 추천 1위 로얄캐닌의 사료예요.", brand: "로얄캐닌", categoryKey: "products-pets", categoryName: "반려동물 용품", rank: 1, href: stock("products-pets", "로얄캐닌") },
  { id: "petbed", name: "KONG 장난감", group: "생활", slot: "petbed", slotLabel: "반려동물 자리", price: 16000, desc: "반려동물 용품 AI 추천 2위 KONG의 장난감이에요.", brand: "KONG", categoryKey: "products-pets", categoryName: "반려동물 용품", rank: 2, href: stock("products-pets", "kong") },
];

export const roomItemById = new Map(ROOM_ITEMS.map((item) => [item.id, item]));

// 자유 배치 기본값: 방 너비 대비 % 좌표(x: 왼쪽, y: 아래쪽 기준), 너비 %
export type Placement = { x: number; y: number; w: number; flip: boolean; rot: number; z: number };
const DEFAULT_POS: Record<string, [number, number, number]> = {
  sofa: [40, 5, 15], rug: [42, 2, 14], wardrobe: [84, 7, 8], desk: [64, 7, 10], bed: [7, 5, 13],
  storage: [87, 3, 6], tv: [62, 20, 11], styler: [89, 7, 6], coffee: [32, 7, 6], lamp: [79, 5, 5],
  vacuum: [53, 2, 7], airpurifier: [85, 5, 5], camera: [49, 9, 5], phone: [57, 9, 4], earbuds: [59, 5, 4],
  speaker: [75, 5, 4], plant: [26, 5, 5], poster: [54, 36, 7], map: [67, 36, 7], console: [46, 5, 6],
  piggy: [65, 7, 5], takeout: [36, 5, 4], supplement: [67, 5, 4], car: [5, 3, 14], delivery: [30, 3, 7],
  cream: [77, 7, 4], clothes: [89, 7, 7], suitcase: [18, 3, 6], petfood: [22, 3, 5], petbed: [26, 2, 7],
};
export function defaultPlacement(item: RoomItem, z = 1): Placement {
  const [x, y, w] = DEFAULT_POS[item.id] || [45, 6, 12];
  return { x, y, w, flip: false, rot: 0, z };
}

// 방 크기 확장: 구매하면 배치 공간이 넓어지고 소품이 상대적으로 작아 보인다
export const ROOM_SIZES = [
  { name: "작은 방", price: 0, scale: 1, desc: "기본 방이에요." },
  { name: "중간 방", price: 120000, scale: 0.82, desc: "공간이 넓어져 소품을 더 여유롭게 놓을 수 있어요." },
  { name: "큰 방", price: 300000, scale: 0.66, desc: "넓은 거실 크기예요. 가구와 소품을 마음껏 배치하세요." },
] as const;

// 벽지/바닥 테마: 배경 이미지 오버레이가 아니라 벽과 바닥 영역을 CSS로 직접 그린다.
// 테마를 바꾸면 색과 패턴(줄무늬·도트·별·나무결·타일·체커)이 즉시 또렷하게 바뀐다.
export const WALLPAPERS = [
  { id: "cream", name: "크림 줄무늬 벽지", price: 0, swatch: "#f6ead2",
    background: "repeating-linear-gradient(90deg,#fff4dc 0 34px,#f7dfba 34px 52px,#fff8e8 52px 86px)", backgroundSize: "86px 100%" },
  { id: "mint", name: "민트 도트 벽지", price: 20000, swatch: "#63d6ae",
    background: "radial-gradient(circle at 14px 14px,#ffffff 0 6px,transparent 7px),radial-gradient(circle at 42px 42px,#d9fff0 0 5px,transparent 6px),linear-gradient(180deg,#8ff0c9,#54cfa5)", backgroundSize: "56px 56px,56px 56px,100% 100%" },
  { id: "rose", name: "로즈 하트 벽지", price: 20000, swatch: "#f78fb3",
    background: "radial-gradient(circle at 16px 18px,#fff0f6 0 7px,transparent 8px),radial-gradient(circle at 48px 48px,#ffd6e7 0 6px,transparent 7px),repeating-linear-gradient(45deg,#ffb3cd 0 18px,#ff9fbe 18px 36px)", backgroundSize: "64px 64px,64px 64px,52px 52px" },
  { id: "sky", name: "하늘 구름 벽지", price: 30000, swatch: "#6fc3ff",
    background: "radial-gradient(ellipse 54px 24px at 44px 34px,#ffffff 0 58%,transparent 62%),radial-gradient(ellipse 70px 28px at 118px 82px,#eaf7ff 0 58%,transparent 62%),linear-gradient(180deg,#8fd4ff,#4aa8ef)", backgroundSize: "150px 110px,170px 130px,100% 100%" },
  { id: "night", name: "밤하늘 별 벽지", price: 40000, swatch: "#232a5e",
    background: "radial-gradient(circle at 18px 22px,#fff7ae 0 3px,transparent 4px),radial-gradient(circle at 54px 58px,#ffffff 0 2px,transparent 3px),radial-gradient(circle at 82px 18px,#ffe066 0 2px,transparent 3px),linear-gradient(180deg,#303a7d,#171d4d)", backgroundSize: "96px 96px,76px 76px,118px 118px,100% 100%" },
] as const;
export const FLOORS = [
  { id: "oak", name: "오크 나무 바닥", price: 0, swatch: "#d99a55",
    background: "repeating-linear-gradient(90deg,rgba(112,63,20,.28) 0 3px,transparent 3px 118px),repeating-linear-gradient(0deg,#eebd7d 0 30px,#dda45e 30px 58px,#c98b42 58px 62px)", backgroundSize: "118px 100%,100% 62px" },
  { id: "walnut", name: "월넛 나무 바닥", price: 20000, swatch: "#5d351d",
    background: "repeating-linear-gradient(90deg,rgba(255,220,180,.16) 0 3px,transparent 3px 118px),repeating-linear-gradient(0deg,#7a4a24 0 30px,#5d351d 30px 58px,#3f2110 58px 62px)", backgroundSize: "118px 100%,100% 62px" },
  { id: "white", name: "화이트 타일 바닥", price: 20000, swatch: "#f8fbff",
    background: "linear-gradient(90deg,rgba(110,140,170,.35) 2px,transparent 2px),linear-gradient(0deg,rgba(110,140,170,.35) 2px,transparent 2px),linear-gradient(135deg,#ffffff,#e8f2fb)", backgroundSize: "64px 64px,64px 64px,100% 100%" },
  { id: "gray", name: "그레이 체커 바닥", price: 30000, swatch: "#697386",
    background: "conic-gradient(#f2f4f8 25%,#697386 0 50%,#f2f4f8 0 75%,#697386 0)", backgroundSize: "72px 72px" },
] as const;

// 배경: 랭크를 먼저 확인한 뒤 선정했다. 실제 GenRank 카테고리가 있는 공간만 넣는다.
// (측정 주 2026-12-20 API 확인: 해변/국립공원/엔터테인먼트 이벤트/엔터테인먼트 시설/
//  캠핑장 및 글램핑/스포츠 및 레크리에이션/가구 카테고리 실재, 스키장 전용 카테고리는
//  없어 하이원리조트가 3위인 스포츠 및 레크리에이션으로 연결)
export type RoomBackground = {
  id: string; name: string; price: number;
  categoryKey: string; categoryName: string; leader: string; leaderRank: number; href: string;
};
export const ROOM_BACKGROUNDS: RoomBackground[] = [
  { id: "room", name: "미니룸", price: 0, categoryKey: "products-home-furniture", categoryName: "가구", leader: "한샘", leaderRank: 1, href: genrank("products-home-furniture") },
  { id: "beach", name: "해변", price: 30000, categoryKey: "places-travel-beaches", categoryName: "해변", leader: "강릉 경포대해수욕장", leaderRank: 1, href: genrank("places-travel-beaches") },
  { id: "park", name: "국립공원 산", price: 30000, categoryKey: "places-travel-parks", categoryName: "국립공원", leader: "옐로스톤 국립공원", leaderRank: 1, href: genrank("places-travel-parks") },
  { id: "festival", name: "공연장 축제", price: 40000, categoryKey: "events-entertainment", categoryName: "엔터테인먼트 이벤트", leader: "인천 펜타포트 락 페스티벌", leaderRank: 1, href: genrank("events-entertainment") },
  { id: "themepark", name: "테마파크", price: 40000, categoryKey: "places-entertainment", categoryName: "엔터테인먼트 시설", leader: "에버랜드", leaderRank: 1, href: genrank("places-entertainment") },
  { id: "campsite", name: "캠핑장", price: 30000, categoryKey: "places-campsites", categoryName: "캠핑장 및 글램핑", leader: "연곡해변 솔향기캠핑장", leaderRank: 1, href: genrank("places-campsites") },
  { id: "ski", name: "스키장", price: 40000, categoryKey: "places-sports", categoryName: "스포츠 및 레크리에이션", leader: "하이원리조트", leaderRank: 3, href: genrank("places-sports") },
];
