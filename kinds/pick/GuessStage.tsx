"use client";

import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useState } from "react";
import { Stamp } from "@/components/case/Stamp";
import { buttonClass, SHEET } from "@/components/ui";
import { track } from "@/lib/analytics/track";
import { stageFor } from "@/lib/content/score";
import { countHits, encodeQuiz, encodeSheet, QUESTIONS, type Quiz, type Side } from "@/lib/pick/code";
import { parseDevice, readDevice, remember } from "@/lib/pick/device";
import { type Challenge, makeQuiz, makeSheet, sheetPath } from "@/lib/pick/flow";
import { clearResume, saveResume } from "@/lib/pick/resume";
import { saveAnswers, saveOutcome } from "@/lib/play/store";
import { QuestionScreen, Turn, TwoChoices } from "./QuestionScreen";
import { type PickData, pushStep, type Stages, useAdvance, useProgress } from "./state";
import { keepQuotes } from "@/lib/design/text";

/** 내 답을 건너뛴 문항 */
const SKIPPED = 2;

/**
 * 친구 답을 맞힌다. 누르면 바로 맞았는지 보이고, 그 자리에서 "나는?"에 답하면 다음 문항이다.
 * "다음" 버튼을 누를 차례에 자기 답을 넣는 셈이라 누르는 횟수가 늘지 않는다.
 */
export function GuessStage({ item, results, step, challenge }: { item: PickData; results: Stages; step: number | null; challenge: Challenge }) {
  const router = useRouter();
  const { quiz, here } = challenge;
  const key = `${item.slug}:${challenge.code}`;
  const guesses = useProgress(key, 2) as Side[];
  const own = useProgress(`${key}:own`, 3);
  // 이미 아는 내 답이 있으면 묻지 않는다. 이 판에서 고르기 시작했으면 끝까지 그 답을 쓴다.
  const mine = own.length > 0 ? undefined : challenge.mine;
  const asks = !mine && !own.includes(SKIPPED);

  const answered = mine ? guesses.length : Math.min(guesses.length, own.length);
  // 새로 들어왔으면 풀던 자리에서 잇는다.
  const [entry] = useState(answered);
  const index = Math.min(step ?? entry, answered, QUESTIONS - 1);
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

  // 나가기로 소개 화면에 가도 이 문제로 돌아올 수 있게 한다. 다 맞힌 뒤 뒤로 왔을 때는 남기지 않는다.
  const unfinished = answered < QUESTIONS;
  useEffect(() => {
    if (!unfinished) return;
    const params = new URLSearchParams(window.location.search);
    params.delete("q");
    saveResume(item.slug, params.toString());
  }, [item.slug, unfinished]);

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
    clearResume(item.slug);
    // 같은 폰이면 채점표를 보여 주기 전에 폰을 돌려주게 한다.
    router.push(sheetPath(item.slug, results, sheet, item.version) + (here ? "&here=1" : ""));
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

  // 폰을 건네받은 친구에게는 "친구"보다 "폰 주인"이 누구인지 분명하다.
  const [subject, topic] = here ? ["폰 주인이", "폰 주인은"] : ["친구가", "친구는"];

  if (!revealed) {
    // 링크만 받고 들어온 사람의 첫 화면이다. 질문보다 할 일이 먼저 보여야 한다.
    const first = index === 0;
    return (
      <QuestionScreen
        item={item}
        index={index}
        lead={first ? undefined : <Turn>{`${topic} 뭘 골랐을까요?`}</Turn>}
        title={first ? `${subject} 뭘 골랐을지 맞혀 보세요` : question.text}
        note={first ? question.text : undefined}
        onChoose={chooseGuess}
      >
        <TwoChoices key={index} question={question} selected={undefined} onChoose={chooseGuess} />
      </QuestionScreen>
    );
  }

  const answer = quiz.picks[index];
  const hit = guess === answer;
  const say = (side: Side) => (side === 0 ? question.a : question.b);
  const known = mine?.picks[index];
  return (
    <QuestionScreen
      item={item}
      index={index}
      lead={
        <span className="flex items-start justify-between gap-3 leading-[1.4] font-bold text-muted">
          <span className="min-w-0">{keepQuotes(question.text)}</span>
          <span aria-hidden="true" className="flex-none pt-1">
            <Stamp className={`animate-pop ${hit ? "border-ink! text-ink!" : ""}`}>{hit ? "정답" : "오답"}</Stamp>
          </span>
        </span>
      }
      title={hit ? "맞혔어요!" : "틀렸어요"}
      note={
        known === undefined ? `${topic} ${say(answer)}` : known === answer ? `친구도 나도 ${say(answer)}` : `친구는 ${say(answer)}, 나는 ${say(known)}`
      }
      onChoose={asks ? chooseOwn : undefined}
    >
      <div className="mt-5">
        {asks ? (
          // 맞히는 보기와 모양, 바탕, 놓는 방향을 달리해 다음 문제로 착각해 누르지 않게 한다.
          <section aria-labelledby="own-turn" className={`${SHEET} px-4 pt-4 pb-5 text-center`}>
            <h2 id="own-turn">
              <Turn>그럼 나는?</Turn>
              <span className="mt-1 block text-[0.9375rem] leading-[1.4] font-semibold text-muted">이번엔 내 답을 골라요</span>
            </h2>
            <div className="mt-3">
              <TwoChoices
                key={`own-${index}`}
                question={question}
                selected={pending?.index === index ? pending.side : own[index]}
                onChoose={chooseOwn}
                own
              />
            </div>
            <p className="mt-5">
              <button
                type="button"
                onClick={(event) => skip(event.timeStamp)}
                className={buttonClass("key", "sm")}
              >
                맞히기만 할래요
              </button>
            </p>
          </section>
        ) : (
          <button type="button" onClick={(event) => advance(event.timeStamp, () => go(own))} className={buttonClass("ink")}>
            {last ? "채점표 보기" : "다음 문제"}
          </button>
        )}
      </div>
    </QuestionScreen>
  );
}
