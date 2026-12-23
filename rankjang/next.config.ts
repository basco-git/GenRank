import type { NextConfig } from "next";

// 예전 모의투자 게임 주소로 들어온 사람은 첫 화면으로 보낸다.
const old = ["/stock/:path*", "/category/:path*", "/portfolio", "/league", "/achievements", "/room", "/feed", "/guide"];
const nextConfig: NextConfig = {
  redirects: async () => old.map((source) => ({ source, destination: "/", permanent: true })),
};
export default nextConfig;
