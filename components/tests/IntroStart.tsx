"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { EmojiTile } from "@/components/EmojiTile";
import { subjectParticle } from "@/components/tests/korean";
import { buttonClass } from "@/components/ui";
import type { Result } from "@/lib/tests/types";

type Friend = Pick<Result, "key" | "title" | "emoji" | "color">;

export function StartButton({ slug, friend }: { slug: string; friend?: Friend }) {
  return (
    <>
      {friend && (
        <p className="mb-3 flex items-center gap-3 rounded-xl bg-surface px-4 py-3 text-[15px] leading-normal">
          <EmojiTile emoji={friend.emoji} color={friend.color} size={40} />
          <span>
            친구는 <strong className="font-bold">{friend.title}</strong>
            {subjectParticle(friend.title)} 나왔어요. 끝나면 나란히 보여 줘요.
          </span>
        </p>
      )}
      <Link
        href={`/t/${slug}/play${friend ? `?f=${friend.key}` : ""}`}
        className={buttonClass("primary", { size: "lg" })}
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
