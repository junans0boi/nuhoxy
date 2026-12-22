import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/**
 * 문항과 결과 화면은 여기서 막지 않고 페이지의 noindex로 뺀다. 막으면 검색 로봇이 noindex를 읽지 못하고,
 * 메신저의 미리보기 로봇이 결과 링크의 미리보기를 만들지 못한다.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
