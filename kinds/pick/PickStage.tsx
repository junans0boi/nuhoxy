"use client";

import { useState } from "react";
import { track } from "@/lib/analytics/track";
import { encodeQuiz, QUESTIONS, type Side } from "@/lib/pick/code";
import { type Device, remember } from "@/lib/pick/device";
import { makeQuiz } from "@/lib/pick/flow";
import { saveAnswers } from "@/lib/play/store";
import { QuestionScreen, Turn, TwoChoices } from "./QuestionScreen";
import { type PickData, pushStep, useAdvance, useProgress } from "./state";

/** 내 답 5개를 고른다. 끝나면 주소가 문제 링크(?p=)로 바뀌며 보내기 화면이 된다. */
export function PickStage({ item, step, device }: { item: PickData; step: number; device: Device }) {
  const picks = useProgress(item.slug, 2) as Side[];
  const index = Math.min(step, picks.length, QUESTIONS - 1);
  const [pending, setPending] = useState<{ index: number; side: Side } | null>(null);
  const advance = useAdvance(String(index));

  function choose(side: Side, timeStamp: number) {
    const next = picks.slice();
    next[index] = side;
    advance(
      timeStamp,
      () => {
        if (picks.length === 0) track("start", item.slug);
        saveAnswers(item.slug, next);
        setPending({ index, side });
      },
      () => {
        setPending(null);
        if (index + 1 < QUESTIONS) return pushStep(index + 1);
        const quiz = makeQuiz(next, device, item.version);
        const code = encodeQuiz(quiz, item.version);
        if (device.quizzes[0] !== code) track("complete", item.slug);
        remember(item.slug, "quizzes", code);
        window.history.pushState(null, "", `?p=${code}`);
        window.scrollTo(0, 0);
      },
    );
  }

  return (
    <QuestionScreen item={item} index={index} lead={<Turn>{index === 0 ? "친구가 맞힐 내 답을 골라요" : "나는?"}</Turn>} title={item.questions[index].text}>
      <TwoChoices
        key={index}
        question={item.questions[index]}
        selected={pending?.index === index ? pending.side : picks[index]}
        onChoose={choose}
      />
    </QuestionScreen>
  );
}
