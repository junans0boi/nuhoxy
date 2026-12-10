import { isHexColor, mixWithWhite, RESULT_CARD_MIX } from "@/lib/color";
import { SITE_HOST, SITE_NAME } from "@/lib/site";

/** 결과 카드 너비. PC는 화면 높이에 맞춰 줄고, 모바일은 화면 폭의 74%(최대 300px) */
export const RESULT_CARD_WIDTH = "w-[min(300px,74vw)] lg:w-[min(340px,calc((100dvh-168px)*0.5625),31vw)]";

/**
 * 결과 카드(목업 `.scard`). 저장 이미지(1080×1920)의 미리보기라 비율과 배치를 저장 카드와 맞춘다.
 * 글자 크기는 카드 너비 기준(cqw)이라 어느 너비에서도 같은 모양이다.
 * 바탕은 결과 색 22%(`RESULT_CARD_MIX`). 글은 그림으로 읽히고, 같은 글을 화면 읽기 프로그램용으로 따로 둔다.
 */
export function ResultCard({
  testTitle,
  emoji,
  title,
  score,
  description,
  punchline,
  color,
  className = "",
}: {
  testTitle: string;
  emoji: string;
  title: string;
  /** 예: "유형 일치도 8 / 10점". 방금 끝낸 사람에게만 */
  score?: string;
  description: string;
  punchline: string;
  color: string;
  className?: string;
}) {
  return (
    <div
      role="img"
      aria-label={`결과 카드: ${title}`}
      className={`@container relative aspect-[9/16] overflow-hidden rounded-[18px] text-text-primary ${RESULT_CARD_WIDTH} ${className}`}
      style={{ backgroundColor: isHexColor(color) ? mixWithWhite(color, RESULT_CARD_MIX) : "#F5F5F3" }}
    >
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-[6.5%] text-center text-[5.6cqw] leading-none font-extrabold tracking-[-0.04em]"
      >
        {SITE_NAME}
      </span>
      <span
        aria-hidden="true"
        className="absolute inset-x-[9%] top-[15%] bottom-[22%] flex flex-col items-center justify-center gap-[2.4cqw] text-center [word-break:keep-all]"
      >
        <span className="text-[3.8cqw] leading-[1.3] font-semibold text-text-muted">{testTitle}</span>
        <span className="my-[2cqw] grid size-[30cqw] place-items-center rounded-[8cqw] bg-bg text-[16cqw] leading-none">
          {emoji}
        </span>
        <span className="text-[8.6cqw] leading-[1.25] font-extrabold tracking-[-0.03em]">{title}</span>
        {score && <span className="text-[4.2cqw] leading-[1.3] font-semibold text-text-muted">{score}</span>}
        <span className="mt-[1.5cqw] text-[4.2cqw] leading-[1.6] font-medium">{description}</span>
        <span className="text-[4.5cqw] leading-[1.45] font-bold">“{punchline}”</span>
      </span>
      <span
        aria-hidden="true"
        className="absolute inset-x-1/4 top-[81%] grid h-[7.5%] place-items-center rounded-[3cqw] border-[1.5px] border-dashed border-text-primary/30 text-[3.3cqw] font-semibold text-text-muted"
      >
        링크 스티커 자리
      </span>
      <span
        aria-hidden="true"
        className="absolute inset-x-0 bottom-[3.6%] text-center text-[3.4cqw] font-semibold text-text-muted"
      >
        {SITE_HOST}
      </span>
    </div>
  );
}
