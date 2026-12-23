# 1등만 추천하는 더러운 세상

AI가 꼽은 1등이 내 사정에 맞지 않을 때, 그 상황에서 더 자주 추천된 후순위 제품을 찾아 주는 웹 앱입니다.
배포 주소: https://1deungman.vercel.app

GenRank.com 개발 트랙 출품작이며 화면의 모든 순위는 GenRank API 데이터에서 계산합니다. (출처: GenRank.com)

## 알게 된 것

제품군 7종에 구매 상황 36개를 물었더니 **종합 1등이 30번 밀려났습니다.** (측정 주 2026-12-20)
예를 들어 "드립 커피머신 괜찮은 거 추천해 줘"의 1등은 커피머신 종합 22등 제품입니다.

## 쓰는 방법

1. 청소기, 커피머신, 정수기, 공기청정기, TV, 노트북, 이어폰·헤드폰 중 하나를 고릅니다.
2. "청소하다 손목 나가요"처럼 짜증 나는 상황을 누릅니다. 여러 개를 고르고 중요도를 조절할 수 있습니다.
3. 순위가 다시 매겨지고, 추천 이유와 각오할 점, 1등이 뒤집히는 조건이 나옵니다.
4. 가격을 보러 가거나, 찜해 두고 다음 주 순위와 비교하거나, 같은 결과가 열리는 주소를 공유합니다.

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
| `scripts/build-products.mjs` | 화면용 `src/data/products.json` 만들기 |
| `src/lib/engine.mjs` | 순위 다시 매기기, 뒤집히는 조건 찾기 |
| `src/lib/lines.ts` | 상황별 푸념과 캐릭터 대사 |

제품군을 늘리려면 `fetch-situations.mjs`의 GROUPS, `product-rules.mjs`, `lines.ts`, `character.tsx`에 추가합니다.

## 실행

```bash
npm install
npm run dev      # 저장된 데이터로 동작하므로 API 키가 없어도 됩니다
npm test
```

데이터를 새로 받으려면 `GENRANK_API_KEY`를 환경 변수로 넣고 `npm run fetch-data`, `npm run build-data`를 실행합니다.
평소에는 GitHub Actions가 매주 월요일과 화요일에 새 측정 주를 확인해 자동으로 갱신합니다.

## 쓴 AI 도구

기획, 코드, 문구에 Claude Code(Claude Opus 5.6)를 썼습니다. 앱이 실행되는 동안에는 생성형 AI를 부르지 않습니다.
