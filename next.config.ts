import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        // D14: 트리 화면 주소는 어떤 요청의 Referer에도 실리지 않는다.
        source: "/tree/:path*",
        headers: [{ key: "Referrer-Policy", value: "no-referrer" }],
      },
      {
        // 개인 트리 주소는 색인하지 않는다. 안내 화면(/tree)은 색인한다.
        source: "/tree/:id/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
};

export default nextConfig;
