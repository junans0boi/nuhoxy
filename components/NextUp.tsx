import { Evidence } from "@/components/case/Evidence";
import { Redacted } from "@/components/case/Redacted";
import { Countdown } from "@/components/Countdown";
import { isPreview } from "@/lib/content/publish";
import { getUpcoming } from "@/lib/content/registry";
import { TOPICS } from "@/lib/content/topics";
import type { Item } from "@/lib/content/types";
import { type NextUp as Upcoming, teaser, whenLabel, whenParts } from "@/lib/home/next";

/** 적어도 이만큼 예고한다. 가장 먼저 열릴 날의 편은 더 많아도 모두 */
const COUNT = 4;
/** 미리 흘리는 결과 이름의 수 */
const LEAKED = 3;

/**
 * 홈의 "곧 열리는 사건". 승인됐고 날짜가 잡힌 편이 없으면 그리지 않는다. 가장 먼저 열릴 편은 어두운 칸 하나로,
 * 그다음 편들은 한 줄씩 놓는다. 증거물 그림은 흐리게만 보인다. 핵심 말은 가리고 실제 결과 이름 몇 개만 흘려 열리는 날을 궁금하게 만든다.
 * 홈은 빌드 때 만들고 매일 18:05에 다시 만들므로, 편이 열리면 목록에서 빠진다.
 * 미리보기 빌드에서는 모든 편이 이미 보이니 예고하지 않는다.
 * 알림판의 "곧 열려요"가 #upcoming으로 이리 온다.
 */
export function NextUp() {
  if (isPreview()) return null;
  const list = getUpcoming();
  if (list.length === 0) return null;
  const { shown, together, more } = teaser(list, COUNT);
  const [first, ...rest] = shown;
  return (
    <section id="upcoming" aria-labelledby="upcoming-title" className="scroll-mt-4">
      <h2 id="upcoming-title" className="font-title pb-3 text-[1.25rem]">
        곧 열리는 사건
      </h2>
      <Sealed next={first} together={together} />
      {rest.length > 0 && (
        <ul className="mt-4 flex flex-col gap-3">
          {rest.map(({ item, time }) => {
            const { month, day } = whenParts(time);
            return (
              <li key={item.slug} className="flex items-center gap-3.5">
                <span className="w-[4.75rem] flex-none overflow-hidden rounded-[14px] px-2.5 py-2" style={{ backgroundColor: TOPICS[item.topic].fill }}>
                  <Evidence of={item.slug} className="w-full blur-[3px]" />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="leading-[1.5] font-bold tracking-[-0.03em]">
                    <Redacted item={item} />
                  </h3>
                  <time dateTime={new Date(time).toISOString()} aria-label={whenLabel(time)} className="text-sm leading-[1.5] text-muted tabular-nums">
                    {month}월 {day}일
                  </time>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {more > 0 && <p className="mt-4 text-[0.9375rem] leading-[1.5] text-muted">그 뒤로 {more}건이 더 봉인돼 있어요.</p>}
    </section>
  );
}

/** 가장 먼저 열릴 편. together는 그날 함께 열리는 수. 목록에서 하나뿐인 어두운 칸이라 따로 꾸미지 않아도 눈에 띈다. */
function Sealed({ next: { item, time }, together }: { next: Upcoming<Item>; together: number }) {
  const leaked = item.results.slice(0, LEAKED).map(({ title }) => title);
  return (
    <article className="rounded-[26px] bg-ink p-5 text-paper">
      {/* 증거물은 흐릿하게만 보인다. */}
      <div className="mb-5 overflow-hidden rounded-[16px] py-4" style={{ backgroundColor: TOPICS[item.topic].fill }}>
        <Evidence of={item.slug} className="mx-auto w-40 blur-[7px]" />
      </div>
      <p className="text-sm font-semibold text-paper/75">
        <time dateTime={new Date(time).toISOString()}>{whenLabel(time)}</time>에 {together > 1 ? `${together}건이 함께 열려요` : "열려요"}
      </p>
      <h3 className="font-title mt-2.5 text-[1.625rem] leading-[1.36]">
        <Redacted item={item} bar="bg-hi" />
      </h3>
      <Countdown time={time} />
      <p className="mt-5 text-[0.9375rem] leading-[1.6] text-paper/75">
        결과 {item.results.length}가지 중 먼저 새어 나온 것: {leaked.join(", ")}
      </p>
    </article>
  );
}
