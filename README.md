# GenRank 공모전 저장소

GenRank 공모전 출품작을 모아 둔 저장소입니다.

## 1등만 추천하는 더러운 세상 (개발 트랙)

"괜찮다~ 아무거나 사." 엄마 말에 자막을 켜면 (손목이 아파). 부모님이 직접 고른 속말을 자막으로 받고, 그 말에 맞춰 AI 추천 1등을 다시 뽑는 웹 앱입니다. 추천 이유, 가격 비교, 동네 매장, 형제자매의 비용 분담 동의까지 이어지고, 2주 뒤에는 "써 보니까 어떠세요?"(제2화)를 여쭤봅니다.

- 배포 주소: https://1deungman.vercel.app
- 소스와 설명: [`1deungman/`](1deungman/) 폴더, [`1deungman/README.md`](1deungman/README.md)

누가 언제: 부모님이 "청소기 하나 사 줘"라고 전화하신 직후, 대신 골라 드려야 하는 자녀가 엽니다.

### 데이터에서 알게 된 것

"괜찮다"만 믿으면 다른 걸 삽니다. 부모님 가전 8종의 속말 35개 중 **28개에서 AI 종합 1등이 바뀌었고,** **20개에서는 AI 답변에 종합 1등 이름이 한 번도 나오지 않았습니다.** "부모님 쓰시기 좋은 효도폰 추천해 줘"에 AI가 한 답 26개에서 종합 1등 갤럭시 S26 울트라는 0번, 갤럭시 A37은 11번 나왔습니다. (측정 주 2026-12-20)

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
| `GET /questions/{slug}/results?language=ko&week=...` | 지난 주 답변(되묻기를 9주로 셈) | `1deungman/scripts/fetch-history.mjs` |

앱 서버의 `/api/genrank/{제품군}`이 GenRank API를 부르고, 계산한 결과를 하루 동안 저장해 씁니다. 화면은 저장된 순위로 먼저 뜨고, 응답이 오면 그 순위로 바뀝니다. 응답이 늦거나, 비었거나, 실패하면 화면에 알리고 저장된 순위를 보여 줍니다. 새 측정 주가 나오면 GitHub Actions가 저장된 데이터도 갱신합니다.

### 화면을 이렇게 만든 이유

![휴대폰 화면 네 장: 자막을 켠 첫 화면, 엄마가 속말을 고르는 화면, 자막이 도착한 화면, 자녀가 보는 결과](1deungman/docs/screens.png)

![이어지는 화면 네 장: 엔딩 크레딧, 제2화를 기다리는 자녀 화면, 부모님의 제2화 화면, 스틸컷](1deungman/docs/screens-2.png)

(휴대폰 폭 390px, 로컬 실행 화면)

- **틀은 주말 저녁 가족드라마입니다.** 겉말은 흰 자막, 속말은 노란 자막입니다. 검은 화면의 노랑은 부모님 속말과 자막을 켜는 단추에만 씁니다.
- **자막은 부모님이 직접 고르신 말만 씁니다.** 앱이 속마음을 짐작하지 않습니다. 첫 화면의 엄마와 대사는 예시라고 밝힙니다.
- **부모님 화면은 누를 것만 둡니다.** 답 버튼은 글자 25px, 높이 72px 이상이고 메뉴가 없습니다. 값은 보여 드리지 않습니다.
- **그림은 모두 직접 그린 SVG입니다.** 그라데이션, 유리 효과, 이모지 아이콘은 쓰지 않았습니다. 장면마다 정한 뜻은 [`1deungman/README.md`](1deungman/README.md)에 적었습니다.
- **휴대폰 폭 360px과 390px에서 가로로 넘치지 않는지** 부모님이 누르는 말 35개를 모두 눌러 확인했습니다. 움직임 줄이기 설정을 켠 기기에서는 애니메이션을 끕니다.

### 느리거나, 비었거나, 실패했을 때

| 상황 | 화면 안내 | 바로 보기 |
|---|---|---|
| 응답이 4초 넘게 걸림 | GenRank 응답이 늦어지고 있어요. 저장해 둔 순위로 먼저 보여 드려요. | [`/vacuum?demo=slow`](https://1deungman.vercel.app/vacuum?demo=slow) |
| 빈 결과 | GenRank가 빈 결과를 보내서 저장해 둔 순위를 보여 드려요. | [`/vacuum?demo=empty`](https://1deungman.vercel.app/vacuum?demo=empty) |
| 호출 한도 초과 | GenRank 호출 한도에 걸려 저장해 둔 순위를 보여 드려요. | [`/vacuum?demo=limited`](https://1deungman.vercel.app/vacuum?demo=limited) |
| 연결 실패, 시간 초과 | GenRank에 연결하지 못해 저장해 둔 순위를 보여 드려요. | [`/vacuum?demo=failed`](https://1deungman.vercel.app/vacuum?demo=failed) |

코드는 `1deungman/src/components/live-group.tsx`와 `1deungman/src/lib/genrank.mjs`에 있습니다.

AI가 추천한 순위이며 품질이나 판매 순위가 아닙니다. 출처: GenRank.com
