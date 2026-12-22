import { categories, Stock } from "@/lib/market";

export type RoomGroup = "가구" | "소품" | "생활" | "배경";
export type RoomItem = {
  id: string;
  name: string;
  group: RoomGroup;
  slot: string;
  slotLabel: string;
  price: number;
  desc: string;
  kind: string;
  color: string;
  accent: string;
  categoryKey: string;
  rank: number;
};

// 물건은 실제 GenRank 카테고리 순위와 텍스트로만 연결한다. 브랜드 로고·상표 이미지는 쓰지 않는다.
export const ROOM_ITEMS: RoomItem[] = [
  { id: "sofa", name: "은행 라운지 소파", group: "가구", slot: "sofa", slotLabel: "소파 자리", price: 45000, desc: "은행 대기실처럼 강아지 둘이 나란히 앉아 시장을 보는 자리예요.", kind: "sofa", color: "#2f7d68", accent: "#f2c94c", categoryKey: "services-financial", rank: 1 },
  { id: "desk", name: "AI 분석 데스크", group: "가구", slot: "desk", slotLabel: "책상 자리", price: 38000, desc: "AI에게 물어보며 다음 주 순위를 예측하고 메모하는 책상이에요.", kind: "desk", color: "#9a6a3f", accent: "#334155", categoryKey: "software-ai", rank: 1 },
  { id: "wardrobe", name: "시즌 옷장", group: "가구", slot: "wardrobe", slotLabel: "옷장 자리", price: 52000, desc: "시즌이 바뀔 때마다 방 분위기를 정리해 줘요.", kind: "wardrobe", color: "#7c5c46", accent: "#e8dcc8", categoryKey: "products-fashion", rank: 2 },
  { id: "bed", name: "나이트 케어 침대", group: "가구", slot: "bed", slotLabel: "침대 자리", price: 60000, desc: "자기 전 피부 관리를 하고 주간 순위 발표를 기다리며 쉬는 침대예요.", kind: "bed", color: "#dbeafe", accent: "#2563eb", categoryKey: "products-beauty", rank: 1 },
  { id: "rug", name: "피크닉 러그", group: "가구", slot: "rug", slotLabel: "바닥 자리", price: 24000, desc: "여행지 피크닉 기분으로 방 가운데를 채우는 러그예요.", kind: "rug", color: "#b42318", accent: "#f6e7c8", categoryKey: "places-travel", rank: 5 },

  { id: "coffee", name: "홈카페 세트", group: "소품", slot: "coffee", slotLabel: "커피 자리", price: 28000, desc: "카페 커피와 컵 세트로 아침 출석 후 퀴즈를 풀어요.", kind: "coffee", color: "#3f3f46", accent: "#f59e0b", categoryKey: "places-cafes", rank: 1 },
  { id: "tv", name: "스트리밍 TV", group: "소품", slot: "tv", slotLabel: "TV 자리", price: 55000, desc: "스트리밍 영상과 주간 순위 발표를 큰 화면으로 보는 TV예요.", kind: "tv", color: "#111827", accent: "#38bdf8", categoryKey: "content-tv", rank: 1 },
  { id: "speaker", name: "음악 감상 스피커", group: "소품", slot: "speaker", slotLabel: "스피커 자리", price: 22000, desc: "체결 피드를 보며 좋아하는 아티스트 음악을 듣는 스피커예요.", kind: "speaker", color: "#27272a", accent: "#facc15", categoryKey: "content-music", rank: 1 },
  { id: "console", name: "농장 게임기", group: "소품", slot: "console", slotLabel: "게임기 자리", price: 34000, desc: "장 마감 후 농장 게임을 하며 강아지들과 노는 게임기예요.", kind: "console", color: "#e5e7eb", accent: "#0d5c46", categoryKey: "content-gaming", rank: 1 },
  { id: "poster", name: "영화 포스터 액자", group: "소품", slot: "poster", slotLabel: "벽 액자 자리", price: 18000, desc: "벽에 걸어 두는 영화 분위기 액자예요.", kind: "poster", color: "#fef3c7", accent: "#92400e", categoryKey: "content-film", rank: 2 },
  { id: "map", name: "여행 지도", group: "소품", slot: "poster", slotLabel: "벽 액자 자리", price: 20000, desc: "다음 시즌 목표를 표시하는 여행 지도예요.", kind: "map", color: "#dcfce7", accent: "#15803d", categoryKey: "places-travel", rank: 1 },
  { id: "petbed", name: "강아지 장난감 방석", group: "소품", slot: "petbed", slotLabel: "강아지 자리", price: 16000, desc: "장난감을 물고 와서 두 강아지가 번갈아 눕는 폭신한 방석이에요.", kind: "petbed", color: "#fbcfe8", accent: "#be185d", categoryKey: "products-pets", rank: 2 },
  { id: "plant", name: "차나무 화분", group: "소품", slot: "plant", slotLabel: "화분 자리", price: 14000, desc: "차 한 잔을 떠올리게 하는 작은 차나무 화분이에요.", kind: "plant", color: "#b45309", accent: "#16a34a", categoryKey: "products-food", rank: 3 },
  { id: "lamp", name: "메이크업 조명", group: "소품", slot: "lamp", slotLabel: "조명 자리", price: 26000, desc: "화장대 거울 앞에서 켜는 밝고 따뜻한 조명이에요.", kind: "lamp", color: "#f59e0b", accent: "#78350f", categoryKey: "products-beauty", rank: 3 },
  { id: "phone", name: "스마트폰 거치대", group: "소품", slot: "phone", slotLabel: "거치대 자리", price: 15000, desc: "통신 알림과 급등·급락 소식을 바로 확인하는 거치대예요.", kind: "phone", color: "#111827", accent: "#22c55e", categoryKey: "services-telecom", rank: 1 },

  { id: "takeout", name: "테이크아웃 커피", group: "생활", slot: "coffee", slotLabel: "커피 자리", price: 12000, desc: "카페에서 사 온 테이크아웃 커피예요. 출석 후 한 잔 어때요.", kind: "takeout", color: "#fff", accent: "#b45309", categoryKey: "places-cafes", rank: 2 },
  { id: "camera", name: "미러리스 카메라", group: "생활", slot: "desk", slotLabel: "책상 자리", price: 68000, desc: "강아지들 사진을 찍어 주는 카메라예요.", kind: "camera", color: "#111827", accent: "#38bdf8", categoryKey: "products-electronics", rank: 1 },
  { id: "earbuds", name: "무선 이어폰", group: "생활", slot: "phone", slotLabel: "거치대 자리", price: 32000, desc: "체결 알림과 음악을 듣는 무선 이어폰이에요.", kind: "earbuds", color: "#fff", accent: "#9ca3af", categoryKey: "products-electronics", rank: 3 },
  { id: "supplement", name: "홍삼 영양제", group: "생활", slot: "plant", slotLabel: "화분 자리", price: 30000, desc: "주간 순위 발표를 기다리며 챙겨 먹는 영양제예요.", kind: "supplement", color: "#b42318", accent: "#f2c94c", categoryKey: "products-health", rank: 6 },
  { id: "car", name: "전기차와 주차장", group: "생활", slot: "car", slotLabel: "주차 자리", price: 90000, desc: "방 한쪽에 주차해 둔 전기차예요. 다음 시즌 여행을 준비해요.", kind: "car", color: "#38bdf8", accent: "#111827", categoryKey: "products-vehicles", rank: 1 },
  { id: "delivery", name: "장보기 배달 박스", group: "생활", slot: "rug", slotLabel: "바닥 자리", price: 20000, desc: "마트에서 배달 온 장보기 박스예요.", kind: "delivery", color: "#d6a35c", accent: "#0d5c46", categoryKey: "products-food", rank: 1 },
  { id: "cream", name: "수분 크림", group: "생활", slot: "lamp", slotLabel: "조명 자리", price: 18000, desc: "자기 전 바르는 수분 크림이에요.", kind: "cream", color: "#dbeafe", accent: "#2563eb", categoryKey: "products-beauty", rank: 2 },
  { id: "clothes", name: "옷걸이 옷", group: "생활", slot: "wardrobe", slotLabel: "옷장 자리", price: 26000, desc: "시즌 옷장에 걸어 둔 기본 옷이에요.", kind: "clothes", color: "#f3e5cf", accent: "#b45309", categoryKey: "products-fashion", rank: 1 },
  { id: "piggy", name: "저금통", group: "생활", slot: "desk", slotLabel: "책상 자리", price: 15000, desc: "배당 포인트를 조금씩 모아 두는 저금통이에요.", kind: "piggy", color: "#facc15", accent: "#b45309", categoryKey: "services-financial", rank: 2 },
  { id: "suitcase", name: "일본 여행 가방", group: "생활", slot: "bed", slotLabel: "침대 자리", price: 42000, desc: "다음 시즌 일본 여행을 준비하는 가방이에요.", kind: "suitcase", color: "#f59e0b", accent: "#78350f", categoryKey: "places-travel", rank: 1 },
  { id: "petfood", name: "강아지 사료", group: "생활", slot: "petbed", slotLabel: "강아지 자리", price: 22000, desc: "두 강아지가 좋아하는 사료 포대와 밥그릇이에요.", kind: "petfood", color: "#fbcfe8", accent: "#be185d", categoryKey: "products-pets", rank: 1 },
  { id: "bg-city", name: "기업 스카이라인 배경", group: "배경", slot: "background", slotLabel: "배경", price: 70000, desc: "기업 본사들이 모인 스카이라인을 창밖으로 보는 배경이에요.", kind: "bg-city", color: "#dbeafe", accent: "#334155", categoryKey: "orgs-companies", rank: 1 },
  { id: "bg-sunset", name: "노을 여행 배경", group: "배경", slot: "background", slotLabel: "배경", price: 65000, desc: "여행지 순위를 보며 쉬는 노을 배경이에요.", kind: "bg-sunset", color: "#ffedd5", accent: "#ea580c", categoryKey: "places-travel", rank: 2 },
  { id: "bg-social", name: "소셜 패턴 벽지", group: "배경", slot: "background", slotLabel: "배경", price: 48000, desc: "SNS 순위처럼 경쾌한 동그라미 패턴 벽지예요.", kind: "bg-pattern", color: "#fdf2f8", accent: "#db2777", categoryKey: "software-social-networks", rank: 1 },
  { id: "bg-night", name: "디지털 자산 별밤 배경", group: "배경", slot: "background", slotLabel: "배경", price: 75000, desc: "디지털 자산 순위를 닮은 반짝이는 밤 배경이에요.", kind: "bg-night", color: "#172554", accent: "#facc15", categoryKey: "digital-assets", rank: 1 },
  { id: "bg-shop", name: "쇼핑 거리 배경", group: "배경", slot: "background", slotLabel: "배경", price: 58000, desc: "택배 상자가 오가는 쇼핑 거리를 떠올리는 배경이에요.", kind: "bg-shop", color: "#fef9c3", accent: "#0d5c46", categoryKey: "software-ecommerce", rank: 2 },
];

export const roomItemById = new Map(ROOM_ITEMS.map((item) => [item.id, item]));

export function linkedStock(item: RoomItem): Stock | null {
  const cat = categories.find((c) => c.key === item.categoryKey);
  const stock = cat?.stocks.find((s) => s.rank === item.rank) || cat?.stocks[0];
  return cat && stock ? ({ ...stock, categoryKey: cat.key, categoryName: cat.name } as Stock) : null;
}
