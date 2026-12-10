"use client";

import { useCallback, useEffect, useState } from "react";
import { SECONDARY_BUTTON } from "@/components/ui";
import { LetterForm } from "@/components/tree/LetterForm";
import { ErrorText, Notice, PANEL, TreeShell } from "@/components/tree/ui";
import { track } from "@/lib/analytics/track";
import {
  errorMessage,
  isRetryable,
  loadSavedLetters,
  type SavedLetter,
  storeSavedLetters,
  TreeError,
  treeFetch,
} from "@/lib/tree/client";
import { type Letter, type LetterInput, LETTERS_PER_TREE, ornamentEmoji, type PublicTree } from "@/lib/tree/shared";

type MyLetter = Letter & SavedLetter;

/** 이 브라우저에 토큰이 있는 편지를 불러온다. 지워진 편지의 토큰은 버린다. */
async function fetchMyLetters(treeId: string): Promise<MyLetter[]> {
  const saved = loadSavedLetters(treeId);
  const gone = new Set<string>();
  const letters = await Promise.all(
    saved.map(async (item) => {
      try {
        const letter = await treeFetch<Letter>(`/api/tree/${treeId}/letters/${item.letterId}`, { token: item.token });
        return { ...letter, ...item };
      } catch (error) {
        if (error instanceof TreeError && (error.status === 404 || error.status === 410)) gone.add(item.letterId);
        return null;
      }
    }),
  );
  if (gone.size > 0) {
    storeSavedLetters(treeId, loadSavedLetters(treeId).filter((item) => !gone.has(item.letterId)));
  }
  return letters.filter((letter) => letter !== null);
}

function MyLetterItem({
  treeId,
  letter,
  closed,
  onChanged,
}: {
  treeId: string;
  letter: MyLetter;
  closed: boolean;
  onChanged: () => Promise<void>;
}) {
  const [mode, setMode] = useState<"view" | "edit" | "confirm">("view");
  const [error, setError] = useState("");
  const path = `/api/tree/${treeId}/letters/${letter.letterId}`;

  async function save(next: LetterInput) {
    await treeFetch(path, { method: "PUT", body: next, token: letter.token });
    await onChanged();
    setMode("view");
  }

  async function remove() {
    setError("");
    try {
      await treeFetch(path, { method: "DELETE", token: letter.token });
      storeSavedLetters(treeId, loadSavedLetters(treeId).filter((item) => item.letterId !== letter.letterId));
      await onChanged();
    } catch (caught) {
      setError(errorMessage(caught));
      setMode("view");
    }
  }

  if (mode === "edit") {
    return (
      <li className={PANEL}>
        <LetterForm initial={letter} submitLabel="수정 저장" onSubmit={save} onCancel={() => setMode("view")} />
      </li>
    );
  }

  return (
    <li className={PANEL}>
      <p className="font-bold">
        <span aria-hidden="true">{ornamentEmoji(letter.ornament)} </span>
        {letter.nickname}
      </p>
      <p className="mt-2 text-sm whitespace-pre-wrap text-text-muted">{letter.body}</p>
      {!closed &&
        (mode === "confirm" ? (
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" onClick={remove} className={`${SECONDARY_BUTTON} text-danger`}>
              정말 삭제
            </button>
            <button type="button" onClick={() => setMode("view")} className={SECONDARY_BUTTON}>
              취소
            </button>
          </div>
        ) : (
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setMode("edit")} className={SECONDARY_BUTTON}>
              수정
            </button>
            <button type="button" onClick={() => setMode("confirm")} className={SECONDARY_BUTTON}>
              삭제
            </button>
          </div>
        ))}
      {error && <ErrorText>{error}</ErrorText>}
    </li>
  );
}

/** 편지를 다는 화면. 다른 사람의 편지는 불러오지 않는다. */
export function LetterPage({ treeId }: { treeId: string }) {
  const [tree, setTree] = useState<PublicTree | null>(null);
  const [mine, setMine] = useState<MyLetter[]>([]);
  const [failure, setFailure] = useState<{ message: string; retry: boolean } | null>(null);
  const [notice, setNotice] = useState("");
  const [formKey, setFormKey] = useState(0);

  const load = useCallback(
    () =>
      Promise.all([treeFetch<PublicTree>(`/api/tree/${treeId}`), fetchMyLetters(treeId)]).then(
        ([info, letters]) => {
          setTree(info);
          setMine(letters);
          setFailure(null);
        },
        (error) => setFailure({ message: errorMessage(error), retry: isRetryable(error) }),
      ),
    [treeId],
  );

  useEffect(() => {
    load();
  }, [load]);

  if (!tree) {
    return failure ? (
      <Notice title="트리를 열 수 없어요">
        <p>{failure.message}</p>
        {failure.retry && (
          <button type="button" onClick={load} className={`${SECONDARY_BUTTON} mt-4`}>
            다시 시도
          </button>
        )}
      </Notice>
    ) : (
      <Notice title="트리를 불러오는 중…" />
    );
  }

  async function write(letter: LetterInput) {
    const created = await treeFetch<SavedLetter>(`/api/tree/${treeId}/letters`, { method: "POST", body: letter });
    const stored = storeSavedLetters(treeId, [...loadSavedLetters(treeId), created]);
    track("complete", "tree");
    setNotice(
      stored
        ? "편지를 트리에 달았어요. 12월 25일 0시 전까지는 이 브라우저에서 고치거나 지울 수 있어요."
        : "편지를 트리에 달았어요. 이 브라우저는 저장이 막혀 있어 나중에 고칠 수 없어요.",
    );
    setFormKey((value) => value + 1);
    await load();
    window.scrollTo(0, 0);
  }

  return (
    <TreeShell>
      <p className="text-5xl" aria-hidden="true">
        🎄
      </p>
      <h1 className="mt-4 text-2xl font-extrabold">{tree.ownerNickname}님의 트리</h1>
      <p className="mt-2 text-text-muted">
        {tree.closed
          ? `편지는 ${tree.ownerNickname}님만 열어 볼 수 있어요.`
          : `${tree.ownerNickname}님에게 편지를 남겨 주세요. 편지는 12월 25일 0시에 열리고, 트리 주인만 볼 수 있어요.`}
      </p>

      {notice && (
        <div role="status" className={`${PANEL} mt-4 border-border-strong!`}>
          <p className="font-bold">{notice}</p>
          {/* 광고 스크립트가 남지 않도록 문서를 새로 여는 링크를 쓴다. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/tree" className="mt-2 inline-flex min-h-11 items-center font-bold underline underline-offset-4">
            나도 트리 만들고 편지 받기
          </a>
        </div>
      )}

      <div className="mt-6">
        {tree.closed ? (
          <p className="font-bold">12월 25일 0시에 편지 쓰기가 끝났어요.</p>
        ) : tree.full ? (
          <p className="font-bold">트리가 편지로 가득 찼어요. 한 트리에는 {LETTERS_PER_TREE}통까지 달 수 있어요.</p>
        ) : (
          <LetterForm key={formKey} submitLabel="트리에 달기" onSubmit={write} />
        )}
      </div>

      {mine.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 text-lg font-bold">내가 단 편지</h2>
          <ul className="flex flex-col gap-3">
            {mine.map((letter) => (
              <MyLetterItem key={letter.letterId} treeId={treeId} letter={letter} closed={tree.closed} onChanged={load} />
            ))}
          </ul>
        </section>
      )}

      {/* 마감 뒤에는 /tree에서도 만들 수 없으므로 링크를 두지 않는다. */}
      {!tree.closed && (
        <p className="mt-10 text-center">
          {/* 광고 스크립트가 남지 않도록 문서를 새로 여는 링크를 쓴다. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/tree" className="inline-flex min-h-11 items-center font-bold underline underline-offset-4">
            나도 트리 만들기
          </a>
        </p>
      )}
    </TreeShell>
  );
}
