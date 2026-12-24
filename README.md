# GenRank 공모전 저장소

GenRank 공모전 출품작을 모아 둔 저장소입니다.

## 1등만 추천하는 더러운 세상 (개발 트랙)

부모님 가전을 대신 고르는 자녀를 위한 웹 앱입니다. 링크를 보내면 부모님이 "손목이 아파" 같은 말을 누르고, 자녀는 그 말에 맞는 제품과 AI가 말한 이유, 가격 비교, 엄마 동네의 매장을 받습니다. 그다음 부모님의 "좋다, 이걸로"와 형제자매의 비용 분담 동의까지 한 화면에서 모읍니다.

- 배포 주소: https://1deungman.vercel.app
- 소스와 설명: [`1deungman/`](1deungman/) 폴더, [`1deungman/README.md`](1deungman/README.md)

누가 언제: 부모님이 "청소기 하나 사 줘"라고 전화하신 직후, 대신 골라 드려야 하는 자녀가 엽니다.

### 실행 방법

```bash
cd 1deungman
npm install
npm run dev     # http://localhost:3000
npm test
```

GenRank API를 부르려면 `1deungman/.env.local`에 `GENRANK_API_KEY=발급받은 키`를 넣습니다. 키가 없으면 저장된 데이터로 동작합니다. 키는 서버에서만 쓰며 저장소와 브라우저에 나가지 않습니다.

### 쓴 GenRank.com API 경로

기본 주소는 `https://www.genrank.com/api/v2`이고, `Authorization: Bearer <키>`로 부릅니다.

| 경로 | 쓰는 곳 | 코드 |
|---|---|---|
| `GET /categories/{key}/rankings?language=ko&limit=100` | 제품군 종합 순위 | `1deungman/src/lib/genrank.mjs`, `1deungman/scripts/fetch-situations.mjs` |
| `GET /questions/results?language=ko&slugs=...` | 상황 질문별 AI 답변과 4주 집계 | 위와 같음 |
| `GET /categories/{key}/questions?language=ko` | 제품군의 질문 목록 | `1deungman/scripts/fetch-situations.mjs` |
| `GET /runs?language=ko&weeks=4` | 새 측정 주 확인 | `1deungman/scripts/check-new-week.mjs` |

앱 서버의 `/api/genrank/{제품군}`이 GenRank API를 부르고, 계산한 결과를 하루 동안 저장해 씁니다. 화면은 저장된 순위로 먼저 뜨고, 응답이 오면 그 순위로 바뀝니다. 응답이 늦거나, 비었거나, 실패하면 화면에 알리고 저장된 순위를 보여 줍니다. 새 측정 주가 나오면 GitHub Actions가 저장된 데이터도 갱신합니다.

AI가 추천한 순위이며 품질이나 판매 순위가 아닙니다. 출처: GenRank.com

## SNS 그랑프리: AI 추천 순위 레이스

AI가 추천하는 SNS 순위 데이터를 F1 레이싱 애니메이션으로 표현한 영상입니다.

- 소스와 파일: [`sns-grand-prix/`](sns-grand-prix/) 폴더
- 자세한 설명: [`sns-grand-prix/README.md`](sns-grand-prix/README.md)
