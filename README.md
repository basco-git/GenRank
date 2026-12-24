# GenRank 공모전 저장소

GenRank 공모전 출품작을 모아 둔 저장소입니다.

## 1등만 추천하는 더러운 세상 (개발 트랙)

부모님 가전을 대신 고르는 자녀를 위한 웹 앱입니다. 자녀는 엄마가 뭐라고 하실지 먼저 맞혀 보고, 링크를 보내면 부모님이 "손목이 아파" 같은 말을 누르고, 자녀는 그 말에 맞는 제품과 AI가 말한 이유, 가격 비교, 엄마 동네의 매장을 받습니다. 그다음 부모님의 "좋다, 이걸로"와 형제자매의 비용 분담 동의까지 한 화면에서 모읍니다.

- 배포 주소: https://1deungman.vercel.app
- 소스와 설명: [`1deungman/`](1deungman/) 폴더, [`1deungman/README.md`](1deungman/README.md)

누가 언제: 부모님이 "청소기 하나 사 줘"라고 전화하신 직후, 대신 골라 드려야 하는 자녀가 엽니다.

### 데이터에서 알게 된 것

부모님 가전 8종의 상황 35개 중 **20개에서는 AI 답변에 종합 1등 이름이 한 번도 나오지 않았습니다.** "부모님 쓰시기 좋은 효도폰 추천해 줘"에 AI가 한 답 26개에서 종합 1등 갤럭시 S26 울트라는 0번, 갤럭시 A37은 11번 나왔습니다. (측정 주 2026-12-20)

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

### 화면을 이렇게 만든 이유

![휴대폰 화면 네 장: 엄마를 얼마나 아는지 맞히기, 엄마가 말 고르기, 엄마가 보는 결과, 자녀가 보는 결과](1deungman/docs/screens.png)

왼쪽부터 자녀가 엄마 답을 맞혀 보는 화면, 엄마가 말을 고르는 화면, 엄마가 보는 결과, 자녀가 보는 결과입니다. (휴대폰 폭 390px, 로컬 실행 화면)

- **부모님 화면은 누를 것만 둡니다.** 답 버튼은 글자 25px, 높이 72px 이상이고 메뉴가 없습니다. 말을 누르면 캐릭터가 "손목 아프셨군요. 가벼운 걸로 볼게요."처럼 대답합니다.
- **부모님께 값을 보여 드리지 않습니다.** 결과에는 제품 이름, 고르신 말마다 AI가 한 말, AI 답변 몇 개에 나왔는지만 나옵니다.
- **색은 노랑, 검정, 빨강 셋이 중심입니다.** 노랑은 캐릭터가 서는 무대, 빨강은 가장 중요한 버튼과 밀려난 1등에 씁니다. 그라데이션, 유리 효과, 이모지 아이콘은 쓰지 않았습니다.
- **제목은 굵은 Black Han Sans, 본문은 기기의 한글 글꼴**입니다. 가전 캐릭터 10종은 직접 그린 SVG이고 제품군마다 몸통이, 처지마다 표정이 다릅니다.
- **휴대폰 폭 360px과 390px에서 가로로 넘치지 않는지** 부모님이 누르는 말 35개를 모두 눌러 확인했습니다. 움직임 줄이기 설정을 켠 기기에서는 애니메이션을 끕니다.

### 느리거나, 비었거나, 실패했을 때

| 상황 | 화면 안내 |
|---|---|
| 응답이 4초 넘게 걸림 | GenRank 응답이 늦어지고 있어요. 저장해 둔 순위로 먼저 보여 드려요. |
| 빈 결과 | GenRank가 빈 결과를 보내서 저장해 둔 순위를 보여 드려요. |
| 호출 한도 초과 | GenRank 호출 한도에 걸려 저장해 둔 순위를 보여 드려요. |
| 연결 실패, 시간 초과 | GenRank에 연결하지 못해 저장해 둔 순위를 보여 드려요. |

코드는 `1deungman/src/components/live-group.tsx`와 `1deungman/src/lib/genrank.mjs`에 있습니다.

AI가 추천한 순위이며 품질이나 판매 순위가 아닙니다. 출처: GenRank.com
