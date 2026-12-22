import { EMOJI_TILE_MIX, isHexColor, mixWithWhite } from "@/lib/color";

/** 색이 비었거나 형식이 틀렸을 때의 바탕(보조 면) */
const FALLBACK_BACKGROUND = "#F5F5F3";

/**
 * 이모지를 콘텐츠 색 16%의 둥근 사각형에 담는다(목업 `.em`). 이 디자인에서 색이 들어가는 거의 유일한 곳이다.
 * 장식이라 화면 읽기 프로그램에는 읽히지 않는다. 뜻이 있는 이모지면 옆에 글로 적는다.
 *
 * @param size 한 변(px). 기본 52. 둥근 정도와 이모지 크기가 함께 바뀐다(52 → 둥근 14px, 이모지 27px)
 */
export function EmojiTile({
  emoji,
  color,
  size = 52,
  className = "",
}: {
  emoji: string;
  /** 콘텐츠·결과 색 #RRGGBB */
  color?: string;
  size?: number;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`grid flex-none place-items-center leading-none ${className}`}
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.27),
        fontSize: Math.round(size * 0.52),
        backgroundColor: isHexColor(color) ? mixWithWhite(color, EMOJI_TILE_MIX) : FALLBACK_BACKGROUND,
      }}
    >
      {emoji}
    </span>
  );
}
