import type { Item } from "@/lib/content/types";

/** 가린 말 한 칸. 글자 수만큼 넓다. 색은 bar로 정한다. 무엇이 가려졌는지는 문서에도 남기지 않는다. */
export function Bar({ length, bar = "bg-ink" }: { length: number; bar?: string }) {
  return (
    <>
      <span aria-hidden="true" className={`inline-block h-[0.92em] max-w-full rounded-[0.14em] align-[-0.1em] ${bar}`} style={{ width: `${length * 0.84}em` }} />
      <span className="sr-only">(가린 말)</span>
    </>
  );
}

/** 아직 열리지 않은 편의 혐의 한 줄. 형광펜을 칠할 말(chargeMark)을 가려서, 열리는 날을 궁금하게 만든다. */
export function Redacted({ item: { charge, chargeMark }, bar }: { item: Pick<Item, "charge" | "chargeMark">; bar?: string }) {
  const at = charge.indexOf(chargeMark);
  if (!chargeMark || at < 0) return charge;
  return (
    <>
      {charge.slice(0, at)}
      <Bar length={chargeMark.length} bar={bar} />
      {charge.slice(at + chargeMark.length)}
    </>
  );
}
