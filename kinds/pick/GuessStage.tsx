"use client";

import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useState } from "react";
import { buttonClass } from "@/components/ui";
import { track } from "@/lib/analytics/track";
import { stageFor } from "@/lib/content/score";
import type { Face } from "@/lib/content/types";
import { countHits, encodeQuiz, encodeSheet, QUESTIONS, type Quiz, type Side } from "@/lib/pick/code";
import { parseDevice, readDevice, remember } from "@/lib/pick/device";
import { type Challenge, makeQuiz, makeSheet, sheetPath } from "@/lib/pick/flow";
import { saveAnswers, saveOutcome } from "@/lib/play/store";
import { QuestionScreen, Turn, TwoChoices } from "./QuestionScreen";
import { type PickData, pushStep, type Stages, useAdvance, useProgress } from "./state";

/** 내 답을 건너뛴 문항 */
const SKIPPED = 2;

/**
 * 친구 답을 맞힌다. 누르면 바로 맞았는지 보이고, 그 자리에서 "나는?"에 답하면 다음 문항이다.
 * "다음" 버튼을 누를 차례에 자기 답을 넣는 셈이라 누르는 횟수가 늘지 않는다.
 */
export function GuessStage({ item, results, step, challenge }: { item: PickData; results: Stages; step: number; challenge: Challenge }) {
  const router = useRouter();
  const { quiz, here } = challenge;
  const key = `${item.slug}:${challenge.code}`;
  const guesses = useProgress(key, 2) as Side[];
  const own = useProgress(`${key}:own`, 3);
  // 이미 아는 내 답이 있으면 묻지 않는다. 이 판에서 고르기 시작했으면 끝까지 그 답을 쓴다.
  const mine = own.length > 0 ? undefined : challenge.mine;
  const asks = !mine && !own.includes(SKIPPED);

  const answered = mine ? guesses.length : Math.min(guesses.length, own.length);
  const index = Math.min(step, answered, QUESTIONS - 1);
  const guess = guesses[index] as Side | undefined;
  const revealed = guess !== undefined;
  const last = index === QUESTIONS - 1;
  const question = item.questions[index];
  const [pending, setPending] = useState<{ index: number; side: Side } | null>(null);
  const advance = useAdvance(`${index}${revealed}`);

  // 결과 화면을 미리 받아 두어, 맞히는 동안 연결이 끊겨도 채점표가 나온다.
  const prefetch = useEffectEvent(() => results.forEach((result) => router.prefetch(`/t/${item.slug}/r/${result.key}`)));
  const started = guesses.length > 0;
  useEffect(() => {
    if (started) prefetch();
  }, [started]);

  function finish(picks: readonly number[]) {
    let added: Quiz | undefined;
    if (!mine && !picks.includes(SKIPPED)) {
      added = makeQuiz(picks as Side[], here ? { quizzes: [], sheets: [] } : parseDevice(readDevice(item.slug)), item.version);
      if (!here) remember(item.slug, "quizzes", encodeQuiz(added, item.version));
    }
    const sheet = makeSheet({ ...challenge, mine }, guesses, added);
    const code = encodeSheet(sheet, item.version);
    if (!parseDevice(readDevice(item.slug)).sheets.includes(code)) track("complete", item.slug);
    if (!here) {
      remember(item.slug, "sheets", code);
      saveOutcome(item.slug, { key: stageFor(results, countHits(sheet)).key });
    }
    router.push(sheetPath(item.slug, results, sheet, item.version));
  }

  const go = (picks: readonly number[]) => (last ? finish(picks) : pushStep(index + 1));

  function chooseGuess(side: Side, timeStamp: number) {
    advance(timeStamp, () => {
      if (!started) track("start", item.slug);
      saveAnswers(key, [...guesses, side]);
    });
  }

  function chooseOwn(side: Side, timeStamp: number) {
    const next = own.slice();
    next[index] = side;
    advance(
      timeStamp,
      () => {
        saveAnswers(`${key}:own`, next);
        setPending({ index, side });
      },
      () => {
        setPending(null);
        go(next);
      },
    );
  }

  function skip(timeStamp: number) {
    const next = [...own.slice(0, index), ...Array<number>(QUESTIONS - index).fill(SKIPPED)];
    advance(timeStamp, () => {
      saveAnswers(`${key}:own`, next);
      go(next);
    });
  }

  if (!revealed) {
    // 링크만 받고 들어온 사람의 첫 화면이다. 질문보다 할 일이 먼저 보여야 한다.
    const first = index === 0;
    return (
      <QuestionScreen
        item={item}
        index={index}
        lead={first ? undefined : <Turn>친구는 뭘 골랐을까요?</Turn>}
        title={first ? "친구가 뭘 골랐을지 맞혀 보세요" : question.text}
        note={first ? question.text : undefined}
      >
        <TwoChoices key={index} question={question} selected={undefined} onChoose={chooseGuess} />
      </QuestionScreen>
    );
  }

  const answer = quiz.picks[index];
  const hit = guess === answer;
  const say = (side: Side) => (side === 0 ? question.a : question.b);
  const known = mine?.picks[index];
  const face: Face = { ...item.face, ...(hit ? { eyes: "happy", mouth: "laugh" } : { eyes: "cross", mouth: "oh" }) };
  return (
    <QuestionScreen
      item={item}
      index={index}
      lead={<span className="block leading-[1.4] font-bold">{question.text}</span>}
      title={hit ? "맞혔어요!" : "틀렸어요"}
      note={
        known === undefined ? `친구는 ${say(answer)}` : known === answer ? `친구도 나도 ${say(answer)}` : `친구는 ${say(answer)}, 나는 ${say(known)}`
      }
      face={face}
    >
      <div className="mt-6">
        {asks ? (
          <>
            <h2 className="mb-3 text-center">
              <Turn>그럼 나는?</Turn>
            </h2>
            <TwoChoices
              key={`own-${index}`}
              question={question}
              selected={pending?.index === index ? pending.side : own[index]}
              onChoose={chooseOwn}
            />
            <p className="mt-2 text-center">
              <button
                type="button"
                onClick={(event) => skip(event.timeStamp)}
                className="inline-flex min-h-11 items-center px-2 font-bold underline underline-offset-4"
              >
                내 답은 안 고를래요
              </button>
            </p>
          </>
        ) : (
          <button type="button" onClick={(event) => advance(event.timeStamp, () => go(own))} className={buttonClass("ink")}>
            {last ? "채점표 보기" : "다음 문제"}
          </button>
        )}
      </div>
    </QuestionScreen>
  );
}
