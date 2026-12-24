// Vercel에 남은 옛 환경 변수가 덮어쓰지 않도록 주소를 여기서만 정한다.
export const siteUrl = "https://1deungman.vercel.app";
export const SITE = "1등만 추천하는 더러운 세상";
export const groupPath = (g: string) => `/${g}`;
export const productPath = (g: string, id: string) => `/${g}/${encodeURIComponent(id)}`;
export const situationPath = (g: string, key: string) => `/${g}/q/${key}`;
export const genrankQuestion = (slug: string) => `https://www.genrank.com/ko-kr/q/${slug}`;
export const genrankCategory = (key: string) => `https://www.genrank.com/ko-kr/c/${key}`;
export const genrankEntity = (slug: string) => `https://www.genrank.com/ko-kr/e/${encodeURIComponent(slug)}`;
export const shoppingUrl = (name: string) => `https://search.shopping.naver.com/search/all?query=${encodeURIComponent(name.replace(/[()]/g, " "))}`;
export const danawaUrl = (name: string) => `https://search.danawa.com/dsearch.php?query=${encodeURIComponent(name.replace(/[()]/g, " "))}`;
export const mapUrl = (place: string) => `https://map.kakao.com/link/search/${encodeURIComponent(place)}`;
