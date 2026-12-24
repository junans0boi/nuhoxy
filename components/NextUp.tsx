import { Bar, Redacted } from "@/components/case/Redacted";
import { Tape } from "@/components/case/Tape";
import { Countdown } from "@/components/Countdown";
import { caseLabel } from "@/lib/content/case-number";
import { isPreview } from "@/lib/content/publish";
import { getUpcoming } from "@/lib/content/registry";
import { TOPICS } from "@/lib/content/topics";
import type { Item } from "@/lib/content/types";
import { type NextUp as Upcoming, whenLabel, whenParts } from "@/lib/home/next";

const COUNT = 4;
/** 미리 흘리는 결과 이름의 수 */
const LEAKED = 3;

/**
 * 홈의 "곧 열리는 사건". 승인됐고 날짜가 잡힌 편이 없으면 그리지 않는다. 가장 먼저 열릴 편은 봉인된 검은 파일로 크게,
 * 그다음 편들은 서랍 속 폴더처럼 겹쳐 놓는다. 핵심 말은 가리고 실제 결과 이름 몇 개만 흘려 열리는 날을 궁금하게 만든다.
 * 홈은 빌드 때 만들고 매일 18:05에 다시 만들므로, 편이 열리면 목록에서 빠진다.
 * 미리보기 빌드에서는 모든 편이 이미 보이니 예고하지 않는다.
 * 알림판의 "곧 열려요" 폴더가 #upcoming으로 이리 온다.
 */
export function NextUp() {
  if (isPreview()) return null;
  const [first, ...rest] = getUpcoming().slice(0, COUNT);
  if (!first) return null;
  return (
    <section id="upcoming" aria-labelledby="upcoming-title" className="scroll-mt-4">
      <h2 id="upcoming-title" className="font-title px-1 pb-3 text-[1.375rem]">
        곧 열리는 사건
      </h2>
      <Sealed next={first} />
      {rest.length > 0 && (
        <ul className="mt-3 flex flex-col">
          {rest.map((next) => (
            <Queued key={next.item.slug} next={next} />
          ))}
        </ul>
      )}
    </section>
  );
}

function Sealed({ next: { item, time } }: { next: Upcoming<Item> }) {
  const leaked = item.results.slice(0, LEAKED);
  const hidden = item.results.length - leaked.length;
  return (
    <article className="overflow-hidden rounded-[20px] bg-ink pt-4 pb-5 text-paper">
      <Tape>
        <time dateTime={new Date(time).toISOString()}>{whenLabel(time)}</time> 개봉
      </Tape>
      <div className="px-5 pt-4">
        <p className="flex flex-wrap gap-x-2 text-[0.8125rem] font-bold text-paper/75 tabular-nums">
          <span>{caseLabel(item.slug)}</span>
          <span>{TOPICS[item.topic].name}</span>
        </p>
        <h3 className="font-title mt-1.5 text-[1.75rem] leading-[1.32]">
          <Redacted item={item} bar="bg-hi" />
        </h3>
        <p className="mt-1.5 text-[0.9375rem] font-bold text-paper/75">{item.title}</p>
        <Countdown time={time} />
        <div className="mt-4 border-t border-paper/25 pt-3.5">
          <p className="text-[0.8125rem] font-extrabold text-hi">벌써 새어 나온 결과</p>
          <ul className="mt-1.5 flex flex-col gap-1 text-[1.0625rem] leading-[1.45] font-extrabold tracking-[-0.03em]">
            {leaked.map(({ key, title }) => (
              <li key={key}>{title}</li>
            ))}
            {hidden > 0 && (
              <li className="flex flex-wrap items-center gap-x-2.5">
                <span aria-hidden="true">
                  <Bar length={6} bar="bg-paper/30" />
                </span>
                <span className="text-[0.9375rem] font-bold tracking-normal text-paper/75">나머지 {hidden}가지는 봉인</span>
              </li>
            )}
          </ul>
        </div>
      </div>
    </article>
  );
}

/** 뒤에 줄 선 편. 앞 폴더가 뒤 폴더의 아래쪽을 덮는다. */
function Queued({ next: { item, time } }: { next: Upcoming<Item> }) {
  const { tint, ink } = TOPICS[item.topic];
  const { month, day, weekday } = whenParts(time);
  return (
    <li className="flex flex-wrap gap-x-4 gap-y-1 rounded-t-[18px] px-5 pt-3.5 pb-8 not-first:-mt-4 not-first:border-t-[3px] not-first:border-desk last:rounded-b-[18px] last:pb-4.5" style={{ backgroundColor: tint }}>
      <time dateTime={new Date(time).toISOString()} aria-label={whenLabel(time)} className="min-w-[3.25rem] flex-none" style={{ color: ink }}>
        <span className="font-title block text-[1.5rem] leading-[1.2] tabular-nums">
          {month}.{day}
        </span>
        <span className="block text-xs font-bold">{weekday}요일</span>
      </time>
      <div className="min-w-0 flex-1 basis-[10rem]">
        <h3 className="font-title text-[1.0625rem] leading-[1.4]">
          <Redacted item={item} />
        </h3>
        <p className="mt-0.5 text-[0.8125rem] font-bold" style={{ color: ink }}>
          {item.title}
        </p>
      </div>
    </li>
  );
}
