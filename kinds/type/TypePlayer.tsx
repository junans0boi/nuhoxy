"use client";

import { ChoicePlayer } from "@/components/play/ChoicePlayer";
import { usePlay } from "@/components/play/usePlay";
import { typeReason, typeResult, type TypeScoring } from "@/lib/content/score";

export function TypePlayer({ slug, label, ...scoring }: { slug: string; label: string } & TypeScoring) {
  const play = usePlay({
    slug,
    counts: scoring.questions.map((question) => question.choices.length),
    resultKeys: scoring.results.map((result) => result.key),
    finish: (answers) => ({ key: typeResult(scoring, answers), reason: typeReason(scoring, answers) }),
  });
  return <ChoicePlayer slug={slug} label={label} questions={scoring.questions} play={play} />;
}
