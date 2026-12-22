"use client";

import { ChoicePlayer } from "@/components/play/ChoicePlayer";
import { usePlay } from "@/components/play/usePlay";
import { typeReason, typeResult, type TypeScoring } from "@/lib/content/score";
import type { ColorKey, Face } from "@/lib/content/types";

export function TypePlayer({ slug, color, face, ...scoring }: { slug: string; color: ColorKey; face: Face } & TypeScoring) {
  const play = usePlay({
    slug,
    counts: scoring.questions.map((question) => question.choices.length),
    resultKeys: scoring.results.map((result) => result.key),
    finish: (answers) => ({ key: typeResult(scoring, answers), reason: typeReason(scoring, answers) }),
  });
  return <ChoicePlayer slug={slug} color={color} face={face} questions={scoring.questions} play={play} />;
}
