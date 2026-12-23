export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://1deungman.vercel.app").replace(/\/$/, "");
export const SITE = "1등만 추천하는 더러운 세상";
export const groupPath = (g: string) => `/${g}`;
export const productPath = (g: string, id: string) => `/${g}/${encodeURIComponent(id)}`;
export const situationPath = (g: string, key: string) => `/${g}/q/${key}`;
export const genrankQuestion = (slug: string) => `https://www.genrank.com/ko-kr/q/${slug}`;
export const genrankCategory = (key: string) => `https://www.genrank.com/ko-kr/c/${key}`;
export const genrankEntity = (slug: string) => `https://www.genrank.com/ko-kr/e/${encodeURIComponent(slug)}`;
export const shoppingUrl = (name: string) => `https://search.shopping.naver.com/search/all?query=${encodeURIComponent(name.replace(/[()]/g, " "))}`;
