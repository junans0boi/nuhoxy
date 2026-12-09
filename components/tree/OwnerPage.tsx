"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { SECONDARY_BUTTON } from "@/components/CopyButton";
import { ShareActions } from "@/components/ShareActions";
import { LetterLinkShare, LinkBox } from "@/components/tree/LinkShare";
import { ErrorText, Notice, PANEL, TreeShell } from "@/components/tree/ui";
import { errorMessage, isRetryable, treeFetch } from "@/lib/tree/client";
import { type Letter, ornamentEmoji, type OwnerTree } from "@/lib/tree/shared";

function subscribeHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

/** 주소 조각 #k=… 의 비공개 키. 조각은 서버로 전송되지 않는다(D13). 서버에서 그릴 때는 null */
function useOwnerKey(): string | null {
  return useSyncExternalStore(
    subscribeHash,
    () => /^#k=([\w-]+)/.exec(window.location.hash)?.[1] ?? "",
    () => null,
  );
}

function LetterItem({ letter, onReport }: { letter: Letter; onReport: (id: string) => Promise<void> }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function report() {
    setBusy(true);
    setError("");
    try {
      await onReport(letter.id);
    } catch (caught) {
      setError(errorMessage(caught));
      setBusy(false);
    }
  }

  return (
    <li className={PANEL}>
      <div className="flex min-h-11 items-start justify-between gap-2">
        <p className="pt-2 font-bold">
          <span aria-hidden="true">{ornamentEmoji(letter.ornament)} </span>
          {letter.nickname}
        </p>
        {!confirming && (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="-mr-2 min-h-11 min-w-11 shrink-0 px-2 text-sm text-text-muted underline"
          >
            신고
          </button>
        )}
      </div>
      <p className="mt-1 whitespace-pre-wrap">{letter.body}</p>
      {confirming && (
        <div className="mt-3">
          <p className="text-sm text-text-muted">
            신고하면 바로 숨겨지고 되돌릴 수 없어요. 운영자가 이 편지의 내용을 확인해요.
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button type="button" onClick={report} disabled={busy} className={`${SECONDARY_BUTTON} text-danger`}>
              신고하고 숨기기
            </button>
            <button type="button" onClick={() => setConfirming(false)} className={SECONDARY_BUTTON}>
              취소
            </button>
          </div>
        </div>
      )}
      {error && <ErrorText>{error}</ErrorText>}
    </li>
  );
}

interface Failure {
  message: string;
  retry: boolean;
}

const NEED_LINK = "트리를 만들 때 받은 비공개 링크로 들어와 주세요. 링크 끝의 #k=… 부분까지 모두 있어야 열려요.";

/** 트리 주인 화면. 공개 전에는 서버가 편지 수만 준다. */
export function OwnerPage({ treeId }: { treeId: string }) {
  const key = useOwnerKey();
  const [result, setResult] = useState<{ key: string; tree?: OwnerTree; failure?: Failure } | null>(null);

  const load = useCallback(() => {
    if (!key) return Promise.resolve();
    return treeFetch<OwnerTree>(`/api/tree/${treeId}/own`, { key }).then(
      (tree) => setResult({ key, tree }),
      // 이미 보이는 내용은 잠깐의 연결 실패로 지우지 않는다.
      (error) => {
        const failure = { message: errorMessage(error), retry: isRetryable(error) };
        setResult((old) => (old?.key === key && old.tree ? old : { key, failure }));
      },
    );
  }, [treeId, key]);

  useEffect(() => {
    load();
  }, [load]);

  const current = result && result.key === key ? result : null;
  const tree = current?.tree;
  const opensInMs = tree && !tree.revealed ? tree.opensInMs : null;

  // 화면을 켜 둔 채 자정을 맞거나 다시 돌아왔을 때 새로 확인한다.
  useEffect(() => {
    if (opensInMs === null) return;
    const timer = window.setTimeout(load, Math.min(opensInMs + 1000, 2_000_000_000));
    const onVisible = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [opensInMs, load]);

  if (key === "") return <Notice title="비공개 링크가 필요해요">{NEED_LINK}</Notice>;

  if (!tree) {
    return current?.failure ? (
      <Notice title="트리를 열 수 없어요">
        <p>{current.failure.message}</p>
        <p className="mt-2 text-sm">{NEED_LINK}</p>
        {current.failure.retry && (
          <button type="button" onClick={load} className={`${SECONDARY_BUTTON} mt-4`}>
            다시 시도
          </button>
        )}
      </Notice>
    ) : (
      <Notice title="트리를 불러오는 중…" />
    );
  }

  const ownLink = (
    <section className={`${PANEL} mt-4`}>
      <h2 className="mb-1 font-bold">내 비공개 링크</h2>
      <p className="mb-3 text-sm text-text-muted">잃어버리면 되찾을 수 없어요. 다른 사람에게 보내지 마세요.</p>
      <LinkBox label="비공개 열람 링크" path={`/tree/${treeId}/own#k=${key}`} copyLabel="비공개 링크 복사" />
    </section>
  );

  if (!tree.revealed) {
    return (
      <TreeShell>
        <p className="text-sm text-text-muted">{tree.ownerNickname}님의 트리</p>
        <p className="mt-6 text-6xl" aria-hidden="true">
          🎄
        </p>
        {tree.count === 0 ? (
          <h1 className="mt-4 text-3xl font-extrabold">아직 도착한 편지가 없어요</h1>
        ) : (
          <h1 className="mt-4 text-4xl font-extrabold">
            편지 <span className="text-accent">{tree.count}</span>통 도착
          </h1>
        )}
        <p className="mt-2 text-xl font-bold">12월 25일 0시에 공개돼요</p>
        {tree.count === 0 && <p className="mt-2 text-text-muted">그 전에 친구들에게 편지 링크를 보내 보세요.</p>}
        <button type="button" onClick={load} className={`${SECONDARY_BUTTON} mt-6`}>
          새로 확인
        </button>

        <section className={`${PANEL} mt-8`}>
          <h2 className="mb-3 font-bold">친구에게 편지 링크 보내기</h2>
          <LetterLinkShare treeId={treeId} />
        </section>
        {ownLink}
      </TreeShell>
    );
  }

  async function report(letterId: string) {
    await treeFetch(`/api/tree/${treeId}/letters/${letterId}/report`, { method: "POST", key: key ?? "" });
    await load();
  }

  return (
    <TreeShell>
      <p className="text-sm text-text-muted">{tree.ownerNickname}님의 트리</p>
      {tree.count === 0 ? (
        <h1 className="mt-2 text-3xl font-extrabold">열어 볼 편지가 없어요</h1>
      ) : (
        <h1 className="mt-2 text-3xl font-extrabold">
          편지 <span className="text-accent">{tree.count}</span>통이 열렸어요
        </h1>
      )}
      <p className="mt-2 text-sm text-text-muted">2027년 1월 31일에 삭제돼요. 간직하고 싶으면 미리 옮겨 두세요.</p>

      {tree.count > 0 && (
        <>
          <ul className="mt-6 flex flex-col gap-3">
            {tree.letters.map((letter) => (
              <LetterItem key={letter.id} letter={letter} onReport={report} />
            ))}
          </ul>

          <section className="mt-10">
            <h2 className="text-lg font-bold">내 트리 카드</h2>
            <p className="mt-1 mb-3 text-sm text-text-muted">편지 내용 없이 개수와 장식만 담겨요.</p>
            {/* 공유 주소에는 비공개 링크나 트리 id를 넣지 않는다. */}
            <ShareActions
              slug="tree"
              shareUrl="/"
              shareText="내 크리스마스 트리에 편지가 도착했어 🎄"
              fileName="nuhoxy-tree"
              card={{
                eyebrow: "내 트리 카드",
                title: `편지 ${tree.count}통 도착`,
                ornaments: tree.letters.map((letter) => ornamentEmoji(letter.ornament)),
              }}
            />
          </section>
        </>
      )}
      {ownLink}
    </TreeShell>
  );
}
