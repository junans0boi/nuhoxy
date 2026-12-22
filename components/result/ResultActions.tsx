"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { ShareActions } from "@/components/ShareActions";
import { buttonClass } from "@/components/ui";
import type { CardSpec } from "@/lib/card/layout";
import { clearAnswers, parseOutcome, readOutcome, subscribe } from "@/lib/play/store";

/**
 * 이 탭에서 방금 끝낸 결과면 공유, 저장, 이유 한 줄, 다시 하기를 보여 준다.
 * 링크로 온 사람에게는 "나도 해 보기"가 먼저다. 서버는 누구인지 모르므로 이쪽으로 그린다.
 */
export function ResultActions({
  slug,
  resultKey,
  shareText,
  card,
}: {
  slug: string;
  resultKey: string;
  shareText: string;
  card: CardSpec;
}) {
  const outcome = parseOutcome(useSyncExternalStore(subscribe, () => readOutcome(slug), () => null));

  if (outcome?.key !== resultKey) {
    return (
      <>
        <p className="mb-3 text-center font-bold">친구가 받은 결과예요. 나는 뭐가 나올까요?</p>
        <Link href={`/t/${slug}/play`} className={buttonClass("ink")}>
          나도 해 보기
        </Link>
      </>
    );
  }

  return (
    <>
      <ShareActions slug={slug} card={card} shareUrl={`/t/${slug}/r/${resultKey}`} shareText={shareText} fileName={`${slug}-${resultKey}`} />
      <p className="mt-1 text-center">
        <Link
          href={`/t/${slug}/play`}
          onClick={() => clearAnswers(slug)}
          className="inline-flex min-h-11 items-center font-bold underline underline-offset-4"
        >
          다시 하기
        </Link>
      </p>
      {outcome.reason && (
        <section className="mt-4 rounded-[18px] bg-soft px-[18px] py-4 leading-[1.5]">
          <h2 className="text-sm font-extrabold">이 답이 컸어요</h2>
          <p className="mt-1 text-muted">{outcome.reason.question}</p>
          <p className="font-bold">{outcome.reason.choice}</p>
        </section>
      )}
    </>
  );
}
