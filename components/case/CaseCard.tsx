import Link from "next/link";
import { Arrow } from "@/components/case/Arrow";
import { Charge } from "@/components/case/Charge";
import { buttonClass, MARK, SHEET } from "@/components/ui";
import { kindOf } from "@/kinds/registry";
import { caseLabel } from "@/lib/content/case-number";
import { spicyVisible } from "@/lib/content/publish";
import { TOPICS } from "@/lib/content/topics";
import type { Item } from "@/lib/content/types";
import { timeBadges } from "@/lib/home/board";

/** 매운맛이 있는 편에 붙는 딱지 */
const hasSpicy = (item: Item) => spicyVisible(item) && item.results.some((result) => result.spicy);

/**
 * 사건 카드. 혐의 한 줄이 먼저 크게 보이고 편 이름은 그 아래에 작게 놓인다.
 * 누르는 것은 "테스트 시작" 하나이고, 그 자리가 카드 전체로 넓어져 어디를 눌러도 열린다.
 * 누를 때 버튼을 옮기지 않는다: translate가 걸리면 넓힌 자리가 버튼 크기로 줄어 누름이 사라진다.
 */
export function CaseCard({ item, heading: Heading = "h3" }: { item: Item; heading?: "h2" | "h3" }) {
  const { name, band, ink } = TOPICS[item.topic];
  return (
    <article className={`${SHEET} relative flex h-full flex-col overflow-hidden py-4 pr-4 pl-5 has-[a:hover]:border-ink`}>
      <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1.5" style={{ backgroundColor: band }} />
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-bold">
        <span className="text-muted tabular-nums">{caseLabel(item.slug)}</span>
        <span style={{ color: ink }}>{name}</span>
        {timeBadges(item).map(({ kind, text }) => (
          <span key={text} className={`${MARK} ${kind === "new" ? "text-spicy-ink" : "text-muted"}`}>
            {text}
          </span>
        ))}
        {hasSpicy(item) && <span className={`${MARK} text-spicy-ink`}>매운맛</span>}
      </p>
      <Heading className="font-title mt-2 text-[1.1875rem] leading-[1.32]">
        <Charge item={item} />
      </Heading>
      <p className="mt-1 text-sm font-semibold text-muted">{item.title}</p>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-2 pt-3">
        <p className="text-[0.8125rem] font-bold text-muted">{kindOf(item)?.facts(item).join(" · ")}</p>
        <Link
          href={`/t/${item.slug}`}
          aria-label={`테스트 시작: ${item.title}`}
          className={`${buttonClass("ink", "sm")} ml-auto active:translate-none! after:absolute after:inset-0 after:content-['']`}
        >
          테스트 시작
          <Arrow />
        </Link>
      </div>
    </article>
  );
}
