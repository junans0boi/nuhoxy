"use client";

import { ChoicePlayer } from "@/components/play/ChoicePlayer";
import { usePlay } from "@/components/play/usePlay";
import { levelReason, levelResult, type LevelScoring } from "@/lib/content/score";
import type { ColorKey, Face } from "@/lib/content/types";

export function LevelPlayer({ slug, color, face, ...scoring }: { slug: string; color: ColorKey; face: Face } & LevelScoring) {
  const play = usePlay({
    slug,
    counts: scoring.questions.map((question) => question.choices.length),
    resultKeys: scoring.results.map((result) => result.key),
    finish: (answers) => ({ key: levelResult(scoring, answers), reason: levelReason(scoring, answers) }),
  });
  return <ChoicePlayer slug={slug} color={color} face={face} questions={scoring.questions} play={play} />;
}
