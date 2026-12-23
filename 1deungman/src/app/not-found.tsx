import Link from "next/link";
export default function NotFound() {
  return <article className="product"><h1>순위 밖이에요</h1><p>주소가 바뀌었거나 이번 주 순위에서 빠진 제품이에요. <Link href="/">처음부터 다시 매기기</Link></p></article>;
}
