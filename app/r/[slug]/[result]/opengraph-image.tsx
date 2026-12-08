import { notFound } from "next/navigation";
import { resultCard } from "@/lib/og/cards";
import { OG_SIZE, renderOg } from "@/lib/og/render";
import { SITE_NAME } from "@/lib/site";
import { getTest, getTests } from "@/lib/tests/catalog";

export const alt = `${SITE_NAME} 테스트 결과`;
export const size = OG_SIZE;
export const contentType = "image/png";
export const dynamicParams = false;

export function generateStaticParams() {
  return getTests().flatMap((test) => test.results.map((result) => ({ slug: test.slug, result: result.key })));
}

export default async function Image({ params }: { params: Promise<{ slug: string; result: string }> }) {
  const { slug, result: key } = await params;
  const test = getTest(slug);
  const result = test?.results.find((item) => item.key === key);
  if (!test || !result) notFound();
  return renderOg(resultCard(test, result));
}
