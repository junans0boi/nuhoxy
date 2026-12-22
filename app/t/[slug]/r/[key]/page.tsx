import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { kindOf } from "@/kinds/registry";
import { getItem, getItems } from "@/lib/content/registry";
import { pageMetadata, resultImage } from "@/lib/share/metadata";

export const dynamicParams = false;

export function generateStaticParams() {
  return getItems().flatMap((item) => item.results.map((result) => ({ slug: item.slug, key: result.key })));
}

async function find(params: PageProps<"/t/[slug]/r/[key]">["params"]) {
  const { slug, key } = await params;
  const item = getItem(slug);
  const result = item?.results.find((entry) => entry.key === key);
  return item && result ? { item, result } : null;
}

export async function generateMetadata({ params }: PageProps<"/t/[slug]/r/[key]">): Promise<Metadata> {
  const found = await find(params);
  if (!found) return {};
  const { item, result } = found;
  return {
    ...pageMetadata({ title: `${result.title}, ${item.title}`, description: result.say, image: resultImage(item, result) }),
    robots: { index: false },
  };
}

/** 화면 전체를 형식(kinds/<kind>/Result)이 그린다. */
export default async function ResultPage({ params }: PageProps<"/t/[slug]/r/[key]">) {
  const found = await find(params);
  const kind = found && kindOf(found.item);
  if (!kind) notFound();
  return <kind.Result item={found.item} result={found.result} />;
}
