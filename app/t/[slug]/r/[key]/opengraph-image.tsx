import { notFound } from "next/navigation";
import { getItem, getItems } from "@/lib/content/registry";
import { resultCard } from "@/lib/og/cards";
import { OG_SIZE, renderOg } from "@/lib/og/render";
import { SITE_NAME } from "@/lib/site";

export const alt = `${SITE_NAME} 테스트 결과`;
export const size = OG_SIZE;
export const contentType = "image/png";
export const dynamicParams = false;

export function generateStaticParams() {
  return getItems().flatMap((item) => item.results.map((result) => ({ slug: item.slug, key: result.key })));
}

export default async function Image({ params }: { params: Promise<{ slug: string; key: string }> }) {
  const { slug, key } = await params;
  const item = getItem(slug);
  const result = item?.results.find((entry) => entry.key === key);
  if (!item || !result) notFound();
  return renderOg(resultCard(item, result));
}
