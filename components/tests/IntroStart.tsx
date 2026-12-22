"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { PRIMARY_BUTTON } from "@/components/ui";
import type { Result } from "@/lib/tests/types";

type Friend = Pick<Result, "key" | "title" | "emoji">;

export function StartButton({ slug, friend }: { slug: string; friend?: Friend }) {
  return (
    <>
      {friend && (
        <p className="mb-4 rounded-xl border border-border bg-surface px-4 py-3 text-center text-sm">
          친구는 <strong className="font-extrabold">{`${friend.emoji} ${friend.title}`}</strong> 나왔대. 너는?
        </p>
      )}
      <Link
        href={`/t/${slug}/play${friend ? `?f=${friend.key}` : ""}`}
        className={PRIMARY_BUTTON}
      >
        시작하기
      </Link>
    </>
  );
}

/** 링크의 ?f=<결과 키>를 읽어 친구 비교로 이어 간다(D12). Suspense 안에서 쓴다. */
export function IntroStart({ slug, results }: { slug: string; results: Friend[] }) {
  const key = useSearchParams().get("f");
  return <StartButton slug={slug} friend={results.find((result) => result.key === key)} />;
}
