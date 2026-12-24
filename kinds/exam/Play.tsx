import { playLabel } from "@/components/play/label";
import type { ExamItem } from "@/lib/content/types";
import { ExamPlayer } from "./ExamPlayer";
import { examQuestions } from "./questions";

export function Play({ item }: { item: ExamItem }) {
  const { slug, results } = item;
  return (
    <ExamPlayer
      slug={slug}
      label={playLabel(item)}
      questions={examQuestions(item)}
      // 결과 글은 결과 화면에만 있으면 된다.
      results={results.map(({ key, min }) => ({ key, min }))}
    />
  );
}
