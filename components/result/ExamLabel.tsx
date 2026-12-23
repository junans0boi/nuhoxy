"use client";

import { useResultView } from "@/components/result/useResultView";
import { type ScoreRange, scoreLabel } from "@/lib/play/exam";

/** 모의고사의 결과 이름 위. 맞힌 개수를 아는 사람(푼 사람, ?n= 링크로 온 사람)에게만 적는다. 등급 이름은 결과 이름이다. */
export function ExamLabel({ slug, resultKey, exam }: { slug: string; resultKey: string; exam: ScoreRange }) {
  const { score } = useResultView(slug, resultKey, exam);
  return score === undefined ? null : scoreLabel(exam.total, score);
}
