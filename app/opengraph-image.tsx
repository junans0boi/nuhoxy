import { HOME_CARD, homeCard, ogAlt } from "@/lib/og/cards";
import { OG_SIZE, renderOg } from "@/lib/og/render";
import { getTests } from "@/lib/tests/catalog";

export const alt = ogAlt(HOME_CARD);
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return renderOg(homeCard(getTests()));
}
