/** 보기 한 칸. 테두리 색, 바탕, 그림자는 누르는 것인지에 따라 아래에서 정한다. */
const BOX =
  "flex w-full items-center gap-3 rounded-[14px] border-2 px-3.5 py-2.5 text-left leading-[1.35] font-bold tracking-[-0.02em]";
/** 세로가 넉넉한 화면에서는 칸도 커진다. big은 보기가 둘뿐인 화면에 쓴다. */
const SIZE = {
  normal: "min-h-[clamp(4rem,8.6dvh,4.625rem)] text-[1.0625rem]",
  big: "min-h-[clamp(4.25rem,12dvh,6.5rem)] text-[1.25rem]",
};

/**
 * 누르는 칸. 키 버튼(components/ui.ts)과 같은 2px 테두리와 3px 그림자이고, 고르면 형광펜 색으로 칠해지며 눌린 채로 있다.
 * 다음 문항으로 넘어가기 전(usePlay의 SELECT_DELAY) 안에 보인다. 자리는 그대로라 옆이 밀리지 않는다.
 */
export const CHOICE_KEY =
  "border-2 border-ink bg-paper shadow-[0_3px_0_var(--ink)] transition-[background-color,translate,box-shadow] duration-75 active:translate-y-[3px] active:shadow-none [&:not([aria-pressed=true])]:hover:bg-desk aria-pressed:translate-y-[3px] aria-pressed:bg-hi aria-pressed:shadow-none";

/** 보기 앞의 A, B, C, D. 꾸밈이라 화면 읽기 프로그램은 건너뛴다. 고른 칸에서는 잉크로 채워져 색을 몰라도 구분된다. */
function Letter({ at, filled }: { at: number; filled: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`flex size-[min(2rem,10vw)] flex-none items-center justify-center rounded-lg border-[1.5px] text-[0.9375rem] leading-none font-extrabold ${filled ? "border-ink bg-ink text-paper" : "border-current"}`}
    >
      {String.fromCharCode(65 + at)}
    </span>
  );
}

/** 큰 키 모양의 보기 하나 */
export function ChoiceButton({
  at,
  selected,
  size = "normal",
  onChoose,
  children,
}: {
  /** 몇 번째 보기인가(0부터) */
  at: number;
  /** 고른 보기인가. 누르는 순간 채점하는 시험은 눌린 상태가 없어 비운다. */
  selected?: boolean;
  size?: keyof typeof SIZE;
  onChoose: (timeStamp: number) => void;
  children: string;
}) {
  return (
    <button type="button" aria-pressed={selected} onClick={(event) => onChoose(event.timeStamp)} className={`${BOX} ${SIZE[size]} ${CHOICE_KEY}`}>
      <Letter at={at} filled={selected ?? false} />
      {children}
    </button>
  );
}

/** 채점이 끝난 보기. 더 누를 수 없어 그림자가 없고, 내 답은 형광펜, 정답과 내 답에는 진한 테두리와 표시가 붙는다. */
export function GradedChoice({ at, selected, right, children }: { at: number; selected: boolean; right: boolean; children: string }) {
  const tone = selected ? "border-ink bg-hi" : right ? "border-ink bg-paper" : "border-line text-muted";
  return (
    <div className={`${BOX} ${SIZE.normal} ${tone}`}>
      <Letter at={at} filled={selected} />
      {/* 글자를 키워 자리가 모자라면 표시가 답 아래로 내려간다. */}
      <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
        <span className="min-w-0 flex-1 basis-[7rem]">{children}</span>
        {right ? <Mark right>정답</Mark> : selected && <Mark right={false}>내 답</Mark>}
      </span>
    </div>
  );
}

/** 채점 표시. 색 말고 모양(O, X)과 글자로도 알 수 있게 한다. */
function Mark({ right, children }: { right: boolean; children: string }) {
  return (
    <span className="inline-flex flex-none items-center gap-1.5 text-[0.9375rem] font-extrabold">
      <svg viewBox="0 0 20 20" aria-hidden="true" className="size-[1.15em] fill-none stroke-current stroke-[3.4] [stroke-linecap:round]">
        {right ? <circle cx="10" cy="10" r="7.5" /> : <path d="M4 4l12 12M16 4L4 16" />}
      </svg>
      {children}
    </span>
  );
}
