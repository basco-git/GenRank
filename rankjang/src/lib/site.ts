// 사이트 기준 URL과 전용 주소 경로. canonical·OG·sitemap·robots가 모두 이 값을 쓴다.
// NEXT_PUBLIC_SITE_URL이 없으면 실제 배포 주소를 기본값으로 써서,
// 환경변수를 빠뜨려도 canonical이 localhost로 나가지 않게 한다.
export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://rankjang.vercel.app").replace(/\/$/, "");
export const categoryPath = (key: string) => `/category/${key}`;
export const stockPath = (cat: string, slug: string) => `/stock/${cat}/${encodeURIComponent(slug)}`;
