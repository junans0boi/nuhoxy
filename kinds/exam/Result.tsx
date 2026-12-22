import { ResultScreen } from "@/components/result/ResultScreen";
import type { ExamItem } from "@/lib/content/types";
import { scoreRange } from "@/lib/play/exam";
import { examQuestions } from "./questions";
import { MissedQuestions } from "./MissedQuestions";

export function Result({ item, result }: { item: ExamItem; result: ExamItem["results"][number] }) {
  return (
    <ResultScreen item={item} result={result}>
      <MissedQuestions slug={item.slug} resultKey={result.key} exam={scoreRange(item, result.key)} questions={examQuestions(item)} />
    </ResultScreen>
  );
}
