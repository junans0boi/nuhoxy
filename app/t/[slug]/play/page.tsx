import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { kindOf } from "@/kinds/registry";
import { getItem, getItems } from "@/lib/content/registry";
import { pageMetadata } from "@/lib/share/metadata";

export const dynamicParams = false;

export function generateStaticParams() {
  return getItems().map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({ params }: PageProps<"/t/[slug]/play">): Promise<Metadata> {
  const item = getItem((await params).slug);
  if (!item) return {};
  return {
    ...pageMetadata({ title: item.title, description: item.shareText }),
    robots: { index: false },
    // pick은 주소의 쿼리가 문제다. 대표 주소가 있으면 브라우저의 공유 버튼이 쿼리를 뺀 주소를 보낸다.
    ...(item.kind !== "pick" && { alternates: { canonical: `/t/${item.slug}` } }),
  };
}

/** 화면 전체를 형식(kinds/<kind>/Play)이 그린다. */
export default async function PlayPage({ params }: PageProps<"/t/[slug]/play">) {
  const item = getItem((await params).slug);
  const kind = item && kindOf(item);
  if (!kind) notFound();
  return <kind.Play key={item.slug} item={item} />;
}
