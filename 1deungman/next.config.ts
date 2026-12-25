import type { NextConfig } from "next";

// 예전 모의투자 게임 주소로 들어온 사람은 첫 화면으로 보낸다.
const old = ["/stock/:path*", "/category/:path*", "/portfolio", "/league", "/achievements", "/room", "/feed", "/guide"];
const nextConfig: NextConfig = {
  // 꾸밈 규칙을 첫 HTML에 넣어, 스타일 파일을 기다리지 않고 바로 완성된 화면이 보이게 한다.
  experimental: { inlineCss: true },
  redirects: async () => old.map((source) => ({ source, destination: "/", permanent: true })),
};
export default nextConfig;
