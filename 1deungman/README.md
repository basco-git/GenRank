# 1등만 추천하는 더러운 세상

엄마는 괜찮다고 합니다. 그 말에 자막을 달아, 엄마 속말에 맞는 가전을 찾아 주는 웹 앱입니다.

![휴대폰 화면 네 장: 자막을 켠 첫 화면, 엄마가 속말을 고르는 화면, 자막이 도착한 화면, 자녀가 보는 결과](docs/screens.png)

- **누가 언제:** 부모님이 "청소기 하나 사 줘"라고 전화하신 직후, 대신 골라 드려야 하는 자녀가 엽니다.
- **써 보기:** https://1deungman.vercel.app (로그인 없음. 첫 화면의 "엄마 자막 켜기"를 누르면 바로 됩니다)
- **시연 영상:** https://www.youtube.com/watch?v=PRnDnotljB4
- GenRank.com 개발 트랙 출품작이며 화면의 모든 순위는 GenRank API 데이터에서 계산합니다. (출처: GenRank.com)

## 알게 된 것

**AI는 손목을 묻지 않습니다.** 9주(2026-10-25~12-20) 동안 청소기를 추천한 AI 답 462개가 "알려 주시면 더 좁혀 드릴게요"라며 되물은 것을 셌습니다. 예산은 219개, 반려동물은 122개, **손목은 1개**가 물었습니다. 손목이라는 말은 166개 답에 나오지만 쓰는 사람의 손목이 어떤지는 거의 묻지 않습니다. 그래서 이 앱은 부모님께 직접 여쭤봅니다. 묻는 문장과 그 아래 목록만 세며(`src/lib/asks.mjs`), 청소기 질문 7개에 한정한 값입니다. 안마기처럼 몸 상태를 묻는 가전도 있습니다.

부모님 가전 8종의 속말 35개 중 **28개에서 AI 종합 1등이 바뀌었고,** **20개에서는 AI 답변에 종합 1등 이름이 한 번도 나오지 않았습니다.** "부모님 쓰시기 좋은 효도폰 추천해 줘"에 AI가 한 답 26개에서 종합 1등 갤럭시 S26 울트라는 0번, 갤럭시 A37은 11번 나왔습니다. (측정 주 2026-12-20)
예를 들어 "드립 커피머신 괜찮은 거 추천해 줘"의 1등은 커피머신 종합 22등 제품입니다.

## 무엇을 어디서 보나

| 볼 것 | 화면 | 코드 |
|---|---|---|
| 겉말에 자막을 켜면 1등이 바뀜 | [첫 화면](https://1deungman.vercel.app/) | [`subtitle-scene.tsx`](src/components/subtitle-scene.tsx) |
| AI가 되물은 것을 9주치 세기 | [첫 화면 아래](https://1deungman.vercel.app/) | [`asks.mjs`](src/lib/asks.mjs), [`count-asks.mjs`](scripts/count-asks.mjs) |
| 고른 말에 따라 달라지는 추천 | [부모님 화면](https://1deungman.vercel.app/ask/vacuum?who=m) | [`engine.mjs`](src/lib/engine.mjs) |
| 결과에서 가격, 매장, 결제 전 확인 | [결과 예시](https://1deungman.vercel.app/answer/vacuum?who=m&w=0200000) | [`answer.tsx`](src/components/answer.tsx) |
| 2주 뒤 다시 열 때 | [제2화 예시](https://1deungman.vercel.app/again/example) | [`sequel.mjs`](src/lib/sequel.mjs) |
| 느리거나 비었거나 실패했을 때 | [늦음](https://1deungman.vercel.app/vacuum?demo=slow), [빈 결과](https://1deungman.vercel.app/vacuum?demo=empty), [한도](https://1deungman.vercel.app/vacuum?demo=limited), [실패](https://1deungman.vercel.app/vacuum?demo=failed) | [`live-group.tsx`](src/components/live-group.tsx) |
| GenRank API를 부르고 하루 저장, 새 주에 갱신 | [응답 보기](https://1deungman.vercel.app/api/genrank/vacuum) | [`genrank.mjs`](src/lib/genrank.mjs) |

## 쓰는 방법: 부모님 링크 하나, 형제 링크 하나

1. **자녀**가 누구께 어떤 가전을 드릴지 고르고 링크를 한 번 보냅니다.
2. **부모님**은 큰 글씨 화면에서 "손목이 아파" 같은 말을 누르고, 같은 화면에서 나온 제품에 "좋다, 이걸로"를 누릅니다.
3. 자녀 화면에 자막이 도착합니다. 켜면 엄마 속말, 맞는 제품, AI가 실제로 한 말, 가격 비교 링크와 가까운 매장이 나옵니다.
4. "사러 갈 날 잡기"에서 날짜를 누르면 끝입니다. **형제**에게 보내면 "같이 갈게요"를 눌러 자기 캘린더에 담고, 비용도 한 번 눌러 동의합니다.
5. 2주 뒤 저녁이 "써 보니까 어떠세요?" 안부 묻는 날로 저절로 잡힙니다. 부모님이 처음 받은 링크가 소감을 누르는 화면으로 바뀌고, 새 가전 사진을 찍어 친구에게 자랑할 수도 있습니다.

링크는 나갔다 와도 처음으로 돌아가지 않습니다. 단계마다 하는 일은 [`docs/flow.md`](docs/flow.md)에 자세히 적었습니다.

## 다시 여는 때

- **사러 가기 전날과 그날:** 캘린더 알림에 화면 링크가 함께 뜹니다.
- **산 뒤 2주:** "구매하셨나요? 엄마께 여쭤보기" 알림이 뜨고, 부모님 소감이 자녀 화면에 "제2화 자막"으로 도착합니다.
- **다음 가전을 고를 때:** 속말 수첩에 지난번 고르신 말이 남아 있습니다.
- **새 측정 주:** 고르신 말의 1등이 바뀌면 첫 화면 맨 위에 뜹니다.
- **형제 대결:** "너는 엄마를 얼마나 알아?"를 보내면 형제의 점수가 자녀 화면에 도착합니다.

## 화면을 이렇게 만든 이유

![이어지는 화면 네 장: 엄마가 같은 화면에서 제품을 고름, 자녀가 사러 갈 날을 잡음, 형제가 같이 간다고 누름, 부모님의 제2화](docs/screens-2.png)

![나중에 더한 화면 네 장: 아빠 편, 부모님 편, 형제 대결 문제, 대결 결과](docs/screens-3.png)

(휴대폰 폭 390px, 로컬 실행 화면)

- **주말 가족드라마의 틀을 빌렸습니다.** 부모는 괜찮다고 하고 자식은 뒤늦게 압니다. 겉말은 흰 자막, 속말은 노란 자막입니다. 부모님께서 직접 고르신 말만 자막으로 달고, 앱이 속마음을 짐작하지 않습니다.
- **세 편의 박자가 같습니다.** 속말은 글자 수와 상관없이 0.8초 안에 다 쓰고, 인물 그림은 webp로 바꿔 두어 당길 때 다시 그리지 않습니다(`scripts/scene-webp.mjs`).
- **두, 두, 둥.** 얼굴을 세 번 당기는 동안 앞의 두 번은 웃고, 세 번째에만 표정이 바뀝니다. 언제든 건너뛸 수 있고 첫 화면에서는 소리도 끌 수 있습니다. 북소리는 음원 파일 없이 브라우저에서 만듭니다.
- **그림마다 까닭이 있습니다.** 가족사진은 엄마가 괜찮다고 하는 이유, 7시 55분 시계는 주말 드라마가 시작하기 직전, 파스는 말하지 않은 아픔입니다. 아빠 편에는 깨알 같은 휴대폰 화면, 부모님 편에는 이불 속에서 반만 보이는 거실 TV가 나옵니다. 원본은 `scripts/draw-scene.py`입니다.
- **누구께 여쭤보는지에 따라 그림이 다릅니다.** 엄마, 아빠, 두 분이 나란히 앉은 그림이 따로 있습니다. "이 방 저 방 옮겨 가며 볼래"처럼 바람을 말하면 아픈 표정 대신 수줍게 웃습니다.
- **부모님 화면은 누를 것만 둡니다.** 첫 화면의 답 버튼은 글자 25px, 높이 72px 이상이고 메뉴가 없습니다. 말을 누르면 캐릭터가 "손목 아프셨군요. 가벼운 걸로 볼게요."처럼 대답합니다.
- **부모님께 값을 보여 드리지 않습니다.** 결과에는 제품 이름, 고르신 말마다 AI가 한 말, AI 답변 몇 개에 나왔는지만 나옵니다.
- **색은 노랑, 검정, 빨강 셋이 중심입니다.** 검은 화면의 노랑은 속말 자막과 자막 켜기에, 밝은 화면의 노랑은 캐릭터가 서는 무대에 씁니다. 빨강은 아픔, 가장 중요한 버튼, 밀려난 1등에 씁니다. 그라데이션, 유리 효과, 이모지 아이콘은 쓰지 않았습니다.
- **제목은 굵은 Black Han Sans, 본문은 기기의 한글 글꼴**입니다. 가전 캐릭터 10종은 직접 그린 SVG이고 제품군마다 몸통이, 처지마다 표정이 다릅니다.
- 움직임 줄이기 설정을 켠 기기에서는 애니메이션을 끕니다.

휴대폰 폭별 실측(크롬 휴대폰 크기 흉내, 2026-12-25. `/`, `/ask`, `/answer`, `/vacuum`, `/again/example`의 다섯 쪽):

| 화면 | 가로 넘침 | 첫 화면 "자막 켜기" 단추의 아래 끝 |
|---|---|---|
| 320×568 | 0px | 632px. 조금 내려야 다 보임 |
| 360×640 | 0px | 637px. 내리지 않고 누름 |
| 375×667 | 0px | 651px |
| 390×844 | 0px | 740px |
| 412×915 | 0px | 764px |
| 430×932 | 0px | 782px |

단추와 메뉴는 높이 44px 이상이고, 부모님이 누르는 답 단추는 72px 이상입니다.

## 꾸밈 규칙

규칙은 [`src/app/globals.css`](src/app/globals.css) 한 곳에 있고 `next.config.ts`의 `inlineCss`로 첫 HTML에 함께 들어갑니다.

```css
:root{--ink:#111;--tape:#ffd81f;--wall:#e9eaec;--card:#fff;--dim:#5b5f66;--line:#c9ccd1;--red:#c81e1e;--green:#0b6b3a;--body:Pretendard,"Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif}
.big{display:flex;align-items:center;justify-content:center;width:100%;min-height:64px;padding:12px 18px;background:var(--red);color:#fff;border:0;border-radius:4px;font:400 26px/1.2 var(--display),var(--body);text-decoration:none;text-align:center}
.ask-says button{background:var(--card);border:3px solid var(--ink);border-radius:8px;min-height:72px;padding:12px 18px;font-size:25px;font-weight:700;line-height:1.3;text-align:left}
.textlink{background:var(--card);color:var(--ink);border:2px solid var(--ink);border-radius:4px;padding:10px 20px;min-height:48px;font-weight:700;font-size:16px;text-decoration:none;display:inline-flex;align-items:center;justify-content:center}
.view-tabs{position:sticky;top:0;z-index:5;display:flex;margin:0 calc(50% - 50vw);padding:0 max(0px,calc(50vw - 360px));background:var(--card);border-bottom:3px solid var(--ink)}
```

- **정보 순서:** 한 화면에 가장 큰 단추(빨강 또는 노랑)는 지금 할 일 하나입니다. 다시 고르기, 바꾸기는 작은 테두리 단추입니다.
- **긴 화면은 탭으로 나눕니다.** 자녀가 보는 결과는 "추천 제품, 가격·매장, 형제 대결" 탭이고, "사러 갈 날 잡기"는 화면 아래에 늘 붙어 있습니다. 휴대폰 폭 390px에서 약 3,150px이던 길이가 1,894px로 줄었습니다.
- **누르는 곳은 모두 테두리나 바탕이 있는 단추**이고, 밑줄은 출처로 가는 링크에만 씁니다.
- **글꼴:** 제목은 Black Han Sans, 본문은 기기의 한글 글꼴. 부모님 화면 본문은 19px 이상, 답 단추는 25px입니다.
- **글자 대비(WCAG 계산식):** 본문 회색 글씨 5.3:1, 빨강 단추 5.7:1, 노랑 단추 13.6:1, 검은 화면의 노란 자막 14.2:1. 모두 4.5:1 이상입니다.

## 느리거나, 비었거나, 실패했을 때

![오류 안내 네 가지](docs/errors.png)

| 상황 | 화면 안내 | 바로 보기 |
|---|---|---|
| 응답이 4초 넘게 걸림 | GenRank 응답이 늦어지고 있어요. 저장해 둔 순위로 먼저 보여 드려요. | [`/vacuum?demo=slow`](https://1deungman.vercel.app/vacuum?demo=slow) |
| 빈 결과 | GenRank가 빈 결과를 보내서 저장해 둔 순위를 보여 드려요. | [`/vacuum?demo=empty`](https://1deungman.vercel.app/vacuum?demo=empty) |
| 호출 한도 초과 | GenRank 호출 한도에 걸려 저장해 둔 순위를 보여 드려요. | [`/vacuum?demo=limited`](https://1deungman.vercel.app/vacuum?demo=limited) |
| 연결 실패, 시간 초과 | GenRank에 연결하지 못해 저장해 둔 순위를 보여 드려요. | [`/vacuum?demo=failed`](https://1deungman.vercel.app/vacuum?demo=failed) |

코드는 `src/components/live-group.tsx`와 `src/lib/genrank.mjs`에 있습니다.

## 주소마다 다른 제목과 공유 그림

| 주소 | 제목 | 공유 그림 | 코드 |
|---|---|---|---|
| `/` | 서비스 이름, 부모님 가전 대신 고르기 | 제목과 "엄마의 마음을 알려드립니다" | `src/app/layout.tsx` |
| `/{제품군}` | 제품군과 고른 조건 | 그 조건의 1등 | `src/app/[group]/page.tsx` |
| `/{제품군}/{제품}` | 제품 이름 | 제품과 가장 앞선 상황 | `src/app/[group]/[id]/page.tsx` |
| `/{제품군}/q/{질문}` | 질문 | 그 질문의 1등 | `src/app/[group]/q/[key]/page.tsx` |
| `/ask/{제품군}` | 엄마, 청소기 고르기 전에 하나만요 | 부모님께 드리는 질문 | `src/app/ask/[group]/page.tsx` |
| `/answer/{제품군}` | 엄마 1등 제품 이름 | 고른 말의 1등 | `src/app/answer/[group]/page.tsx` |
| `/vs/{번호}` | 너는 엄마를 얼마나 알아? | 여쭤본 분의 그림 | `src/app/vs/[id]/page.tsx` |
| `/again/{번호}` | 써 보니까 어떠세요? | 여쭤본 분의 그림 | `src/app/again/[id]/page.tsx` |
| `/show/{번호}` | 우리 집 새 가전 | 올리신 사진 | `src/app/show/[id]/page.tsx` |
| `/how` | 계산 방법 | 세는 방법 한 줄 | `src/app/how/page.tsx` |

그림은 `src/app/og/route.tsx`가 주소마다 그립니다. 첫 화면 그림만 `scripts/share-card.html`을 찍은 `public/scene/share.png`입니다.

## 맡아 두는 것

고른 말의 번호, 제품, 날짜, 소감, 점수, 비용 약속, 부모님이 올린 사진만 마지막으로 쓴 날부터 180일 동안 맡아 둡니다. 이름, 연락처, 계좌는 받지 않고, 부모님 화면에는 값과 비용 분담을 보내지 않습니다. 부모님이 누르는 말은 모두 GenRank의 상황 질문 하나와 이어집니다([`family.mjs`](src/lib/family.mjs)).

## 계산식

- 상황 점수 = Σ(AI별 비중 × 최근 4주 언급률 × 1 ÷ log₂(1 + 답변 속 평균 순서))
- 내 점수 = 고른 상황 점수(최고 제품을 1로 맞춤)를 중요도로 가중 평균해 100점으로 환산
- 말을 같은 무게로 여러 개 고르면 모두 맞는 제품을 먼저 놓음(말마다 최고 점수의 10% 이상, 이번 주 답변 2번 이상). 질문에 값이 들어 있으면("가성비 좋은 핸디 청소기") "비싼 건 싫어"에도 답한 것으로 봄
- 종합 순위 = GenRank 카테고리 순위에서 브랜드 이름과 다른 품목을 빼고 다시 센 순위

이름만 다른 같은 제품은 합쳤고, 4주 동안 3번 미만으로 나온 제품은 뺐습니다. 규칙은 `scripts/product-rules.mjs`에 있습니다.
AI가 자주 추천했다는 뜻이며 품질이나 판매 순위가 아닙니다. 캐릭터 대사는 직접 쓴 농담이고, AI 이름이 붙은 문장만 실제 답변입니다.

## 구조

| 위치 | 하는 일 |
|---|---|
| `scripts/fetch-situations.mjs` | 순위와 질문별 AI 답변 수집 |
| `scripts/fetch-history.mjs`, `scripts/count-asks.mjs` | 지난 주 답변 수집, 되물은 것을 주마다 세어 `src/data/asks.json`에 적기(원문은 싣지 않음) |
| `scripts/beat.mjs` | 첫 화면 세 편의 길이가 같은지 느린 휴대폰 조건에서 재기(`npm run beat`) |
| `scripts/flow.mjs` | 자녀, 엄마, 동생 휴대폰 세 대를 흉내 내 처음부터 결정까지 눌러 보고, 버튼 여백과 가로 넘침 재기(`npm run flow`) |
| `scripts/product-rules.mjs` | 제품군, 상황, 같은 제품 묶기, 제외 규칙 |
| `scripts/evidence.mjs` | 답변 원문에서 그 제품만 말한 문장 고르기 |
| `src/lib/genrank.mjs` | 앱 서버에서 GenRank API 호출 |
| `src/lib/build-group.mjs` | API 응답을 화면용 순위로 정리 |
| `src/lib/deal.mjs` | 가족 결정: 부모님 답, 비용 나누기, 동의 |
| `src/lib/stores.mjs` | 카카오 로컬 API로 가까운 가전 매장 찾기 |
| `scripts/build-products.mjs` | 화면용 `src/data/products.json` 만들기 |
| `src/components/subtitle-scene.tsx` | 첫 화면의 엄마 자막 장면 |
| `src/components/arrival.tsx` | 자막이 도착한 화면 |
| `src/lib/sequel.mjs`, `src/components/sequel.tsx` | 사러 가는 날, 2주 뒤 안부 묻는 날, 캘린더 |
| `src/lib/duels.mjs`, `src/components/duel-view.tsx` | 형제 대결 |
| `src/components/trip-box.tsx` | 사러 갈 날 잡기, 형제의 "같이 갈게요" |
| `src/lib/shows.mjs`, `src/components/show-photo.tsx` | 새 가전 사진 자랑 |
| `src/lib/share.ts` | 휴대폰 공유 창, 카카오톡, 링크 복사 순서로 보내기 |
| `src/components/notebook.tsx` | 속말 수첩 |
| `src/lib/score.mjs`, `src/components/boast.tsx` | 맞히기 점수, 자랑 카드 |
| `src/lib/faces.ts` | 인물과 표정 고르기 |
| `scripts/combos.test.mjs` | 부모님이 말을 하나, 둘 고르는 모든 경우를 매주 데이터로 검사 |
| `src/components/still-cut.tsx` | 스틸컷 그림 만들기 |
| `src/components/credits.tsx` | 엔딩 크레딧 |
| `src/lib/replies.mjs` | 부모님이 말을 누를 때 캐릭터의 대답 |
| `src/lib/engine.mjs` | 순위 다시 매기기, 뒤집히는 조건 찾기 |
| `src/lib/lines.ts` | 상황별 푸념과 캐릭터 대사 |

제품군을 늘리려면 `fetch-situations.mjs`의 GROUPS, `product-rules.mjs`, `lines.ts`, `character.tsx`에 추가합니다.

## 실행 방법

```bash
cd 1deungman
npm install
npm run dev     # http://localhost:3000
npm test        # 시험 151개
```

GenRank API를 부르려면 `1deungman/.env.local`에 `GENRANK_API_KEY=발급받은 키`를 넣습니다. 키가 없으면 저장된 데이터로 동작합니다. 키는 서버에서만 쓰며 저장소와 브라우저에 나가지 않습니다.

저장된 데이터를 직접 새로 받으려면 `GENRANK_API_KEY`를 환경 변수로 넣고 `npm run fetch-data`, `npm run build-data`를 실행합니다.

## 쓴 GenRank.com API 경로

기본 주소는 `https://www.genrank.com/api/v2`이고, `Authorization: Bearer <키>`로 부릅니다.

| 경로 | 쓰는 곳 | 코드 |
|---|---|---|
| `GET /categories/{key}/rankings?language=ko&limit=100` | 제품군 종합 순위 | `src/lib/genrank.mjs`, `scripts/fetch-situations.mjs` |
| `GET /questions/results?language=ko&slugs=...` | 상황 질문별 AI 답변과 4주 집계 | 위와 같음 |
| `GET /categories/{key}/questions?language=ko` | 제품군의 질문 목록 | `scripts/fetch-situations.mjs` |
| `GET /runs?language=ko&weeks=4` | 새 측정 주 확인 | `scripts/check-new-week.mjs` |
| `GET /questions/{slug}/results?language=ko&week=...` | 지난 주 답변(되묻기를 9주로 셈) | `scripts/fetch-history.mjs` |

앱 서버의 `/api/genrank/{제품군}`이 GenRank API를 부르고, 계산한 결과를 하루 동안 저장해 씁니다. 화면은 저장된 순위로 먼저 뜨고, 응답이 오면 그 순위로 바뀝니다. 응답이 늦거나, 비었거나, 실패하면 화면에 알리고 저장된 순위를 보여 줍니다. 새 측정 주가 나오면 GitHub Actions가 저장된 데이터도 갱신합니다.

## 쓴 AI 도구

기획, 코드, 문구에 Claude Code(Claude Opus 5.6)를 썼습니다. 앱이 실행되는 동안에는 생성형 AI를 부르지 않습니다.
