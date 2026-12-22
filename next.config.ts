import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 운영 서버는 빌드 폴더의 복사본(.next-live)으로 돈다. 빌드가 도는 중이거나 실패해도 지금 화면이 깨지지 않는다.
  distDir: process.env.NEXT_DIST_DIR || ".next",
};

export default nextConfig;
