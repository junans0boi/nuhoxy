"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { buttonClass } from "@/components/ui";
import { track } from "@/lib/analytics/track";
import { BIRTH_LENGTH, birthDigits, birthLabel, birthProblem } from "@/lib/fortune/birth";
import { drawFortune } from "@/lib/fortune/draw";
import { claimLines, type LineCounts, saveLines } from "@/lib/fortune/lines";
import { addSaved } from "@/lib/play/saved";

export interface FortuneFormProps {
  slug: string;
  /** 운세의 해 */
  year: number;
  /** 총운 key. 콘텐츠에 적힌 순서 그대로 */
  resultKeys: readonly string[];
  lines: LineCounts;
}

/**
 * 생년월일 8자리를 받아 바로 결과로 보낸다.
 * 입력값은 이 화면 안에서만 쓴다: name이 없어 주소에 붙지 않고, autoComplete를 꺼 브라우저가 기억하지 않고,
 * 저장소와 측정에는 결과 번호와 콘텐츠 이름만 간다.
 */
export function BirthForm({
  slug,
  year,
  resultKeys,
  lines,
  friend = false,
  currentKey,
  onSame,
}: FortuneFormProps & {
  /** 친구 생일을 넣는 칸. 나온 결과를 내 보관함에 넣지 않는다. */
  friend?: boolean;
  /** 지금 보고 있는 총운. 같은 총운이 또 나오면 화면을 옮기지 않고 onSame을 부른다. */
  currentKey?: string;
  onSame?: () => void;
}) {
  const router = useRouter();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const started = useRef(false);
  const [ready, setReady] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  function start() {
    if (started.current) return;
    started.current = true;
    track("start", slug);
    // 미리 받아 두면 바로 넘어가고, 그 사이 연결이 끊겨도 결과가 나온다.
    resultKeys.forEach((key) => router.prefetch(`/t/${slug}/r/${key}`));
  }

  function onInput(event: React.InputEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    const field = event.currentTarget;
    const digits = birthDigits(field.value);
    if (digits !== field.value) field.value = digits;
    if (digits) start();
    setProblem(null);
    setReady(digits.length === BIRTH_LENGTH && birthProblem(digits) === null ? digits : null);
  }

  function onSubmit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const field = input.current;
    if (!field) return;
    const digits = birthDigits(field.value);
    const found = birthProblem(digits);
    if (found) {
      setProblem(found);
      field.focus();
      // 8자리를 다 적고 틀렸으면 지우지 않고 바로 다시 적게 한다.
      if (digits.length === BIRTH_LENGTH) field.select();
      return;
    }

    start();
    const draw = drawFortune(year, digits, { total: resultKeys.length, ...lines });
    const key = resultKeys[draw.total];
    field.value = "";
    setReady(null);
    started.current = false;
    saveLines(slug, key, draw, friend);
    if (!friend) addSaved({ slug, key });
    track("complete", slug);
    // 이 탭의 결과라는 표시(claimLines)는 결과 화면이 열릴 때 FortuneLines가 한다.
    if (key !== currentKey) return router.push(`/t/${slug}/r/${key}`);
    claimLines(slug, key);
    onSame?.();
  }

  return (
    <form onSubmit={onSubmit} noValidate autoComplete="off" className="text-left">
      <label htmlFor={id} className="block font-bold">
        {friend ? "친구 생년월일 8자리" : "생년월일 8자리"}
      </label>
      <input
        ref={input}
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        placeholder="예: 20030514"
        aria-invalid={problem !== null}
        aria-describedby={`${id}-privacy ${id}-problem`}
        onInput={onInput}
        className="mt-2 block min-h-14 w-full rounded-[14px] border-[1.5px] border-muted bg-paper px-4 text-[min(1.375rem,9vw)] font-bold tabular-nums placeholder:text-[min(1.125rem,7vw)] placeholder:font-medium placeholder:text-muted aria-invalid:border-spicy"
      />
      <p id={`${id}-problem`} role="alert" className="mt-2 leading-[1.45] font-bold text-spicy-ink empty:mt-0">
        {problem}
      </p>
      <p id={`${id}-privacy`} className="mt-2 text-sm font-semibold text-muted">
        이 기기 밖으로 나가지 않아요
      </p>
      <button type="submit" className={`${buttonClass("ink")} mt-3`}>
        {ready ? `${birthLabel(ready)} 운세 보기` : `${year}년 운세 보기`}
      </button>
    </form>
  );
}
