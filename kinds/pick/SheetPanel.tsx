"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { buttonClass } from "@/components/ui";
import { countHits, encodeQuiz, encodeSheet, QUESTIONS, type Sheet, type Side } from "@/lib/pick/code";
import { remember } from "@/lib/pick/device";
import { makeQuiz, makeSheet, sheetMessage, sheetPath, sheetRole } from "@/lib/pick/flow";
import { SendLink } from "@/components/SendLink";
import { type PickData, type Stages, useDevice } from "./state";

/** 채점표. 맞힌 사람에게는 보내 주기가, 받은 사람에게는 이어서 맞히기가 가장 큰 버튼이다. */
export function SheetPanel({ item, results, sheet, code }: { item: PickData; results: Stages; sheet: Sheet; code: string }) {
  const device = useDevice(item.slug);
  const guesser = sheetRole(code, device) === "guesser";
  const play = `/t/${item.slug}/play`;
  const hits = countHits(sheet);

  return (
    <>
      {sheet.back !== undefined && <Duel mine={guesser ? hits : sheet.back} friend={guesser ? sheet.back : hits} />}
      {guesser ? (
        <>
          <SendLink key={code} slug={item.slug} path={sheetPath(item.slug, results, sheet, item.version)} text={sheetMessage(sheet)} label="채점표 보내 주기" />
          {sheet.mine ? (
            sheet.back === undefined && (
              <p className="mt-3 text-center leading-[1.5] text-balance text-muted">내 답도 같이 담았어요. 친구가 바로 이어서 맞힐 수 있어요.</p>
            )
          ) : (
            <AddMine item={item} results={results} sheet={sheet} />
          )}
        </>
      ) : sheet.back !== undefined ? (
        <Link href={`${play}?p=${encodeQuiz(sheet.quiz, item.version)}`} className={buttonClass("ink")}>
          다른 친구에게도 문제 내기
        </Link>
      ) : (
        <>
          <p className="mb-3 text-center text-lg leading-[1.45] font-bold text-balance">
            친구가 내 답을 {hits === 0 ? "하나도 못 맞혔어요" : hits === QUESTIONS ? "다 맞혔어요" : `${hits}개 맞혔어요`}. 나는 친구 답을 몇 개나 맞힐까요?
          </p>
          {sheet.mine ? (
            <Link href={`${play}?s=${code}`} className={buttonClass("ink")}>
              이번엔 내가 맞히기
            </Link>
          ) : (
            <SendLink slug={item.slug} path={play} text="이번엔 내가 맞힐게. 너도 다섯 개만 골라서 보내 줘" label="친구에게도 문제 내 달라고 하기" />
          )}
        </>
      )}
      <Marks item={item} sheet={sheet} guesser={guesser} />
    </>
  );
}

/** 서로 한 번씩 맞힌 점수 */
function Duel({ mine, friend }: { mine: number; friend: number }) {
  return (
    <section className="mb-5 text-center">
      <h2 className="text-lg font-extrabold">
        {mine === friend ? "서로 똑같이 알고 있네요" : mine > friend ? "내가 친구를 더 잘 아네요" : "친구가 나를 더 잘 아네요"}
      </h2>
      <dl className="mt-3 grid grid-cols-2 gap-2.5">
        {[
          ["내가 맞힌 개수", mine],
          ["친구가 맞힌 개수", friend],
        ].map(([label, score]) => (
          <div key={label} className="flex flex-col-reverse rounded-[18px] bg-soft px-3 py-3.5">
            <dt className="text-sm font-bold">{label}</dt>
            <dd className="font-title text-[2.5rem]">{score}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** 문항별 채점 */
function Marks({ item, sheet, guesser }: { item: PickData; sheet: Sheet; guesser: boolean }) {
  const [answerer, guessLabel] = guesser ? ["친구 답", "내 추측"] : ["내 답", "친구 추측"];
  return (
    <section className="mt-8">
      <h2 className="font-title text-2xl">채점표</h2>
      <ol className="mt-1">
        {item.questions.map((question, i) => {
          const [answer, guess] = [sheet.quiz.picks[i], sheet.guesses[i]];
          const hit = answer === guess;
          const say = (side: Side) => (side === 0 ? question.a : question.b);
          return (
            <li key={question.text} className="border-b border-line py-3.5 leading-[1.45]">
              <div className="flex items-start justify-between gap-3">
                <p className="text-muted">{question.text}</p>
                <span className={`flex-none rounded-full px-2.5 py-0.5 text-sm font-extrabold ${hit ? "bg-ink text-paper" : "bg-soft"}`}>
                  {hit ? "맞음" : "틀림"}
                </span>
              </div>
              <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3">
                <dt className="text-muted">{answerer}</dt>
                <dd className="font-bold">{say(answer)}</dd>
                <dt className="text-muted">{guessLabel}</dt>
                <dd className="font-bold">{say(guess)}</dd>
              </dl>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** 맞히면서 자기 답을 건너뛴 사람이 채점표에서 한 번에 넣는 자리. 안 넣어도 보낼 수 있다. */
function AddMine({ item, results, sheet }: { item: PickData; results: Stages; sheet: Sheet }) {
  const router = useRouter();
  const device = useDevice(item.slug);
  const [open, setOpen] = useState(false);
  const [picks, setPicks] = useState<(Side | undefined)[]>([]);

  function pick(index: number, side: Side) {
    const next = Array.from({ length: QUESTIONS }, (_, i) => (i === index ? side : picks[i]));
    setPicks(next);
    if (next.includes(undefined)) return;
    const mine = makeQuiz(next as Side[], device, item.version);
    const added = makeSheet({ quiz: sheet.quiz, code: "", here: false }, sheet.guesses, mine);
    remember(item.slug, "quizzes", encodeQuiz(mine, item.version));
    remember(item.slug, "sheets", encodeSheet(added, item.version));
    router.replace(sheetPath(item.slug, results, added, item.version), { scroll: false });
  }

  return (
    <div className="mt-5 rounded-[18px] bg-soft px-[18px] py-4">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="min-h-11 w-full text-left leading-[1.45] font-bold">
        <span className="block font-extrabold underline underline-offset-4">내 답도 넣어서 보내기</span>
        <span className="block text-sm text-muted">5번만 고르면 친구가 바로 이어서 맞힐 수 있어요.</span>
      </button>
      {open &&
        item.questions.map((question, i) => (
          <fieldset key={question.text} className="mt-4">
            <legend className="mb-2 leading-[1.4] font-bold">{question.text}</legend>
            <div className="grid grid-cols-2 gap-2">
              {[question.a, question.b].map((text, side) => (
                <button
                  key={text}
                  type="button"
                  aria-pressed={picks[i] === side}
                  onClick={() => pick(i, side as Side)}
                  className="min-h-12 rounded-[14px] bg-paper px-2 py-2 leading-[1.3] font-bold aria-pressed:bg-ink aria-pressed:text-paper"
                >
                  {text}
                </button>
              ))}
            </div>
          </fieldset>
        ))}
    </div>
  );
}
