import { handlers, googleLoginEnabled } from "@/lib/server/auth";
import { NextResponse } from "next/server";

// 환경변수가 없으면 로그인 대신 게스트 모드 안내를 돌려준다(배포본이 깨지지 않게).
const guest = () => NextResponse.json({ mode: "guest", message: "구글 로그인이 아직 설정되지 않았어요. 게스트 기록으로 플레이 중이에요." }, { status: 200 });

export const GET = googleLoginEnabled ? handlers.GET : guest;
export const POST = googleLoginEnabled ? handlers.POST : guest;
