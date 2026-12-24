"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useState } from "react";
import { Section } from "@/components/result/Section";
import { SendLink } from "@/components/SendLink";
import { ShareActions } from "@/components/ShareActions";
import { buttonClass, SHEET } from "@/components/ui";
import type { CardSpec } from "@/lib/card/layout";
import { countHits, encodeQuiz, encodeSheet, QUESTIONS, type Sheet, type Side } from "@/lib/pick/code";
import { readDevice, remember, restoreDevice } from "@/lib/pick/device";
import { hitLabel, makeQuiz, makeSheet, type Role, sheetMessage, sheetPath, sheetRole } from "@/lib/pick/flow";
import { addSaved, readSaved, restoreSaved } from "@/lib/play/saved";
import { type PickData, type Stages, useDevice } from "./state";

const LINK = "inline-flex min-h-11 items-center font-bold underline underline-offset-4";

/** 채점표. 맞힌 사람에게는 보내 주기가, 받은 사람에게는 이어서 맞히기가, 모르는 사람에게는 문제 내기가 가장 큰 버튼이다. */
export function SheetPanel({
  item,
  results,
  resultKey,
  sheet,
  code,
  card,
  onMove,
}: {
  item: PickData;
  results: Stages;
  resultKey: string;
  sheet: Sheet;
  code: string;
  card: CardSpec;
  /** 누른 버튼이 사라지고 화면이 바뀌기 직전에 부른다. */
  onMove: () => void;
}) {
  const device = useDevice(item.slug);
  const role = sheetRole(sheet, device, item.version);
  const guesser = role === "guesser";
  const play = `/t/${item.slug}/play`;
  const hits = countHits(sheet);
  /** "내가 낸 문제예요"를 누르기 전의 기록. 잘못 눌렀을 때 되돌린다. */
  const [before, setBefore] = useState<{ device: string | null; saved: string | null } | null>(null);

  // 받은 채점표를 처음 열면 보관함에 남긴다.
  const isNew = role === "owner" && !device.sheets.includes(code);
  const keep = useEffectEvent(() => {
    remember(item.slug, "sheets", code);
    addSaved({ slug: item.slug, key: resultKey, byFriend: true });
  });
  useEffect(() => {
    if (isNew) keep();
  }, [isNew]);

  if (role === "stranger") {
    return (
      <>
        <div className={`${SHEET} p-4`}>
          <p className="mb-3 text-center text-lg leading-[1.45] font-bold text-balance">
            친구는 내 답을 몇 개나 맞힐까요?
          </p>
          <Link href={play} className={buttonClass("ink")}>
            나도 문제 내기
          </Link>
          <div className="mt-6 text-center">
            <p className="mb-2 leading-[1.45] font-bold text-balance">친구가 내 답을 맞히고 보내 준 채점표인가요?</p>
            <button
              type="button"
              onClick={() => {
                onMove();
                setBefore({ device: readDevice(item.slug), saved: readSaved() });
                remember(item.slug, "quizzes", encodeQuiz(sheet.quiz, item.version));
              }}
              className={buttonClass("key")}
            >
              내가 낸 문제예요
            </button>
          </div>
        </div>
        <Marks item={item} sheet={sheet} role={role} />
      </>
    );
  }

  return (
    <>
      <div className={`${SHEET} p-4`}>
        {sheet.back !== undefined && <Duel mine={guesser ? hits : sheet.back} friend={guesser ? sheet.back : hits} />}
        {guesser ? (
          <>
            <ShareActions
              key={code}
              slug={item.slug}
              card={{ ...card, label: hitLabel(hits, role) }}
              shareUrl={sheetPath(item.slug, results, sheet, item.version)}
              shareText={sheetMessage(sheet)}
              label="채점표 보내 주기"
              fileName={`${item.slug}-${resultKey}`}
              // 스토리에 채점표 링크를 걸면 친구가 고른 답까지 모두에게 보인다.
              storyHint={false}
            />
            {sheet.mine ? (
              sheet.back === undefined && (
                <p className="mt-3 text-center leading-[1.5] text-balance text-muted">내 답도 같이 담았어요. 친구가 바로 이어서 맞힐 수 있어요.</p>
              )
            ) : (
              <AddMine item={item} results={results} sheet={sheet} onMove={onMove} />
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
        {before && (
          <p className="mt-2 text-center">
            <button
              type="button"
              onClick={() => {
                onMove();
                restoreDevice(item.slug, before.device);
                restoreSaved(before.saved);
                setBefore(null);
              }}
              className={LINK}
            >
              내가 낸 문제가 아니에요
            </button>
          </p>
        )}
      </div>
      <Marks item={item} sheet={sheet} role={role} />
    </>
  );
}

const LABELS: Record<Role, [answer: string, guess: string]> = {
  guesser: ["친구 답", "내 추측"],
  owner: ["내 답", "친구 추측"],
  stranger: ["문제 낸 사람", "맞힌 사람"],
};

/** 서로 한 번씩 맞힌 점수 */
function Duel({ mine, friend }: { mine: number; friend: number }) {
  return (
    <section className="mb-4">
      <h2 className="font-title text-[1.375rem]">
        {mine === friend ? "서로 똑같이 알고 있네요" : mine > friend ? "내가 친구를 더 잘 아네요" : "친구가 나를 더 잘 아네요"}
      </h2>
      <dl className="mt-3 flex flex-wrap gap-2">
        {[
          ["me", "내가 맞힌 개수", mine],
          ["friend", "친구가 맞힌 개수", friend],
        ].map(([who, label, score]) => (
          <div key={who} className={`flex min-w-0 flex-[1_1_6rem] flex-col rounded-xl px-3 py-2.5 ${who === "me" ? "bg-hi-soft" : "bg-desk"}`}>
            <dt className="text-sm font-bold text-muted">{label}</dt>
            <dd className="font-title text-[2rem] tabular-nums">{score}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** 문항별 채점 */
function Marks({ item, sheet, role }: { item: PickData; sheet: Sheet; role: Role }) {
  const [answerer, guessLabel] = LABELS[role];
  return (
    <Section title="채점표">
      <ol className={`${SHEET} divide-y divide-line px-4`}>
        {item.questions.map((question, i) => {
          const [answer, guess] = [sheet.quiz.picks[i], sheet.guesses[i]];
          const hit = answer === guess;
          const say = (side: Side) => (side === 0 ? question.a : question.b);
          return (
            <li key={question.text} className="py-3.5 leading-[1.45]">
              <div className="flex items-start justify-between gap-3">
                <p className="text-muted">{question.text}</p>
                <span className={`flex-none text-sm font-extrabold ${hit ? "" : "text-muted"}`}>{hit ? <span className="highlight">맞음</span> : "틀림"}</span>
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
    </Section>
  );
}

/** 맞히면서 자기 답을 건너뛴 사람이 채점표에서 한 번에 넣는 자리. 안 넣어도 보낼 수 있다. */
function AddMine({ item, results, sheet, onMove }: { item: PickData; results: Stages; sheet: Sheet; onMove: () => void }) {
  const router = useRouter();
  const device = useDevice(item.slug);
  const [open, setOpen] = useState(false);
  const [picks, setPicks] = useState<(Side | undefined)[]>([]);

  function pick(index: number, side: Side) {
    const next = Array.from({ length: QUESTIONS }, (_, i) => (i === index ? side : picks[i]));
    setPicks(next);
    if (next.includes(undefined)) return;
    onMove();
    const mine = makeQuiz(next as Side[], device, item.version);
    const added = makeSheet({ quiz: sheet.quiz, code: "", here: false }, sheet.guesses, mine);
    remember(item.slug, "quizzes", encodeQuiz(mine, item.version));
    remember(item.slug, "sheets", encodeSheet(added, item.version));
    router.replace(sheetPath(item.slug, results, added, item.version), { scroll: false });
  }

  return (
    <div className="mt-4 border-t border-line pt-4">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={buttonClass("key")}>
        내 답도 넣어서 보내기
      </button>
      <p className="mt-2.5 text-center text-sm leading-normal text-balance text-muted">5번만 고르면 친구가 바로 이어서 맞힐 수 있어요.</p>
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
                  className={`${buttonClass("key", "sm")} w-full px-2! aria-pressed:bg-hi!`}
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
