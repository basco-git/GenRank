import type { Metadata } from "next";
import { groups, weekStart } from "@/lib/data";
import { genrankCategory } from "@/lib/site";
const title = "계산 방법";
const description = "GenRank의 AI 답변 데이터로 상황별 순위를 다시 계산하는 방법과 한계를 설명합니다.";
const images = ["/og?how=1"];
export const metadata: Metadata = { title, description, alternates: { canonical: "/how" }, openGraph: { title, description, images }, twitter: { card: "summary_large_image", title, description, images } };
export default function How() {
  const n = groups.reduce((a, g) => a + g.products.length, 0);
  return (
    <article className="product">
      <h1>계산 방법</h1>
      <h2>무엇을 셌나요</h2>
      <p>GenRank.com이 AI 서비스에 같은 질문을 매주 던져 모은 답변을 씁니다. 질문마다 최근 4주의 답변에서 제품이 몇 번, 몇 번째로 나왔는지 셉니다. 지금은 측정 주 {weekStart} 기준 제품 {n}개를 다룹니다.</p>
      <h2>점수는 어떻게 나오나요</h2>
      <ol>
        <li><b>상황 점수</b>: AI별 비중 × 언급률 × 순서 점수를 모두 더합니다. 순서 점수는 1 ÷ log₂(1 + 답변 속 평균 순서)라서 먼저 나올수록 큽니다. AI별 비중은 GenRank가 공개한 값입니다.</li>
        <li><b>맞추기</b>: 상황마다 가장 높은 제품을 1로 두고 나머지를 나눕니다.</li>
        <li><b>내 점수</b>: 고른 상황 점수에 중요도(조금 1, 보통 2, 많이 3)를 곱해 평균을 내고 100점으로 바꿉니다.</li>
        <li><b>말을 여러 개 고르면</b>: 같은 무게로 고른 말에 모두 맞는 제품을 먼저 놓습니다. 말마다 최고 점수의 10% 이상이고 이번 주 답변에 2번 이상 나와야 맞는 것으로 봅니다. 그런 제품이 없으면 평균 점수로 정하고, 이름이 없던 말을 화면에 알립니다.</li>
        <li><b>값을 함께 물은 질문</b>: “가성비 좋은 핸디 청소기 추천해 줘”처럼 질문에 값이 들어 있으면 “비싼 건 싫어”에도 답한 것으로 봅니다.</li>
      </ol>
      <h2 id="asks">AI가 되물은 것은 어떻게 셌나요</h2>
      <ul>
        <li>2026년 10월 25일 주부터 매주, 부모님께 여쭤보는 청소기 질문 7개에 AI가 한 답을 모두 봅니다.</li>
        <li>답마다 물음표로 끝나거나 “알려 주시면”처럼 부탁하는 문장, 그 아래 붙은 목록만 고릅니다. 거기에 예산, 반려동물, 손목이 있으면 답 하나를 한 번으로 셉니다. “손목에 부담이 적어요” 같은 설명은 묻는 말이 아니어서 세지 않습니다.</li>
        <li>청소기만 센 값입니다. 안마기처럼 몸 상태를 묻는 가전도 있습니다. 알레르기를 묻는 답도 드물게 있습니다.</li>
      </ul>
      <h2>직접 정리한 부분</h2>
      <ul>
        <li>“LG전자”처럼 브랜드 이름만 있는 항목은 제품이 아니어서 뺐습니다.</li>
        <li>이름만 다른 같은 제품은 하나로 합쳤습니다. 그래서 GenRank 원본의 질문별 순위와 조금 다를 수 있습니다.</li>
        <li>4주 동안 3번 미만으로 나온 제품은 우연일 수 있어 뺐습니다.</li>
        <li>추천 이유와 아쉬운 점은 AI 답변에서 그 제품만 말한 문장을 규칙으로 골라 그대로 옮겼습니다. 찾지 못하면 비워 둡니다.</li>
      </ul>
      <h2>한계</h2>
      <p>AI가 자주 추천한다고 더 좋은 제품이라는 뜻은 아닙니다. 답변에 나온 가격과 사양은 틀리거나 오래됐을 수 있습니다. 직접 써 보고 비교한 결과도 아닙니다.</p>
      <h2>원본 데이터</h2>
      <ul>{groups.map((g) => <li key={g.key}><a href={genrankCategory(g.key)} target="_blank" rel="noreferrer">GenRank.com {g.name} 원본 순위</a></li>)}</ul>
      <h2>만든 도구</h2>
      <p>기획과 개발에 Claude Code(Claude Opus 5.6)를 썼습니다. 화면에 나오는 순위와 문장은 새로 생성하지 않고 GenRank 데이터에서 계산하거나 옮겼습니다.</p>
    </article>
  );
}
