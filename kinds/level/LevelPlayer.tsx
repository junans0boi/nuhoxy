"use client";

import { ChoicePlayer } from "@/components/play/ChoicePlayer";
import { usePlay } from "@/components/play/usePlay";
import { levelReason, levelResult, type LevelScoring } from "@/lib/content/score";

export function LevelPlayer({ slug, label, ...scoring }: { slug: string; label: string } & LevelScoring) {
  const play = usePlay({
    slug,
    counts: scoring.questions.map((question) => question.choices.length),
    resultKeys: scoring.results.map((result) => result.key),
    finish: (answers) => ({ key: levelResult(scoring, answers), reason: levelReason(scoring, answers) }),
  });
  return <ChoicePlayer slug={slug} label={label} questions={scoring.questions} play={play} />;
}
