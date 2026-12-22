import { HOME_CARD } from "@/lib/og/cards";
import { OG_SIZE, renderOg } from "@/lib/og/render";
import { SITE_NAME } from "@/lib/site";

export const alt = SITE_NAME;
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return renderOg(HOME_CARD);
}
