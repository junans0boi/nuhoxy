import { playLabel } from "@/components/play/label";
import type { LevelItem } from "@/lib/content/types";
import { LevelPlayer } from "./LevelPlayer";

export function Play({ item }: { item: LevelItem }) {
  const { slug, questions, results } = item;
  return (
    <LevelPlayer
      slug={slug}
      label={playLabel(item)}
      questions={questions}
      // 결과 글은 결과 화면에만 있으면 된다.
      results={results.map(({ key, min }) => ({ key, min }))}
    />
  );
}
