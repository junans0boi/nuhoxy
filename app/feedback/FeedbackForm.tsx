"use client";

import Link from "next/link";
import { useId, useRef, useState, useSyncExternalStore } from "react";
import { Stamp } from "@/components/case/Stamp";
import { buttonClass, COLUMN, SHEET, TEXT_BUTTON } from "@/components/ui";
import {
  cleanFeedback,
  FEEDBACK_KINDS,
  FEEDBACK_MAX,
  type FeedbackKind,
  feedbackLength,
  feedbackTextProblem,
  HONEYPOT,
} from "@/lib/feedback";
import { lookUp } from "@/lib/play/saved";

const subscribeNever = () => () => {};
/** 서버와 첫 그림에서는 null. 테스트 이름은 브라우저에서 붙는다. */
const useFrom = () =>
  useSyncExternalStore(subscribeNever, () => new URLSearchParams(window.location.search).get("from"), () => null);

/** 종류 하나. 진짜 라디오 버튼을 숨기고 키 버튼으로 그린다. 고르면 형광으로 칠해지며 눌린다. */
const KIND =
  "flex min-h-12 cursor-pointer items-center rounded-xl border-2 border-ink bg-paper px-4 py-1.5 leading-[1.3] font-bold shadow-[0_3px_0_var(--ink)] transition-[background-color,translate,box-shadow] duration-75 hover:bg-desk has-checked:translate-y-[3px] has-checked:bg-hi has-checked:shadow-none has-focus-visible:outline-[3px] has-focus-visible:outline-offset-3 has-focus-visible:outline-ink";

type Status = { state: "idle" | "sending" } | { state: "error"; message: string } | { state: "sent" };

export function FeedbackForm({ titles }: { titles: Record<string, string> }) {
  const from = useFrom();
  const [cleared, setCleared] = useState(false);
  const [kind, setKind] = useState<FeedbackKind | null>(null);
  const [text, setText] = useState("");
  const [status, setStatus] = useState<Status>({ state: "idle" });
  const box = useRef<HTMLTextAreaElement>(null);
  const kinds = useRef<HTMLFieldSetElement>(null);
  const done = useRef<HTMLHeadingElement>(null);
  const id = useId();

  // 지금 보이는 테스트에서 왔을 때만 붙인다. 모르는 값은 조용히 무시한다.
  const slug = !cleared && from && lookUp(titles, from) !== undefined ? from : null;
  const length = feedbackLength(cleanFeedback(text));
  const over = length > FEEDBACK_MAX;

  function clearSlug() {
    setCleared(true);
    window.history.replaceState(null, "", window.location.pathname);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status.state === "sending") return;
    if (!kind) {
      setStatus({ state: "error", message: "어떤 의견인지 골라 주세요." });
      kinds.current?.querySelector("input")?.focus();
      return;
    }
    const problem = feedbackTextProblem(cleanFeedback(text));
    if (problem) {
      setStatus({ state: "error", message: problem });
      box.current?.focus();
      return;
    }
    const honeypot = new FormData(event.currentTarget).get(HONEYPOT) ?? "";

    setStatus({ state: "sending" });
    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, slug: slug ?? "", body: text, [HONEYPOT]: honeypot }),
        referrerPolicy: "no-referrer",
      });
      if (!response.ok) {
        const message = await response.json().then(
          (data: { error?: { message?: string } }) => data.error?.message,
          () => undefined,
        );
        setStatus({ state: "error", message: message ?? "보내지 못했어요. 잠시 후 다시 시도해 주세요." });
        return;
      }
      setStatus({ state: "sent" });
      setKind(null);
      setText("");
      // 화면이 바뀌었음을 화면 읽기 프로그램과 키보드 사용자에게 알린다.
      requestAnimationFrame(() => done.current?.focus());
    } catch {
      setStatus({ state: "error", message: "보내지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요." });
    }
  }

  if (status.state === "sent") {
    return (
      <div className={`${COLUMN} pt-4 pb-12 lg:pt-8`}>
        <div className={`${SHEET} px-4 pt-9 pb-5 text-center sm:px-6`}>
          <Stamp>받았음</Stamp>
          <h1 ref={done} tabIndex={-1} className="font-title mt-5 text-[1.75rem]">
            잘 받았어요!
          </h1>
          <p className="mt-2 mb-7 leading-[1.6] text-muted">고마워요. 운영자가 직접 읽어요. 답장은 못 드리지만 다음 편을 만들 때 참고할게요.</p>
          <div className="flex flex-col gap-2.5">
            <button type="button" onClick={() => setStatus({ state: "idle" })} className={buttonClass("key")}>
              하나 더 보내기
            </button>
            <Link href="/" className={buttonClass("ink")}>
              테스트 고르러 가기
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const error = status.state === "error" ? status.message : null;
  const hintId = `${id}-hint`;
  const countId = `${id}-count`;

  return (
    <div className={`${COLUMN} pt-4 pb-12 lg:pt-8`}>
      <h1 className="font-title px-1 text-[1.75rem] lg:text-[2.25rem]">의견 보내기</h1>
      <p className="mt-1.5 px-1 leading-[1.6] text-muted">해 보고 싶은 테스트, 틀린 곳, 하고 싶은 말 뭐든 좋아요.</p>

      <form onSubmit={submit} noValidate className={`${SHEET} relative mt-4 p-4 pb-5 sm:p-6`}>
        {slug && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-x-3 rounded-xl border border-dashed border-muted py-1 pr-1.5 pl-3.5">
            <p className="min-w-0 py-1.5 leading-[1.4] font-bold">‘{titles[slug]}’에 대한 의견</p>
            <button type="button" onClick={clearSlug} aria-label="테스트 이름 지우기" className={`${TEXT_BUTTON} ml-auto px-2 text-[0.9375rem]`}>
              지우기
            </button>
          </div>
        )}

        <fieldset ref={kinds}>
          <legend className="text-lg font-extrabold">어떤 의견이에요?</legend>
          <div className="mt-3 flex flex-wrap gap-2.5">
            {(Object.entries(FEEDBACK_KINDS) as [FeedbackKind, string][]).map(([value, label]) => (
              <label key={value} className={KIND}>
                <input
                  type="radio"
                  name="kind"
                  value={value}
                  checked={kind === value}
                  onChange={() => setKind(value)}
                  className="sr-only"
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>

        <label htmlFor={`${id}-body`} className="mt-8 block text-lg font-extrabold">
          하고 싶은 말
        </label>
        <p id={hintId} className="mt-1 leading-[1.5] font-bold">
          이름, 연락처, 학교 같은 건 적지 마세요. 답장은 못 드려요.
        </p>
        <textarea
          ref={box}
          id={`${id}-body`}
          name="body"
          rows={6}
          value={text}
          onChange={(event) => setText(event.target.value)}
          aria-describedby={`${hintId} ${countId}`}
          aria-invalid={over || undefined}
          className="mt-3 block w-full resize-y rounded-xl border-2 border-ink bg-paper px-4 py-3 text-base leading-[1.6] placeholder:text-muted focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-ink"
          placeholder="예) 알바 유형 테스트도 만들어 주세요"
        />
        <p id={countId} className={`mt-1.5 text-right text-sm font-bold ${over ? "text-ink underline decoration-spicy decoration-[3px] underline-offset-4" : "text-muted"}`}>
          <span className="sr-only">글자 수 </span>
          {length}/{FEEDBACK_MAX}
        </p>

        {/* 사람에게는 보이지 않는 빈칸. 채워서 오면 저장하지 않는다. */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label>
            홈페이지
            <input type="text" name={HONEYPOT} tabIndex={-1} autoComplete="off" defaultValue="" />
          </label>
        </div>

        <div role="alert" className="empty:hidden mt-4 rounded-xl bg-spicy-soft px-4 py-3 leading-[1.5] font-bold text-spicy-ink">
          {error}
        </div>

        <button type="submit" disabled={status.state === "sending"} className={`${buttonClass("ink")} mt-5`}>
          {status.state === "sending" ? "보내는 중…" : "보내기"}
        </button>
        <p className="mt-3 text-sm leading-[1.5] text-muted">
          보낸 글은 운영자만 읽어요. 무엇을 저장하는지는{" "}
          <Link href="/privacy" className="font-bold underline underline-offset-4">
            개인정보처리방침
          </Link>
          에 있어요.
        </p>
      </form>
    </div>
  );
}
