import type { TypeItem } from "@/lib/content/types";
import { TypePlayer } from "./TypePlayer";

export function Play({ item }: { item: TypeItem }) {
  const { slug, color, face, questions, results } = item;
  return (
    <TypePlayer
      slug={slug}
      color={color}
      face={face}
      questions={questions}
      // 결과 글은 결과 화면에만 있으면 된다.
      results={results.map(({ key }) => ({ key }))}
    />
  );
}
