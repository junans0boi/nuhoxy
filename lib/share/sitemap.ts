import type { Item } from "../content/types.ts";

/** sitemap에 올리는 주소. 문항과 결과 화면은 색인하지 않으므로 넣지 않는다. */
export const sitemapPaths = (items: readonly Pick<Item, "slug">[]): string[] => [
  "/",
  "/about",
  "/privacy",
  "/terms",
  "/contact",
  ...items.map((item) => `/t/${item.slug}`),
];
