import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EmojiTile } from "@/components/EmojiTile";
import { Disclaimer } from "@/components/tests/Disclaimer";
import { IntroStart, StartButton } from "@/components/tests/IntroStart";
import { pageMetadata } from "@/lib/share/metadata";
import { getTest, getTests } from "@/lib/tests/catalog";
import { testMeta } from "@/lib/tests/hub";

export const dynamicParams = false;

export function generateStaticParams() {
  return getTests().map((test) => ({ slug: test.slug }));
}

export async function generateMetadata({ params }: PageProps<"/t/[slug]">): Promise<Metadata> {
  const test = getTest((await params).slug);
  if (!test) return {};
  return pageMetadata({ title: test.title, description: test.intro, path: `/t/${test.slug}` });
}

/** 테스트 소개(홈 상세 패널과 같은 구성). 친구 비교 링크(?f=)도 여기로 온다. */
export default async function TestIntroPage({ params }: PageProps<"/t/[slug]">) {
  const test = getTest((await params).slug);
  if (!test) notFound();
  const results = test.results.map(({ key, title, emoji, color }) => ({ key, title, emoji, color }));
  const [count, time] = testMeta(test.questions.length);
  const facts = [
    ["문항", count.replace("문항", "개")],
    ["시간", time],
    ["결과", `${test.results.length}가지`],
  ];

  return (
    <main className="mx-auto flex max-w-[560px] flex-col gap-3.5 px-5 pt-6 pb-16 [word-break:keep-all] lg:pt-12 lg:pb-[72px]">
      <div className="flex items-center gap-3.5">
        <EmojiTile emoji={test.emoji} color={test.color} size={60} />
        <span className="text-sm font-semibold text-text-muted">{test.category}</span>
      </div>
      <div>
        <h1 className="text-2xl leading-[1.35] font-extrabold tracking-[-0.02em] lg:text-[28px]">{test.title}</h1>
        <p className="mt-1 text-[15px] leading-normal text-text-muted">{test.subtitle}</p>
      </div>
      <p className="leading-[1.7]">{test.intro}</p>
      <dl className="grid grid-cols-3 rounded-xl bg-surface">
        {facts.map(([term, value]) => (
          <div key={term} className="px-3 py-2.5">
            <dt className="text-[13px] leading-[1.4] text-text-muted">{term}</dt>
            <dd className="text-[15px] leading-[1.4] font-bold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <h2 className="mt-1 text-sm leading-[1.4] font-bold text-text-muted">나올 수 있는 유형</h2>
      <ul className="-mt-1.5 grid grid-cols-2 gap-x-3 gap-y-1.5">
        {results.map((result) => (
          <li key={result.key} className="flex items-center gap-2 text-sm leading-[1.4] font-semibold">
            <span aria-hidden="true" className="text-lg leading-none">
              {result.emoji}
            </span>
            {result.title}
          </li>
        ))}
      </ul>
      <div className="mt-2">
        <Suspense fallback={<StartButton slug={test.slug} />}>
          <IntroStart slug={test.slug} results={results} />
        </Suspense>
      </div>
      <Disclaimer />
    </main>
  );
}
