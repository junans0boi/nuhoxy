/** 트리 화면 공통 모양. 트리 화면에는 광고와 외부 요청이 없다(D14). */

export const PRIMARY_BUTTON =
  "min-h-14 w-full rounded-lg bg-accent px-4 py-4 text-lg font-extrabold text-bg disabled:opacity-50";
export const INPUT =
  "mt-2 w-full rounded-lg border border-field-border bg-surface p-3 text-base text-text-primary placeholder:text-text-muted";
export const PANEL = "rounded-lg border border-border bg-surface p-4";

export function TreeShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto min-h-[70dvh] max-w-md px-5 py-8 [word-break:keep-all] [overflow-wrap:anywhere]">
      {children}
    </main>
  );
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
      <p className="text-5xl" aria-hidden="true">
        🎄
      </p>
      <h1 className="mt-4 text-2xl font-extrabold">{title}</h1>
      <div className="mt-3 text-text-muted">{children}</div>
    </TreeShell>
  );
}
