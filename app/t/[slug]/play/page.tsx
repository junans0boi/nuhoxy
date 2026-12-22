import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Player } from "@/components/tests/Player";
import { getTest, getTests } from "@/lib/tests/catalog";

export const dynamicParams = false;

export function generateStaticParams() {
  return getTests().map((test) => ({ slug: test.slug }));
}

export async function generateMetadata({ params }: PageProps<"/t/[slug]/play">): Promise<Metadata> {
  const test = getTest((await params).slug);
  if (!test) return {};
  return { title: test.title, robots: { index: false }, alternates: { canonical: `/t/${test.slug}` } };
}

/** 진행 화면에는 광고와 사이트 머리막대가 없다(D25). 자체 막대는 Player가 그린다. */
export default async function PlayPage({ params }: PageProps<"/t/[slug]/play">) {
  const test = getTest((await params).slug);
  if (!test) notFound();
  return (
    <Player
      key={test.slug}
      slug={test.slug}
      testTitle={test.title}
      questions={test.questions}
      keys={test.results.map((result) => result.key)}
    />
  );
}
