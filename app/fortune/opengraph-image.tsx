import { notFound } from "next/navigation";
import { isLaunched } from "@/lib/launch";
import { FORTUNE_CARD, ogAlt } from "@/lib/og/cards";
import { OG_SIZE, renderOg } from "@/lib/og/render";
import { SITE_NAME } from "@/lib/site";

// 열리기 전에는 404 화면의 og:image:alt에 제목이 실리지 않게 한다(빌드 때 판정).
export const alt = isLaunched("fortune") ? ogAlt(FORTUNE_CARD) : SITE_NAME;
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  if (!isLaunched("fortune")) notFound();
  return renderOg(FORTUNE_CARD);
}
