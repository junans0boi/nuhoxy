import { keepQuotes } from "@/lib/design/text";
import type { Item } from "@/lib/content/types";

/** 혐의 한 줄. chargeMark에 형광펜을 칠한다. 크기와 태그는 쓰는 쪽에서 정한다. */
export function Charge({ item: { charge, chargeMark } }: { item: Pick<Item, "charge" | "chargeMark"> }) {
  const at = charge.indexOf(chargeMark);
  if (!chargeMark || at < 0) return keepQuotes(charge);
  return (
    <>
      {charge.slice(0, at)}
      <span className="highlight">{chargeMark}</span>
      {charge.slice(at + chargeMark.length)}
    </>
  );
}
