# 랭크장 — Ranking Stock

AI가 추천하는 브랜드 순위를 주식처럼 사고팔며 다음 주 순위를 예측하는 모의투자 게임입니다.
GenRank.com 개발·영상 공모전 2027 개발 트랙 출품작입니다.

- 실돈이 오가지 않습니다. 가상 포인트 100만 점으로 가입 없이 바로 시작합니다.
- 기준가는 실제 AI 추천 순위(순위와 점수)로 정해지고, 주간 순위 발표 때 재평가됩니다.
- 수요 변동은 기준가 대비 ±20% 안에서 유저 매매와 시장 참여자 활동으로 매일 움직입니다.
- 인기 카테고리 20개, 카테고리마다 상위 20개 브랜드가 상장되어 있습니다.
- 종목 상세에서 순위 추세 그래프, AI 합의도(서비스별 언급), 점수 격차, 모멘텀·변동성·저평가 신호를 볼 수 있습니다.
- 실시간 체결 피드, 급등·급락 알림, 1위 유지 종목 배당(2%), 포트폴리오 공유 카드, 수익률 리그를 제공합니다.
- 순위는 AI 추천 순위이며 품질이나 판매 순위가 아닙니다. 출처: GenRank.com

## 실행 방법

```bash
npm install
npm run dev     # 개발 서버 http://localhost:3000
npm run build   # 프로덕션 빌드
npm run start   # 프로덕션 서버
```

앱은 커밋된 캐시 데이터(`src/data/market.json`, 측정 주 기준)로 바로 동작합니다. API 키가 없어도 실행됩니다.

## 데이터 갱신

새 주간 순위가 발표되면 API 키를 환경변수로 넣어 캐시를 갱신합니다. 키는 코드나 저장소에 넣지 마세요.

```bash
GENRANK_API_KEY=grk_... npm run fetch-data   # ../data/*.json 에 원본 응답 저장
npm run build-data                            # src/data/market.json 재생성
npm run build
```

배포 환경에서는 `GENRANK_API_KEY`를 서버 환경변수로 설정하고, 검색 노출용으로 `NEXT_PUBLIC_SITE_URL`에 배포 주소를 설정하세요.

## 사용한 GenRank API

베이스 URL: `https://www.genrank.com/api/v2`, 모든 요청에 `language=ko`와 `Authorization: Bearer <key>` 헤더를 보냅니다.

| 경로 | 용도 |
|---|---|
| `GET /categories/{key}/rankings?language=ko` | 카테고리별 브랜드 순위, 점수, 전주 순위 |
| `GET /categories/{key}/history?language=ko` | 주차별 순위·점수 추세 그래프 |
| `GET /categories/{key}/matrix?language=ko` | AI 서비스별 언급 매트릭스 (AI 합의도) |

사용 카테고리 20개: `software-ai`, `software-social-networks`, `software-ecommerce`, `products-fashion`, `products-beauty`, `products-food`, `products-electronics`, `products-vehicles`, `services-financial`, `content-tv`, `content-music`, `content-gaming`, `content-film`, `places-travel`, `products-pets`, `products-health`, `orgs-companies`, `places-cafes`, `digital-assets`, `services-telecom`.

응답은 캐싱해 파일로 저장하고 앱은 캐시에서 읽습니다. 화면마다 측정 주와 GenRank.com 원본 링크를 표기합니다.

## 구조

- Next.js App Router + TypeScript, 서버 렌더링/정적 생성으로 검색 노출 대응 (카테고리·브랜드별 URL, 페이지별 메타데이터, OG 이미지, sitemap, robots)
- 유저 데이터(포트폴리오, 체결, 관심 종목)는 브라우저 로컬 저장, 시장 참여자는 시뮬레이션으로 구현해 심사자가 바로 체험할 수 있습니다. 백엔드 DB 연동으로 확장 가능한 구조입니다.
- `scripts/fetch-data.mjs`: API에서 원본 데이터 수집 (분당 한도를 지키도록 간격 조절)
- `scripts/build-data.mjs`: 원본 응답을 앱용 `src/data/market.json`으로 변환 (기준가, 지표 계산)

## AI 도구 사용

개발에 AI 코딩 도구(Muse)를 사용했습니다. 게임 설계와 데이터 해석은 사람이 확정했습니다.
