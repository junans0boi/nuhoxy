import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/**
 * 개인 트리 주소(/tree/…)는 여기서 막지 않는다. 막으면 검색 로봇이 noindex를 읽지 못하고,
 * 카카오톡 같은 미리보기 로봇이 편지 링크의 미리보기를 만들지 못한다.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
