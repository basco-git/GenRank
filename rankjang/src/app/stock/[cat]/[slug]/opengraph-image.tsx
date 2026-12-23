import { stockOgImage, ogSize, ogContentType } from "@/lib/og";

export const size = ogSize;
export const contentType = ogContentType;
export const alt = "종목 AI 추천 순위 — 랭크장";

// 종목 400개의 OG 이미지를 빌드 때 전부 만들면 빌드가 수 분으로 늘어나므로,
// 종목별 이미지는 요청 시 생성한다(카테고리 20개는 정적 생성). 데이터는 캐시 JSON이라
// 생성 결과는 측정 주가 바뀔 때까지 같다.
export default async function OgImage({ params }: { params: Promise<{ cat: string; slug: string }> }) {
  const { cat, slug } = await params;
  return stockOgImage(cat, slug);
}
