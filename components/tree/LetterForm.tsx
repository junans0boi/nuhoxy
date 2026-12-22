"use client";

import { useState } from "react";
import { EmojiTile } from "@/components/EmojiTile";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/components/ui";
import { ErrorText, INPUT } from "@/components/tree/ui";
import { errorMessage } from "@/lib/tree/client";
import { BODY_MAX, charCount, type LetterInput, NICKNAME_MAX, ORNAMENTS } from "@/lib/tree/shared";

const EMPTY: LetterInput = { nickname: "", body: "", ornament: "star" };

function Counter({ length, max, hint }: { length: number; max: number; hint?: string }) {
  return (
    <p className="mt-1.5 flex justify-between gap-2 text-[13px] leading-[1.5] text-text-muted">
      <span>{hint}</span>
      <span className={`shrink-0 tabular-nums ${length > max ? "font-bold text-danger" : ""}`}>
        {length}/{max}
      </span>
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
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div>
        <label className="block font-bold">
          보내는 사람 닉네임
          <input
            value={letter.nickname}
            onChange={(event) => setLetter({ ...letter, nickname: event.target.value })}
            placeholder="트리 주인이 알아볼 이름"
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
            placeholder="하고 싶은 말을 적어 주세요"
            className={`${INPUT} resize-y`}
          />
        </label>
        {/* 개인정보처리방침과 같은 안내. 입력하는 동안에도 보이도록 placeholder가 아닌 곳에 둔다. */}
        <Counter length={body} max={BODY_MAX} hint="민감한 개인정보는 적지 마세요." />
      </div>

      <fieldset>
        <legend className="font-bold">트리에 달 장식</legend>
        <div className="mt-2 grid grid-cols-5 gap-2">
          {ORNAMENTS.map((item) => (
            <label
              key={item.id}
              className="flex min-h-[88px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-border bg-bg py-2.5 transition-colors duration-[120ms] hover:border-border-strong hover:bg-surface has-checked:border-text-primary has-checked:ring-1 has-checked:ring-text-primary has-checked:hover:bg-bg has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-text-primary"
            >
              <input
                type="radio"
                name="ornament"
                value={item.id}
                checked={letter.ornament === item.id}
                onChange={() => setLetter({ ...letter, ornament: item.id })}
                className="peer sr-only"
              />
              <EmojiTile emoji={item.emoji} size={40} />
              <span className="text-[13px] font-semibold text-text-muted peer-checked:font-bold peer-checked:text-text-primary">
                {item.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-2">
        <button type="submit" disabled={busy || !valid} className={PRIMARY_BUTTON}>
          {busy ? "저장 중…" : submitLabel}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className={SECONDARY_BUTTON}>
            취소
          </button>
        )}
      </div>
      {error && <ErrorText>{error}</ErrorText>}
    </form>
  );
}
