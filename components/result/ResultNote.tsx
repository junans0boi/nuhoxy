import { BRAG_HEADING } from "@/lib/card/layout";

/** 색 칸 안의 작은 글 한 덩이. 위에는 작은 제목, 아래에는 굵은 한 줄이 놓인다. */
export const NOTE_HEADING = "text-sm font-extrabold text-muted";

/**
 * 색 칸 위의 흰 쪽지. 저장 이미지의 쪽지와 같은 모양이다(lib/card/layout.ts).
 * @param children 자랑할 점 아래에 이어 붙는 칸. 예: "이 답 때문에 나왔어요"
 */
export function ResultNote({ brag, children }: { brag: string; children?: React.ReactNode }) {
  return (
    <div className="mt-4 mr-1 rounded-[18px] border-[3px] border-ink bg-paper px-4 py-3 text-center leading-[1.45] shadow-[4px_4px_0_var(--ink)]">
      <h2 className={NOTE_HEADING}>{BRAG_HEADING}</h2>
      <p className="font-bold text-balance">{brag}</p>
      {children}
    </div>
  );
}
