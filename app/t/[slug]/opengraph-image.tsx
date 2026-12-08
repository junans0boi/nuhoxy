import { notFound } from "next/navigation";
import { testCard } from "@/lib/og/cards";
import { OG_SIZE, renderOg } from "@/lib/og/render";
import { SITE_NAME } from "@/lib/site";
import { getTest, getTests } from "@/lib/tests/catalog";

export const alt = `${SITE_NAME} 테스트`;
export const size = OG_SIZE;
export const contentType = "image/png";
export const dynamicParams = false;

export function generateStaticParams() {
  return getTests().map((test) => ({ slug: test.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const test = getTest((await params).slug);
  if (!test) notFound();
  return renderOg(testCard(test));
}
