import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ResultView, ResultViewWithFriend } from "@/components/tests/ResultView";
import { pageMetadata } from "@/lib/share/metadata";
import { isLaunched } from "@/lib/launch";
import { getTest, getTests } from "@/lib/tests/catalog";
import { EXTRA_ITEMS, testMeta, toHubItems } from "@/lib/tests/hub";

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
    results: test.results.map(({ key, title, emoji, color }) => ({ key, title, emoji, color })),
    others: toHubItems(
      getTests(),
      EXTRA_ITEMS.filter((item) => isLaunched(item.key)),
    ).filter((item) => item.href !== `/t/${test.slug}`),
    meta: testMeta(test.questions.length),
  };

  // 내 결과인지(방금 끝냈는지)는 브라우저만 안다. 서버는 친구 결과 모양으로 그린다.
  return (
    <main className="min-h-[80dvh]">
      <Suspense key={`${test.slug}/${result.key}`} fallback={<ResultView {...props} />}>
        <ResultViewWithFriend {...props} />
      </Suspense>
    </main>
  );
}
