"use client";

import { Face } from "@/components/Face";
import { Peek } from "@/components/play/Peek";
import { PlayFrame } from "@/components/play/PlayFrame";
import type { PlayState } from "@/components/play/usePlay";
import { QuestionBubble, Tak } from "@/components/play/QuestionBubble";
import { CHOICE, PICKED, useQuestion } from "@/components/play/useQuestion";
import type { ColorKey, Face as FaceSpec } from "@/lib/content/types";
import { startledFace } from "@/lib/face";
import { keepQuotes } from "@/lib/design/text";

/** 한 화면에 한 문항, 보기를 누르면 바로 다음. level과 type이 같이 쓴다. 상태는 usePlay가 갖는다. */
export function ChoicePlayer({
  slug,
  color,
  face,
  questions,
  play,
}: {
  slug: string;
  color: ColorKey;
  face: FaceSpec;
  questions: readonly { text: string; choices: readonly { text: string }[] }[];
  play: PlayState;
}) {
  const { index, total, selected, choose, back, peeking, skipPeek } = play;
  const question = questions[index];
  const { heading, onKeyDown } = useQuestion(play);

  return (
    <PlayFrame slug={slug} color={color} index={index} total={total} onBack={back}>
      <div onKeyDown={onKeyDown}>
        {/* 고르는 순간 얼굴이 눈을 크게 뜬다. */}
        <QuestionBubble face={<Face face={selected === undefined ? face : startledFace(face)} className="w-full" />}>
          <h1 ref={heading} tabIndex={-1} className="font-title min-h-[2.4em] text-[1.625rem]">
            {keepQuotes(question.text)}
          </h1>
        </QuestionBubble>
        <ol className="flex flex-col gap-2.5">
          {question.choices.map((choice, i) => (
            // 문항이 바뀌면 버튼을 새로 만들어 앞 문항의 눌린 모양이 남지 않게 한다.
            <li key={`${index}-${i}`}>
              <button
                type="button"
                aria-pressed={selected === i}
                onClick={(event) => choose(i, event.timeStamp)}
                className={`${CHOICE} ${PICKED} relative bg-paper`}
              >
                {choice.text}
                {selected === i && <Tak />}
              </button>
            </li>
          ))}
        </ol>
      </div>
      {peeking && <Peek color={color} face={face} onSkip={skipPeek} />}
    </PlayFrame>
  );
}
