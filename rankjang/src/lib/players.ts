// 시뮬레이션 참여자 50명: 닉네임·투자 성향·선호 카테고리·활동 빈도를 가진 단일 풀.
// 체결 피드, 리그, 종목 토론방이 모두 이 풀을 공유한다.
import { categories } from "@/lib/market";

export type Style = "공격형" | "안정형" | "추세추종" | "역발상" | "배당형";
export type Player = {
  id: number;
  name: string;
  style: Style;
  favCategoryKey: string;
  favCategoryName: string;
  activity: number; // 0.3~1.0, 틱마다 활성화될 확률 가중치
  profitPct: number; // 리그 수익률 (시드 고정)
  trades: number; // 등급 산정용 누적 거래
  holdings: number; // 등급 산정용 보유 종목 수
  dividendClaims: number; // 등급 산정용 배당 수령 횟수
};

const NAMES = [
  "순위헌터", "개미왕김철수", "역전의명수", "저평가줍줍", "차트보는고양이",
  "다음주1위", "존버는승리", "랭킹개미", "물타기전문", "손절장인",
  "새벽개미", "AI추천신봉자", "떡상기원", "순위분석가", "브랜드덕후",
  "배당수집가", "가치투자러", "모멘텀킴", "역발상장인", "장기보유자",
  "단타요정", "저점매수왕", "고점매도신", "분산투자러", "집중투자왕",
  "카페순례자", "게임덕후99", "뷰티픽커", "패션헌터", "여행계획러",
  "반려집사", "헬스매니아", "음악광팬", "영화평론가", "드라마정주행",
  "주식초보탈출", "랭킹탐험가", "데이터분석가", "질문수집가", "인용출처왕",
  "합의도체크", "격차계산러", "추세읽기", "반등노리기", "안전제일",
  "과감한베팅", "소액분산러", "주간정산러", "시즌우승후보", "조용한관망러",
];

const STYLES: Style[] = ["공격형", "안정형", "추세추종", "역발상", "배당형"];

// 이름 기반 시드 난수: 새로고침해도 같은 참여자 구성이 유지된다
function seeded(name: string) {
  let seed = 0;
  for (const ch of name) seed = (seed * 31 + ch.charCodeAt(0)) % 9973;
  return () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
}

export const PLAYERS: Player[] = NAMES.map((name, i) => {
  const rnd = seeded(name);
  const style = STYLES[i % STYLES.length];
  const fav = categories[(i * 7 + Math.floor(rnd() * 3)) % categories.length];
  // 수익률: 성향별 분포 + 시드. 공격형은 변동 폭이 크고 안정형은 좁다
  const spread = style === "공격형" ? 34 : style === "역발상" ? 26 : style === "추세추종" ? 22 : style === "배당형" ? 14 : 12;
  const center = style === "안정형" || style === "배당형" ? 2.5 : 0.5;
  const profitPct = Math.round((center + (rnd() - 0.46) * spread) * 10) / 10;
  return {
    id: i,
    name,
    style,
    favCategoryKey: fav.key,
    favCategoryName: fav.name,
    activity: Math.round((0.3 + rnd() * 0.7) * 100) / 100,
    profitPct,
    trades: 3 + Math.floor(rnd() * 24),
    holdings: 1 + Math.floor(rnd() * 6),
    dividendClaims: style === "배당형" ? 2 + Math.floor(rnd() * 3) : Math.floor(rnd() * 3),
  };
});

export const PLAYER_COUNT = PLAYERS.length;

// 활동 빈도 가중 추첨: 활동적인 참여자가 더 자주 등장한다
export function pickPlayer(rnd: () => number = Math.random): Player {
  const total = PLAYERS.reduce((sum, p) => sum + p.activity, 0);
  let roll = rnd() * total;
  for (const p of PLAYERS) { roll -= p.activity; if (roll <= 0) return p; }
  return PLAYERS[PLAYERS.length - 1];
}

// 종목 토론방용: 선호 카테고리가 맞는 참여자가 훨씬 자주 등장한다
export function pickPlayerForCategory(categoryKey: string, rnd: () => number = Math.random): Player {
  const weight = (p: Player) => p.activity * (p.favCategoryKey === categoryKey ? 8 : 1);
  const total = PLAYERS.reduce((sum, p) => sum + weight(p), 0);
  let roll = rnd() * total;
  for (const p of PLAYERS) { roll -= weight(p); if (roll <= 0) return p; }
  return PLAYERS[PLAYERS.length - 1];
}

// 컴퓨터 봇은 어디서든 닉네임 뒤에 [봇] 표시를 붙인다.
export const botName = (name: string) => `${name} [봇]`;
