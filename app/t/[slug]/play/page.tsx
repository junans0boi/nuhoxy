import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { kindOf } from "@/kinds/registry";
import { getItem, getItems } from "@/lib/content/registry";
import { itemImage, pageMetadata } from "@/lib/share/metadata";

export const dynamicParams = false;

export function generateStaticParams() {
  return getItems().map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({ params }: PageProps<"/t/[slug]/play">): Promise<Metadata> {
  const item = getItem((await params).slug);
  if (!item) return {};
  return {
    // 색인하지 않는 화면이라 대표 주소도 적지 않는다. 맞히기는 대표 주소가 있으면 공유할 때 문제 코드가 빠진다.
    ...pageMetadata({ title: item.title, description: item.shareText, image: itemImage(item) }),
    robots: { index: false },
  };
}

/** 화면 전체를 형식(kinds/<kind>/Play)이 그린다. */
export default async function PlayPage({ params }: PageProps<"/t/[slug]/play">) {
  const item = getItem((await params).slug);
  const kind = item && kindOf(item);
  if (!kind) notFound();
  return <kind.Play key={item.slug} item={item} />;
}
