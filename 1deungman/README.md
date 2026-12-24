# 1등만 추천하는 더러운 세상

AI는 엄마 손목을 모릅니다. 그래서 엄마께 직접 여쭤봐 주는 웹 앱입니다.
부모님이 "청소기 하나 사 줘"라고 전화하신 직후, 대신 골라 드려야 하는 자녀가 엽니다.
배포 주소: https://1deungman.vercel.app

GenRank.com 개발 트랙 출품작이며 화면의 모든 순위는 GenRank API 데이터에서 계산합니다. (출처: GenRank.com)

## 알게 된 것

제품군 10종에 구매 상황 47개를 물었더니 **종합 1등이 38번 밀려났습니다.** (측정 주 2026-12-20)
예를 들어 "드립 커피머신 괜찮은 거 추천해 줘"의 1등은 커피머신 종합 22등 제품입니다.

## 쓰는 방법

1. 자녀가 누구께 어떤 가전을 드릴지 고르고 링크를 보냅니다. 통화 중이면 들으면서 대신 누릅니다(`/ask/{제품군}`).
2. 부모님은 큰 글씨 화면에서 "손목이 아파", "비싼 건 싫어" 같은 말을 세 개까지 누르고 "다 골랐어"를 한 번 누릅니다.
3. 자녀가 열어 둔 화면(`/room/{번호}`)에 답이 저절로 뜹니다. 자녀는 그 말에 맞는 제품 하나와 AI가 말한 이유, 가격 비교 링크, 엄마 동네나 내 주변의 매장(카카오 로컬 API), 결제 전 확인할 것을 받습니다(`/answer/{제품군}`).
4. "같이 정하기"를 누르면 가족 결정 화면(`/deal/{번호}`)이 열립니다. 부모님은 따로 받은 링크(`/see/{번호}`)에서 "좋다, 이걸로"나 "다른 거 볼래"를 누르고, 다른 거를 누르면 다음 후보가 바로 나옵니다.
5. 자녀가 실제 파는 값과 구매처를 적고 반반이나 원하는 비율로 나누면, 형제자매가 각자 자기 몫에 동의합니다. 값, 비율, 제품이 바뀌면 앞서 받은 동의는 지워집니다.
6. 찜해 두고 다음 주 순위와 비교할 수도 있습니다.

부모님이 문장으로 적으면 낱말 규칙으로 맞는 말을 골라 줍니다(`src/lib/hear.mjs`). 이 처리는 브라우저 안에서만 하고 문장을 보내거나 저장하지 않으며, 못 알아들으면 모른다고 말합니다.
부모님이 누르는 말은 모두 GenRank의 상황 질문 하나와 이어집니다(`src/lib/family.mjs`). 답은 자녀 화면에 띄우려고 고른 번호만 Neon Postgres에 30일 동안 맡아 두고, 이름이나 연락처는 받지 않습니다(`src/lib/rooms.mjs`). `DATABASE_URL`이 없으면 링크로 답을 주고받습니다.
가족 결정도 30일 동안만 볼 수 있고, 이름 대신 첫째, 둘째 같은 자리로 구분합니다. 누가 동의했는지는 브라우저가 만든 임의의 값으로만 알아봅니다. 부모님 화면과 그 응답에는 값과 분담을 보내지 않습니다. 약속을 적어 두는 기능이며 돈을 보내거나 받지 않습니다(`src/lib/deal.mjs`).
내 것을 고를 때는 `/vacuum`처럼 제품군 주소에서 조건을 직접 고릅니다.

## 계산식

- 상황 점수 = Σ(AI별 비중 × 최근 4주 언급률 × 1 ÷ log₂(1 + 답변 속 평균 순서))
- 내 점수 = 고른 상황 점수(최고 제품을 1로 맞춤)를 중요도로 가중 평균해 100점으로 환산
- 종합 순위 = GenRank 카테고리 순위에서 브랜드 이름과 다른 품목을 빼고 다시 센 순위

이름만 다른 같은 제품은 합쳤고, 4주 동안 3번 미만으로 나온 제품은 뺐습니다. 규칙은 `scripts/product-rules.mjs`에 있습니다.
AI가 자주 추천했다는 뜻이며 품질이나 판매 순위가 아닙니다. 캐릭터 대사는 직접 쓴 농담이고, AI 이름이 붙은 문장만 실제 답변입니다.

## 구조

| 위치 | 하는 일 |
|---|---|
| `scripts/fetch-situations.mjs` | 순위와 질문별 AI 답변 수집 |
| `scripts/product-rules.mjs` | 제품군, 상황, 같은 제품 묶기, 제외 규칙 |
| `scripts/evidence.mjs` | 답변 원문에서 그 제품만 말한 문장 고르기 |
| `src/lib/genrank.mjs` | 앱 서버에서 GenRank API 호출 |
| `src/lib/build-group.mjs` | API 응답을 화면용 순위로 정리 |
| `src/lib/deal.mjs` | 가족 결정: 부모님 답, 비용 나누기, 동의 |
| `src/lib/stores.mjs` | 카카오 로컬 API로 가까운 가전 매장 찾기 |
| `scripts/build-products.mjs` | 화면용 `src/data/products.json` 만들기 |
| `src/lib/engine.mjs` | 순위 다시 매기기, 뒤집히는 조건 찾기 |
| `src/lib/lines.ts` | 상황별 푸념과 캐릭터 대사 |

제품군을 늘리려면 `fetch-situations.mjs`의 GROUPS, `product-rules.mjs`, `lines.ts`, `character.tsx`에 추가합니다.

## 실행 방법

```bash
cd 1deungman
npm install
npm run dev     # http://localhost:3000
npm test
```

GenRank API를 부르려면 `1deungman/.env.local`에 `GENRANK_API_KEY=발급받은 키`를 넣습니다. 키가 없으면 저장된 데이터로 동작합니다. 키는 서버에서만 쓰며 저장소와 브라우저에 나가지 않습니다.

저장된 데이터를 직접 새로 받으려면 `GENRANK_API_KEY`를 환경 변수로 넣고 `npm run fetch-data`, `npm run build-data`를 실행합니다.

## 쓴 GenRank.com API 경로

기본 주소는 `https://www.genrank.com/api/v2`이고, `Authorization: Bearer <키>`로 부릅니다.

| 경로 | 쓰는 곳 | 코드 |
|---|---|---|
| `GET /categories/{key}/rankings?language=ko&limit=100` | 제품군 종합 순위 | `1deungman/src/lib/genrank.mjs`, `1deungman/scripts/fetch-situations.mjs` |
| `GET /questions/results?language=ko&slugs=...` | 상황 질문별 AI 답변과 4주 집계 | 위와 같음 |
| `GET /categories/{key}/questions?language=ko` | 제품군의 질문 목록 | `1deungman/scripts/fetch-situations.mjs` |
| `GET /runs?language=ko&weeks=4` | 새 측정 주 확인 | `1deungman/scripts/check-new-week.mjs` |

앱 서버의 `/api/genrank/{제품군}`이 GenRank API를 부르고, 계산한 결과를 하루 동안 저장해 씁니다. 화면은 저장된 순위로 먼저 뜨고, 응답이 오면 그 순위로 바뀝니다. 응답이 늦거나, 비었거나, 실패하면 화면에 알리고 저장된 순위를 보여 줍니다. 새 측정 주가 나오면 GitHub Actions가 저장된 데이터도 갱신합니다.

## 쓴 AI 도구

기획, 코드, 문구에 Claude Code(Claude Opus 5.6)를 썼습니다. 앱이 실행되는 동안에는 생성형 AI를 부르지 않습니다.
