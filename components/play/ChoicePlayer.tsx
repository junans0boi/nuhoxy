"use client";

import { ChoiceButton } from "@/components/play/Choice";
import { Peek } from "@/components/play/Peek";
import { PlayFrame } from "@/components/play/PlayFrame";
import { QuestionSheet } from "@/components/play/QuestionSheet";
import type { PlayState } from "@/components/play/usePlay";
import { useQuestion } from "@/components/play/useQuestion";
import { keepQuotes } from "@/lib/design/text";

/** 한 화면에 한 문항, 보기를 누르면 바로 다음. level과 type이 같이 쓴다. 상태는 usePlay가 갖는다. */
export function ChoicePlayer({
  slug,
  label,
  questions,
  play,
}: {
  slug: string;
  /** 질문 위의 작은 글(playLabel) */
  label: string;
  questions: readonly { text: string; choices: readonly { text: string }[] }[];
  play: PlayState;
}) {
  const { index, total, selected, choose, back, peeking, skipPeek } = play;
  const question = questions[index];
  const { heading, onKeyDown } = useQuestion(play);

  return (
    <PlayFrame slug={slug} index={index} total={total} onBack={back}>
      <div onKeyDown={onKeyDown}>
        <QuestionSheet label={label} mark="정답 없음">
          <h1 ref={heading} tabIndex={-1} className="font-title min-h-[2.6em] text-[1.75rem] leading-[1.3]">
            {keepQuotes(question.text)}
          </h1>
        </QuestionSheet>
        <p aria-hidden="true" className="mt-6 mb-3 flex flex-wrap items-baseline justify-between gap-x-3 px-1">
          <span className="text-lg font-extrabold tracking-[-0.04em]">네 대답은?</span>
          <span className="text-[0.8125rem] font-bold text-muted">{index + 1 < total ? "고르면 바로 다음 질문" : "고르면 바로 결과"}</span>
        </p>
        <ol className="flex flex-col gap-3">
          {question.choices.map((choice, i) => (
            // 문항이 바뀌면 버튼을 새로 만들어 앞 문항의 눌린 모양이 남지 않게 한다.
            <li key={`${index}-${i}`}>
              <ChoiceButton at={i} selected={selected === i} onChoose={(timeStamp) => choose(i, timeStamp)}>
                {choice.text}
              </ChoiceButton>
            </li>
          ))}
        </ol>
      </div>
      {peeking && <Peek onSkip={skipPeek} />}
    </PlayFrame>
  );
}
