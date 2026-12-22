"use client";

import Link from "next/link";
import { useOwnResult } from "@/components/result/useOwnResult";
import { ShareActions } from "@/components/ShareActions";
import { buttonClass } from "@/components/ui";
import type { CardSpec } from "@/lib/card/layout";
import { clearAnswers } from "@/lib/play/store";

/** "2026-12-22" → "12월 22일" */
const monthAndDay = (date: string) => `${date.split("-").slice(1).map(Number).join("월 ")}일`;

/**
 * 이 기기에서 나온 결과면 공유, 저장, 이유 한 줄, 다시 하기를 보여 준다.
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
  const own = useOwnResult(slug, resultKey);

  if (!own) {
    return (
      <>
        <p className="mb-3 text-center font-bold">친구가 받은 결과예요. 나는 뭐가 나올까요?</p>
        <Link href={`/t/${slug}/play`} className={buttonClass("ink")}>
          나도 해 보기
        </Link>
      </>
    );
  }

  const share = { slug, card, shareUrl: `/t/${slug}/r/${resultKey}`, fileName: `${slug}-${resultKey}` };
  if (own.friend) {
    return <ShareActions {...share} shareText="네 것도 대신 봤는데 이거 나왔어" label="친구에게 보내기" kakaoLabel="카톡으로 보내기" />;
  }
  return (
    <>
      {own.savedOn && <p className="mb-3 text-center font-bold">{monthAndDay(own.savedOn)}에 내가 받은 결과예요.</p>}
      <ShareActions {...share} shareText={shareText} />
      <p className="mt-1 text-center">
        <Link
          href={`/t/${slug}/play`}
          onClick={() => clearAnswers(slug)}
          className="inline-flex min-h-11 items-center font-bold underline underline-offset-4"
        >
          다시 하기
        </Link>
      </p>
      {own.reason && (
        <section className="mt-4 rounded-[18px] bg-soft px-[18px] py-4 leading-[1.5]">
          <h2 className="text-sm font-extrabold">이 답이 컸어요</h2>
          <p className="mt-1 text-muted">{own.reason.question}</p>
          <p className="font-bold">{own.reason.choice}</p>
        </section>
      )}
    </>
  );
}
