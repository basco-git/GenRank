# GenRank 공모전 저장소

GenRank 공모전 출품작을 모아 둔 저장소입니다.

## 랭크장 — Ranking Stock

AI가 추천하는 브랜드 순위를 주식처럼 사고파는 모의투자 게임입니다. 인기 카테고리 20개, 브랜드 400종목을 가상 포인트로 거래하고, 주간 순위 발표 때 기준가가 재평가됩니다. 메인은 구글 로그인 유저와 봇이 같은 시장에서 겨루는 챌린저 리그이고, 게스트로 바로 해 보는 연습 리그가 보조로 있습니다.

- 첫 화면에 측정 주 데이터에서 계산한 발견 사실 4개(근거 수치·GenRank 원본 링크·연습 시장 바로 거래 버튼 포함)를 SSR로 보여줍니다.
- 배포 주소: https://rankjang.vercel.app
- 소스 코드: [`rankjang/`](rankjang/) 폴더
- 자세한 설명과 실행 방법: [`rankjang/README.md`](rankjang/README.md)

실행하려면 `rankjang` 폴더로 이동해 `npm install` 후 `npm run dev`를 실행하세요.

주간 순위 데이터 자동 갱신 워크플로 원본은 `rankjang/docs/weekly-data-update.workflow.yml`에 있습니다. GitHub 토큰 workflow 권한 재인증 후 `.github/workflows/weekly-data-update.yml`로 옮기면 매주 월·화요일에 새 측정 주 완료를 확인해 자동으로 갱신합니다. 필요한 GitHub Secret(`GENRANK_API_KEY` 필수, `VERCEL_*` 선택)은 [`rankjang/README.md`](rankjang/README.md)의 "자동 갱신" 절을 참고하세요.

순위는 AI 추천 순위이며, 품질이나 판매 순위가 아닙니다. 출처: GenRank.com

## SNS 그랑프리: AI 추천 순위 레이스

AI가 추천하는 SNS 순위 데이터를 F1 레이싱 애니메이션으로 표현한 영상입니다.

- 소스와 파일: [`sns-grand-prix/`](sns-grand-prix/) 폴더
- 자세한 설명: [`sns-grand-prix/README.md`](sns-grand-prix/README.md)
