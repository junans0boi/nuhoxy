import { Countdown } from "@/components/Countdown";
import { caseLabel } from "@/lib/content/case-number";
import { isPreview } from "@/lib/content/publish";
import { getUpcoming } from "@/lib/content/registry";
import { whenLabel, whenParts } from "@/lib/home/next";

const COUNT = 4;

/**
 * 홈의 "곧 열리는 사건". 승인됐고 날짜가 잡힌 편이 없으면 그리지 않는다. 아직 누를 수 없어 점선 테두리만 두른다.
 * 홈은 빌드 때 만들고 매일 18:05에 다시 만들므로, 편이 열리면 목록에서 빠진다.
 * 미리보기 빌드에서는 모든 편이 이미 보이니 예고하지 않는다.
 * 알림판의 "곧 열려요" 폴더가 #upcoming으로 이리 온다.
 */
export function NextUp() {
  if (isPreview()) return null;
  const list = getUpcoming().slice(0, COUNT);
  if (list.length === 0) return null;
  return (
    <section id="upcoming" aria-labelledby="upcoming-title" className="scroll-mt-4">
      <h2 id="upcoming-title" className="font-title px-1 pb-3 text-[1.375rem]">
        곧 열리는 사건
      </h2>
      <ul className="grid gap-2 md:grid-cols-2 lg:grid-cols-1">
        {list.map(({ item, time }, i) => {
          const { month, day, weekday, clock } = whenParts(time);
          return (
            <li
              key={item.slug}
              className={`flex flex-wrap gap-x-4 gap-y-1.5 rounded-2xl border-[1.5px] border-dashed px-4 py-3.5 ${i === 0 ? "border-ink" : "border-muted/50"}`}
            >
              <time dateTime={new Date(time).toISOString()} aria-label={whenLabel(time)} className="min-w-[4.25rem]">
                <span className="block text-xl leading-[1.3] font-extrabold tracking-[-0.03em] tabular-nums">
                  {month}.{day}
                </span>
                <span className="block text-xs font-bold text-muted">
                  {weekday} {clock}
                </span>
              </time>
              <div className="min-w-0 flex-1 basis-[10rem]">
                <p className="text-xs font-bold text-muted tabular-nums">{caseLabel(item.slug)}</p>
                <h3 className="mt-0.5 leading-[1.35] font-extrabold tracking-[-0.04em]">{item.charge}</h3>
                <p className="mt-0.5 text-[0.8125rem] font-semibold text-muted">{item.title}</p>
                {i === 0 && (
                  <div className="mt-2">
                    <Countdown time={time} />
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
