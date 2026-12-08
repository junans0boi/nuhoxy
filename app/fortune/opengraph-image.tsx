import { notFound } from "next/navigation";
import { isLaunched } from "@/lib/launch";
import { FORTUNE_CARD, ogAlt } from "@/lib/og/cards";
import { OG_SIZE, renderOg } from "@/lib/og/render";

export const alt = ogAlt(FORTUNE_CARD);
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  if (!isLaunched("fortune")) notFound();
  return renderOg(FORTUNE_CARD);
}
