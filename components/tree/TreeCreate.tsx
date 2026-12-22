"use client";

import { useState } from "react";
import { LetterLinkShare, LinkBox } from "@/components/tree/LinkShare";
import { PRIMARY_BUTTON } from "@/components/ui";
import { ErrorText, HINT, INPUT, PANEL, PANEL_TITLE } from "@/components/tree/ui";
import { track } from "@/lib/analytics/track";
import { errorMessage, treeFetch } from "@/lib/tree/client";
import { charCount, NICKNAME_MAX } from "@/lib/tree/shared";

export function TreeCreate() {
  const [nickname, setNickname] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<{ id: string; key: string } | null>(null);

  const length = charCount(nickname.trim());

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      setCreated(await treeFetch("/api/tree", { method: "POST", body: { nickname } }));
      track("start", "tree");
      window.scrollTo(0, 0);
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  if (created) {
    const ownPath = `/tree/${created.id}/own#k=${created.key}`;
    return (
      <div className="mt-10 flex flex-col gap-3 border-t border-border pt-8">
        <h2 className="mb-1 text-2xl leading-[1.35] font-extrabold tracking-[-0.02em]">트리가 생겼어요 🎄</h2>

        {/* 잃어버리면 되찾을 수 없으므로 검은 선으로 가장 먼저 눈에 띄게 한다. */}
        <section className={`${PANEL} border-text-primary!`}>
          <h3 className={PANEL_TITLE}>1. 내 비공개 링크부터 보관하세요</h3>
          <p className={`${HINT} mt-1.5 mb-4`}>
            편지는 이 링크로만 열 수 있어요. 잃어버리면 되찾을 수 없어요. 메모장이나 나와의 채팅에 붙여 두고,
            다른 사람에게는 보내지 마세요.
          </p>
          <LinkBox label="비공개 열람 링크" path={ownPath} copyLabel="비공개 링크 복사" />
        </section>

        <section className={PANEL}>
          <h3 className={PANEL_TITLE}>2. 친구에게 편지 링크를 보내세요</h3>
          <p className={`${HINT} mt-1.5 mb-4`}>카톡이나 스토리 링크 스티커에 붙여 주세요.</p>
          <LetterLinkShare treeId={created.id} />
        </section>

        {/* 광고 스크립트가 남지 않도록 문서를 새로 여는 링크를 쓴다. */}
        <a href={ownPath} className={`${PRIMARY_BUTTON} mt-3`}>
          내 트리 열기
        </a>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mt-10 border-t border-border pt-8">
      <label className="block font-bold">
        내 닉네임
        <input
          value={nickname}
          onChange={(event) => setNickname(event.target.value)}
          placeholder="친구들이 알아볼 이름"
          autoComplete="off"
          className={INPUT}
        />
      </label>
      <p className={`mt-1.5 text-right text-[13px] tabular-nums ${length > NICKNAME_MAX ? "font-bold text-danger" : "text-text-muted"}`}>
        {length}/{NICKNAME_MAX}
      </p>
      <button
        type="submit"
        disabled={busy || length === 0 || length > NICKNAME_MAX}
        className={`${PRIMARY_BUTTON} mt-3`}
      >
        {busy ? "만드는 중…" : "트리 만들기"}
      </button>
      {error && <ErrorText>{error}</ErrorText>}
    </form>
  );
}
