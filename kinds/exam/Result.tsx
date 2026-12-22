import { ResultScreen } from "@/components/result/ResultScreen";
import { examGrade } from "@/lib/content/score";
import type { ExamItem } from "@/lib/content/types";
import { examQuestions } from "./questions";
import { MissedQuestions, ScoreLabel } from "./Solved";

export function Result({ item, result }: { item: ExamItem; result: ExamItem["results"][number] }) {
  const solved = { slug: item.slug, resultKey: result.key, questions: examQuestions(item) };
  const grade = examGrade(item.results, result.key);
  return (
    <ResultScreen item={item} result={result} label={<ScoreLabel {...solved} grade={grade} />} grade={`${grade}등급`}>
      <MissedQuestions {...solved} />
    </ResultScreen>
  );
}
