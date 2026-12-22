import type { MetadataRoute } from "next";
import { getItems } from "@/lib/content/registry";
import { sitemapPaths } from "@/lib/share/sitemap";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return sitemapPaths(getItems()).map((path) => ({ url: `${SITE_URL}${path === "/" ? "" : path}` }));
}
