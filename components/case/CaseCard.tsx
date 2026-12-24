import Link from "next/link";
import { buttonClass } from "@/components/ui";
import { kindOf } from "@/kinds/registry";
import { spicyVisible } from "@/lib/content/publish";
import type { Item } from "@/lib/content/types";
import { keepQuotes } from "@/lib/design/text";
import { timeBadges } from "@/lib/home/board";

/** 매운맛이 있는 편인가 */
const hasSpicy = (item: Item) => spicyVisible(item) && item.results.some((result) => result.spicy);

/**
 * 목록의 한 줄. 혐의 한 줄이 먼저 읽히고, 편 이름과 걸리는 시간은 그 아래에 작게 놓인다.
 * 누르는 것은 "시작" 하나이고, 그 자리가 줄 전체로 넓어져 어디를 눌러도 열린다. 줄 사이의 선은 목록이 긋는다.
 */
export function CaseCard({ item, heading: Heading = "h3" }: { item: Item; heading?: "h2" | "h3" }) {
  // 형식의 facts는 걸리는 시간을 늘 맨 끝에 적는다(kinds/contract.ts).
  const time = kindOf(item)?.facts(item).at(-1);
  return (
    <article className="relative flex h-full flex-wrap items-center gap-x-4 gap-y-2 py-4">
      <div className="min-w-0 flex-1 basis-[11rem]">
        <Heading className="text-[1.0625rem] leading-[1.42] font-bold tracking-[-0.03em] text-pretty">{keepQuotes(item.charge)}</Heading>
        <p className="mt-1 text-sm leading-[1.5] text-muted">
          {[item.title, time].filter(Boolean).join(" · ")}
          {timeBadges(item).map(({ text }) => (
            <span key={text}> · {text}</span>
          ))}
          {hasSpicy(item) && <span className="font-semibold text-spicy-ink"> · 매운맛</span>}
        </p>
      </div>
      <Link href={`/t/${item.slug}`} aria-label={`테스트 시작: ${item.title}`} className={`${buttonClass("key", "sm")} flex-none after:absolute after:inset-0 after:content-['']`}>
        시작
      </Link>
    </article>
  );
}
