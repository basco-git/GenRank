// 지금 배포된 커밋. 제출 전 확인(npm run submit-check)에서 제출할 주소와 견준다.
export const dynamic = "force-dynamic";
export const GET = () => Response.json({ commit: process.env.VERCEL_GIT_COMMIT_SHA ?? null }, { headers: { "Cache-Control": "no-store" } });
