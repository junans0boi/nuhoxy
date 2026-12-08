"use client";

import { useState } from "react";
import { SECONDARY_BUTTON } from "@/components/CopyButton";
import { ErrorText, INPUT, PRIMARY_BUTTON } from "@/components/tree/ui";
import { errorMessage } from "@/lib/tree/client";
import { BODY_MAX, charCount, type LetterInput, NICKNAME_MAX, ORNAMENTS } from "@/lib/tree/shared";

const EMPTY: LetterInput = { nickname: "", body: "", ornament: "star" };

function Counter({ length, max }: { length: number; max: number }) {
  return (
    <p className={`mt-1 text-right text-xs ${length > max ? "text-danger" : "text-text-muted"}`}>
      {length}/{max}
    </p>
  );
}

/** 새 편지와 수정이 함께 쓴다. 저장에 실패하면 입력한 내용을 그대로 둔다. */
export function LetterForm({
  initial = EMPTY,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial?: LetterInput;
  submitLabel: string;
  onSubmit: (letter: LetterInput) => Promise<void>;
  onCancel?: () => void;
}) {
  const [letter, setLetter] = useState<LetterInput>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const nickname = charCount(letter.nickname.trim());
  const body = charCount(letter.body.trim());
  const valid = nickname > 0 && nickname <= NICKNAME_MAX && body > 0 && body <= BODY_MAX;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy || !valid) return;
    setBusy(true);
    setError("");
    try {
      await onSubmit(letter);
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <div>
        <label className="block font-bold">
          보내는 사람 닉네임
          <input
            value={letter.nickname}
            onChange={(event) => setLetter({ ...letter, nickname: event.target.value })}
            autoComplete="off"
            className={INPUT}
          />
        </label>
        <Counter length={nickname} max={NICKNAME_MAX} />
      </div>

      <div>
        <label className="block font-bold">
          편지
          <textarea
            value={letter.body}
            onChange={(event) => setLetter({ ...letter, body: event.target.value })}
            rows={6}
            placeholder="민감한 개인정보는 적지 마세요."
            className={`${INPUT} resize-y`}
          />
        </label>
        <Counter length={body} max={BODY_MAX} />
      </div>

      <fieldset>
        <legend className="font-bold">트리에 달 장식</legend>
        <div className="mt-2 grid grid-cols-5 gap-2">
          {ORNAMENTS.map((item) => (
            <label
              key={item.id}
              className="flex min-h-16 cursor-pointer flex-col items-center justify-center rounded-lg border border-border bg-surface has-checked:border-accent has-checked:bg-bg has-focus-visible:outline-2 has-focus-visible:outline-accent"
            >
              <input
                type="radio"
                name="ornament"
                value={item.id}
                checked={letter.ornament === item.id}
                onChange={() => setLetter({ ...letter, ornament: item.id })}
                className="sr-only"
              />
              <span className="text-2xl" aria-hidden="true">
                {item.emoji}
              </span>
              <span className="text-xs text-text-muted">{item.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <button type="submit" disabled={busy || !valid} className={PRIMARY_BUTTON}>
        {busy ? "저장 중…" : submitLabel}
      </button>
      {onCancel && (
        <button type="button" onClick={onCancel} className={SECONDARY_BUTTON}>
          취소
        </button>
      )}
      {error && <ErrorText>{error}</ErrorText>}
    </form>
  );
}
