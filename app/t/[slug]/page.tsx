import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Disclaimer } from "@/components/tests/Disclaimer";
import { IntroStart, StartButton } from "@/components/tests/IntroStart";
import { pageMetadata } from "@/lib/share/metadata";
import { SITE_NAME } from "@/lib/site";
import { getTest, getTests } from "@/lib/tests/catalog";

export const dynamicParams = false;

export function generateStaticParams() {
  return getTests().map((test) => ({ slug: test.slug }));
}

export async function generateMetadata({ params }: PageProps<"/t/[slug]">): Promise<Metadata> {
  const test = getTest((await params).slug);
  if (!test) return {};
  return pageMetadata({ title: test.title, description: test.intro, path: `/t/${test.slug}` });
}

export default async function TestIntroPage({ params }: PageProps<"/t/[slug]">) {
  const test = getTest((await params).slug);
  if (!test) notFound();
  const results = test.results.map(({ key, title, emoji }) => ({ key, title, emoji }));

  return (
    <main className="mx-auto flex min-h-[80dvh] max-w-md flex-col px-5 py-6 [word-break:keep-all]">
      <Link href="/" className="inline-flex min-h-11 items-center self-start text-sm text-text-muted">
        ← {SITE_NAME}
      </Link>
      <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
        <p className="text-7xl" aria-hidden>
          {test.emoji}
        </p>
        <h1 className="mt-6 text-3xl leading-tight font-extrabold">{test.title}</h1>
        <p className="mt-3 text-lg font-bold" style={{ color: test.color }}>
          {test.subtitle}
        </p>
        <p className="mt-5 leading-7 text-text-muted">{test.intro}</p>
        <p className="mt-4 text-sm text-text-muted">
          문항 {test.questions.length}개 · 결과 {test.results.length}유형
        </p>
      </div>
      <Suspense fallback={<StartButton slug={test.slug} />}>
        <IntroStart slug={test.slug} results={results} />
      </Suspense>
      <div className="mt-4">
        <Disclaimer />
      </div>
    </main>
  );
}
