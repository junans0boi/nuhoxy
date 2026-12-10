"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useSyncExternalStore } from "react";
import { CopyButton } from "@/components/CopyButton";
import { SECONDARY_BUTTON } from "@/components/ui";
import { ShareActions } from "@/components/ShareActions";
import { track } from "@/lib/analytics/track";
import { parseLastResult, readLastResult } from "@/lib/tests/last-result";
import type { Result } from "@/lib/tests/types";

export interface ResultViewProps {
  slug: string;
  testTitle: string;
  result: Result;
  /** 친구 비교에 쓰는 전체 결과 */
  results: Pick<Result, "key" | "title" | "emoji">[];
}

const noSubscribe = () => () => {};

/** 결과 카드, 저장·공유, 친구 비교. 방금 끝낸 사람이면 "내 결과"로 보여 준다. */
export function ResultView({ slug, testTitle, result, results, friendKey }: ResultViewProps & { friendKey?: string | null }) {
  const raw = useSyncExternalStore(
    noSubscribe,
    () => readLastResult(slug),
    () => null,
  );
  const last = parseLastResult(raw);
  const mine = last?.result === result.key ? last : null;
  const friend = results.find((item) => item.key === friendKey);
  const score = mine ? `유형 일치도 ${mine.score} / 10점` : undefined;
  const compareUrl = `/t/${slug}?f=${result.key}`;

  return (
    <>
      <article className="rounded-2xl border-2 bg-surface px-5 py-8 text-center" style={{ borderColor: result.color }}>
        <p className="text-sm text-text-muted">{testTitle}</p>
        <p className="mt-2 text-sm font-bold" style={{ color: result.color }}>
          {mine ? "당신의 유형" : "이런 유형"}
        </p>
        <p className="mt-4 text-7xl" aria-hidden>
          {result.emoji}
        </p>
        <h1 className="mt-4 text-3xl font-extrabold">{result.title}</h1>
        {score && <p className="mt-3 font-bold">{score}</p>}
        <p className="mt-5 leading-7 text-text-muted">{result.description}</p>
        <p className="mt-5 text-lg font-extrabold" style={{ color: result.color }}>
          “{result.punchline}”
        </p>
      </article>

      {mine && friend && (
        <section aria-label="친구와 비교" className="mt-4 rounded-2xl border border-border p-4 text-center">
          <div className="grid grid-cols-2 gap-3">
            {[
              { who: "친구", item: friend },
              { who: "나", item: result },
            ].map(({ who, item }) => (
              <div key={who} className="rounded-lg bg-surface p-3">
                <p className="text-xs text-text-muted">{who}</p>
                <p className="mt-1 text-3xl" aria-hidden>
                  {item.emoji}
                </p>
                <p className="mt-1 text-sm font-bold">{item.title}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-sm font-bold text-accent">
            {friend.key === result.key
              ? "같은 유형! 이 정도면 설명이 필요 없는 사이"
              : "다른 유형! 서로 해명할 게 많겠는데?"}
          </p>
        </section>
      )}

      <div className="mt-6 flex flex-col gap-3">
        {!mine && (
          <Link
            href={compareUrl}
            className="flex min-h-14 w-full items-center justify-center rounded-lg bg-accent px-4 text-lg font-extrabold text-bg"
          >
            나도 해보기
          </Link>
        )}
        <ShareActions
          slug={slug}
          shareUrl={`/r/${slug}/${result.key}`}
          shareText={result.shareText}
          fileName={`nuhoxy-${slug}-${result.key}`}
          card={{
            eyebrow: testTitle,
            emoji: result.emoji,
            title: result.title,
            score,
            description: result.description,
            punchline: result.punchline,
            color: result.color,
          }}
        />
        {mine && (
          <>
            <CopyButton text={compareUrl} label="친구랑 비교하는 링크 복사" onCopy={() => track("share", slug)} />
            <Link href={`/t/${slug}/play`} className={`${SECONDARY_BUTTON} flex items-center justify-center`}>
              다시 하기
            </Link>
          </>
        )}
      </div>
    </>
  );
}

/** 링크의 ?f=<결과 키>까지 읽는 결과 화면(D12). Suspense 안에서 쓴다. */
export function ResultViewWithFriend(props: ResultViewProps) {
  return <ResultView {...props} friendKey={useSearchParams().get("f")} />;
}
