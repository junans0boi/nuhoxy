import type { LevelItem } from "@/lib/content/types";
import { LevelPlayer } from "./LevelPlayer";

export function Play({ item }: { item: LevelItem }) {
  const { slug, color, face, questions, results } = item;
  return (
    <LevelPlayer
      slug={slug}
      color={color}
      face={face}
      questions={questions}
      // 결과 글은 결과 화면에만 있으면 된다.
      results={results.map(({ key, min }) => ({ key, min }))}
    />
  );
}
