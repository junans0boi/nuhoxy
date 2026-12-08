import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdSlot } from "@/components/AdSlot";
import { Disclaimer } from "@/components/tests/Disclaimer";
import { ResultView, ResultViewWithFriend } from "@/components/tests/ResultView";
import { pageMetadata } from "@/lib/share/metadata";
import { getTest, getTests } from "@/lib/tests/catalog";

export const dynamicParams = false;

export function generateStaticParams() {
  return getTests().flatMap((test) => test.results.map((result) => ({ slug: test.slug, result: result.key })));
}

async function find(params: PageProps<"/r/[slug]/[result]">["params"]) {
  const { slug, result: key } = await params;
  const test = getTest(slug);
  const result = test?.results.find((item) => item.key === key);
  return test && result ? { test, result } : null;
}

export async function generateMetadata({ params }: PageProps<"/r/[slug]/[result]">): Promise<Metadata> {
  const found = await find(params);
  if (!found) return {};
  const { test, result } = found;
  return pageMetadata({
    title: `${result.title} · ${test.title}`,
    description: result.punchline,
    path: `/r/${test.slug}/${result.key}`,
  });
}

export default async function ResultPage({ params }: PageProps<"/r/[slug]/[result]">) {
  const found = await find(params);
  if (!found) notFound();
  const { test, result } = found;
  const props = {
    slug: test.slug,
    testTitle: test.title,
    result,
    results: test.results.map(({ key, title, emoji }) => ({ key, title, emoji })),
  };

  return (
    <main className="mx-auto min-h-[80dvh] max-w-md px-5 py-6 [word-break:keep-all]">
      <Suspense key={`${test.slug}/${result.key}`} fallback={<ResultView {...props} />}>
        <ResultViewWithFriend {...props} />
      </Suspense>
      <div className="mt-6">
        <Disclaimer />
      </div>
      <AdSlot />
      <Link href="/" className="mt-6 flex min-h-12 items-center justify-center text-sm text-text-muted underline">
        다른 테스트 보러 가기
      </Link>
    </main>
  );
}
