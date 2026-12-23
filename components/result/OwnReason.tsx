"use client";

import { NOTE_HEADING } from "@/components/result/ResultNote";
import { useResultView } from "@/components/result/useResultView";
import type { ScoreRange } from "@/lib/play/exam";
import { keepQuotes } from "@/lib/design/text";

/**
 * 쪽지 안의 "이 답 때문에 나왔어요". 이 탭에서 방금 끝낸 사람에게만 나온다.
 * 서버는 누구인지 몰라 비워 두고, 쪽지 맨 아래에 붙어서 그 위의 얼굴과 글은 움직이지 않는다.
 */
export function OwnReason({ slug, resultKey, exam }: { slug: string; resultKey: string; exam?: ScoreRange }) {
  const reason = useResultView(slug, resultKey, exam).own?.reason;
  if (!reason?.choice) return null;
  return (
    <div className="mt-2.5 border-t-2 border-dashed border-ink/25 pt-2.5">
      <h2 className={NOTE_HEADING}>이 답 때문에 나왔어요</h2>
      <p className="text-[0.9375rem] text-balance text-muted">{keepQuotes(reason.question)}</p>
      <p className="font-bold text-balance">{reason.choice}</p>
    </div>
  );
}
