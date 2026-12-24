"use client";

import { Section } from "@/components/result/Section";
import { useResultView } from "@/components/result/useResultView";
import { SHEET } from "@/components/ui";
import type { ScoreRange } from "@/lib/play/exam";
import { keepQuotes } from "@/lib/design/text";

/**
 * "이 답 때문에 나왔어요". 이 탭에서 방금 끝낸 사람에게만 나온다.
 * 서버는 누구인지 몰라 비워 둔다. ResultPaper 안에 있어 새로 고쳐도 아래가 밀리는 것이 보이지 않는다.
 */
export function OwnReason({ slug, resultKey, exam }: { slug: string; resultKey: string; exam?: ScoreRange }) {
  const reason = useResultView(slug, resultKey, exam).own?.reason;
  if (!reason?.choice) return null;
  return (
    <Section title="결정적 증거" note="이 답 때문에 나왔어요">
      <div className={`${SHEET} px-4 py-3.5 leading-[1.45]`}>
        <p className="text-[0.9375rem] text-muted">{keepQuotes(reason.question)}</p>
        <p className="mt-1 text-[1.0625rem] font-extrabold">{reason.choice}</p>
      </div>
    </Section>
  );
}
