import { notFound } from "next/navigation";
import { getItem, getItems } from "@/lib/content/registry";
import { itemCard } from "@/lib/og/cards";
import { OG_SIZE, renderOg } from "@/lib/og/render";
import { SITE_NAME } from "@/lib/site";

export const alt = `${SITE_NAME} 테스트`;
export const size = OG_SIZE;
export const contentType = "image/png";
export const dynamicParams = false;

export function generateStaticParams() {
  return getItems().map((item) => ({ slug: item.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const item = getItem((await params).slug);
  if (!item) notFound();
  return renderOg(itemCard(item));
}
