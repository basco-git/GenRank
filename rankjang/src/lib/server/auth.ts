import NextAuth from "next-auth";
import Google from "next-auth/providers/google";

// 구글 로그인은 환경변수가 있을 때만 켜진다. 없으면 게스트 모드(로컬 저장)로 동작한다.
// 필요한 변수: AUTH_GOOGLE_ID, AUTH_GOOGLE_SECRET, AUTH_SECRET (README 참고)
export const googleLoginEnabled = Boolean(
  process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET && process.env.AUTH_SECRET,
);

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  providers: googleLoginEnabled
    ? [Google({ clientId: process.env.AUTH_GOOGLE_ID, clientSecret: process.env.AUTH_GOOGLE_SECRET })]
    : [],
  session: { strategy: "jwt" },
  callbacks: {
    jwt({ token, account, profile }) {
      if (account?.provider === "google" && profile?.sub) token.sub = profile.sub;
      return token;
    },
    session({ session, token }) {
      if (session.user && token.sub) session.user.id = token.sub;
      return session;
    },
  },
});
