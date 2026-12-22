/** 트리 화면 공통 모양. 트리 화면에는 광고와 외부 요청이 없다(D14). */

import { EmojiTile } from "@/components/EmojiTile";
import { FIELD } from "@/components/ui";

/** 시즌 색. 홈 트리 알림 줄과 같은 짙은 초록을 이모지 칸에만 옅게 쓴다. */
export const TREE_COLOR = "#0F5C3E";

export const INPUT = `mt-2 ${FIELD}`;
/** 흰 바탕 + 1px 선 패널(시안 상세 패널) */
export const PANEL = "rounded-2xl border border-border bg-bg p-5";
/** 패널 제목 */
export const PANEL_TITLE = "text-base leading-[1.45] font-extrabold";
/** 패널·목록의 보조 설명 */
export const HINT = "text-sm leading-[1.6] text-text-muted";
/** 글자 링크(문서를 새로 여는 트리 링크 등) */
export const TEXT_LINK =
  "inline-flex min-h-11 items-center rounded font-bold underline underline-offset-4 transition-colors duration-[120ms] hover:text-text-muted";

/** 본문 폭 640px 한 단. 문항 화면과 같은 폭이다. */
export function TreeShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto min-h-[70dvh] max-w-[640px] animate-fade px-5 pt-8 pb-12 [word-break:keep-all] [overflow-wrap:anywhere] lg:px-0 lg:pt-12">
      {children}
    </main>
  );
}

/** 트리 이모지 칸 */
export function TreeTile({ size = 56, className }: { size?: number; className?: string }) {
  return <EmojiTile emoji="🎄" color={TREE_COLOR} size={size} className={className} />;
}

export function ErrorText({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="mt-3 text-sm font-bold text-danger">
      {children}
    </p>
  );
}

/** 트리를 못 여는 상태(없음, 삭제됨, 연결 실패) */
export function Notice({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <TreeShell>
      <TreeTile />
      <h1 className="mt-5 text-2xl leading-[1.35] font-extrabold tracking-[-0.02em]">{title}</h1>
      <div className="mt-3 leading-[1.7] text-text-muted">{children}</div>
    </TreeShell>
  );
}

/** 편지 한 줄. 장식 이모지 칸 + 닉네임 + 본문. 줄 사이에 1px 선이 들어가는 목록(LETTER_LIST) 안에 둔다. */
export function LetterRow({
  emoji,
  nickname,
  body,
  aside,
  children,
}: {
  emoji: string;
  nickname: string;
  body: string;
  /** 닉네임 오른쪽(신고 등) */
  aside?: React.ReactNode;
  /** 본문 아래(수정·삭제 등) */
  children?: React.ReactNode;
}) {
  return (
    <li className="grid grid-cols-[44px_minmax(0,1fr)] gap-x-3.5 py-4">
      <EmojiTile emoji={emoji} size={44} />
      <div className="min-w-0">
        <div className="flex min-h-11 items-center justify-between gap-2">
          <p className="font-bold">{nickname}</p>
          {aside}
        </div>
        <p className="leading-[1.7] whitespace-pre-wrap">{body}</p>
        {children}
      </div>
    </li>
  );
}

/** 편지 목록: 줄 사이 1px 선, 위아래 선 */
export const LETTER_LIST = "divide-y divide-border border-y border-border";
