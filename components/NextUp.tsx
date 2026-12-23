import Link from "next/link";
import { Face } from "@/components/Face";
import { COLORS } from "@/lib/content/types";
import { isPreview } from "@/lib/content/publish";
import { getUpcoming } from "@/lib/content/registry";
import { whenLabel } from "@/lib/home/next";

/** 크게 보이는 다음 편 하나와 그 뒤로 줄로 보이는 편의 수 */
const MORE = 2;

/**
 * 홈 판 아래 "공개 예정" 목록. 승인됐고 날짜가 잡힌 편이 없으면 그리지 않는다.
 * 맨 앞 편은 큰 칸으로, 그 뒤 편은 한 줄씩 날짜와 함께 보인다.
 * 홈은 빌드 때 만들고 매일 18:05에 다시 만들므로, 편이 열리면 목록에서 빠진다.
 * 미리보기 빌드에서는 모든 편이 이미 보이니 예고하지 않는다.
 * 홈 알림판의 "공개 예정" 포스터가 #upcoming으로 이리 온다.
 */
export function NextUp() {
  if (isPreview()) return null;
  const [next, ...rest] = getUpcoming();
  if (!next) return null;
  const { item } = next;
  return (
    <section id="upcoming" aria-labelledby="upcoming-title" className="scroll-mt-4 mx-auto w-full max-w-[560px] px-[18px] pt-8">
      <h2 id="upcoming-title" className="font-title mb-3 text-[1.25rem]">
        공개 예정
      </h2>
      <div
        className="sticker-box relative flex items-center gap-4 overflow-hidden rounded-[22px] border-[3px] border-ink px-5 py-4"
        style={{ background: COLORS[item.color] }}
      >
        <Face face={item.face} className="w-16 shrink-0 -rotate-6" />
        <div className="min-w-0">
          <p className="text-[0.8125rem] font-extrabold">
            <time dateTime={new Date(next.time).toISOString()}>{whenLabel(next.time)}</time> 공개
          </p>
          <p className="font-title mt-1 text-[1.375rem] leading-tight">{item.title}</p>
          <p className="mt-1 text-[0.875rem] leading-snug">{item.tagline}</p>
        </div>
      </div>
      {rest.length > 0 && (
        <ul className="mt-3 grid gap-2">
          {rest.slice(0, MORE).map(({ item: later, time }) => (
            <li key={later.slug} className="flex items-center gap-3 rounded-[16px] border-2 border-ink bg-paper px-4 py-2.5">
              <span className="grid size-9 shrink-0 place-items-center rounded-[10px]" style={{ background: COLORS[later.color] }}>
                <Face face={later.face} className="w-[86%]" />
              </span>
              <span className="min-w-0 flex-1 text-[0.9375rem] font-extrabold leading-tight">{later.title}</span>
              <time dateTime={new Date(time).toISOString()} className="shrink-0 text-[0.8125rem] font-bold text-muted">
                {whenLabel(time).replace(/ (저녁|오후|오전|낮) .*$/, "")}
              </time>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-center text-[0.8125rem] text-muted">
        새 편은 저녁 6시에 열려요. <Link href="/saved" className="underline underline-offset-4">보관함</Link>에 해 본 결과가 남아요.
      </p>
    </section>
  );
}
