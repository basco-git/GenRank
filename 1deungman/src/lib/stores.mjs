// 카카오 로컬 API(키워드로 장소 검색)로 가전 매장을 찾는다. 앱 서버에서만 쓴다.
//   GET https://dapi.kakao.com/v2/local/search/keyword.json
export const KAKAO_API = "https://dapi.kakao.com/v2/local/search/keyword.json";
// 찾을 말 → 매장 이름에 꼭 들어 있어야 하는 말
export const CHAINS = { "LG전자 베스트샵": "베스트샵", 삼성스토어: "삼성스토어", 롯데하이마트: "하이마트", 전자랜드: "전자랜드" };
const NOT_STORE = /주차장|충전|서비스센터|물류|ATM|정류장|사거리|LX|모바일/;
const MAX = 5;

export const cleanArea = (v) => (typeof v === "string" && /^[0-9A-Za-z가-힣 ]{2,20}$/.test(v.trim()) ? v.trim().replace(/\s+/g, " ") : null);
export const cleanSpot = (x, y) => (Number.isFinite(x) && Number.isFinite(y) && x > 124 && x < 132 && y > 33 && y < 39 ? { x, y } : null);

// where: { area: "수원 영통구" } 또는 { x: 경도, y: 위도 }
export async function findStores(chains, where, { apiKey, fetchImpl = fetch, timeoutMs = 6000 }) {
  const lists = await Promise.all(chains.map(async (chain) => {
    const q = new URLSearchParams(where.area
      ? { query: `${where.area} ${chain}`, size: "5" }
      : { query: chain, x: String(where.x), y: String(where.y), radius: "20000", sort: "distance", size: "5" });
    const res = await fetchImpl(`${KAKAO_API}?${q}`, { headers: { Authorization: `KakaoAK ${apiKey}` }, signal: AbortSignal.timeout(timeoutMs), cache: "no-store" });
    if (!res.ok) throw new Error(`카카오 ${res.status}`);
    const body = await res.json();
    return (body.documents || [])
      .filter((d) => d.place_name?.replace(/\s/g, "").includes(CHAINS[chain]) && !NOT_STORE.test(d.place_name))
      .map((d) => ({
        id: d.id, name: d.place_name, address: d.road_address_name || d.address_name || "", phone: /^[\d-]{8,14}$/.test(d.phone || "") ? d.phone : "",
        url: /^https?:\/\/place\.map\.kakao\.com\//.test(d.place_url || "") ? d.place_url.replace(/^http:/, "https:") : "",
        meters: !where.area && d.distance ? Number(d.distance) : null,
      }));
  }));
  const seen = new Set();
  const unique = (l) => l.filter((s) => !seen.has(s.id) && seen.add(s.id));
  if (!where.area) return unique(lists.flat().sort((a, b) => a.meters - b.meters)).slice(0, MAX);
  // 동네로 찾으면 거리를 모르니 매장 종류마다 하나씩 번갈아 고른다.
  const mixed = [];
  for (let i = 0; i < 5; i++) for (const l of lists) if (l[i]) mixed.push(l[i]);
  return unique(mixed).slice(0, MAX);
}
export const farText = (m) => (m < 1000 ? `${Math.round(m / 10) * 10}m` : `${(m / 1000).toFixed(1)}km`);
