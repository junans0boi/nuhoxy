import type { MetadataRoute } from "next";
import { sitemapPaths } from "@/lib/share/sitemap";
import { SITE_URL } from "@/lib/site";
import { getTests } from "@/lib/tests/catalog";

export default function sitemap(): MetadataRoute.Sitemap {
  return sitemapPaths(getTests()).map((path) => ({ url: `${SITE_URL}${path === "/" ? "" : path}` }));
}
