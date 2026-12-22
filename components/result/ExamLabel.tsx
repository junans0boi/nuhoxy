"use client";

import { useResultView } from "@/components/result/useResultView";
import { type ScoreRange, scoreLabel } from "@/lib/play/exam";

/** 모의고사의 결과 이름 위. 맞힌 개수를 알면 등급 앞에 적는다. */
export function ExamLabel({ slug, resultKey, exam, grade }: { slug: string; resultKey: string; exam: ScoreRange; grade: string }) {
  const { score } = useResultView(slug, resultKey, exam);
  return score === undefined ? grade : `${scoreLabel(exam.total, score)}, ${grade}`;
}
