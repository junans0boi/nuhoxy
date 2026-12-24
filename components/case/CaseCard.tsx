import Link from "next/link";
import { Evidence } from "@/components/case/Evidence";
import { buttonClass } from "@/components/ui";
import { kindOf } from "@/kinds/registry";
import { spicyVisible } from "@/lib/content/publish";
import { TOPICS } from "@/lib/content/topics";
import type { Item } from "@/lib/content/types";
import { keepQuotes } from "@/lib/design/text";
import { timeBadges } from "@/lib/home/board";

/** 매운맛이 있는 편인가 */
const hasSpicy = (item: Item) => spicyVisible(item) && item.results.some((result) => result.spicy);

/**
 * 목록의 카드 하나. 주제 색 한 가지로 칠한 판에 증거물 그림, 혐의, 편 이름을 얹는다. 색과 그림이 먼저 보이고 글은 두 덩어리뿐이다.
 * 누르는 것은 흰 "시작" 버튼 하나이고, 그 자리가 카드 전체로 넓어져 어디를 눌러도 열린다.
 */
export function CaseCard({ item, heading: Heading = "h3" }: { item: Item; heading?: "h2" | "h3" }) {
  // 형식의 facts는 걸리는 시간을 늘 맨 끝에 적는다(kinds/contract.ts).
  const time = kindOf(item)?.facts(item).at(-1);
  return (
    <article className="group relative flex h-full flex-col rounded-[20px] p-3.5 pt-4 lg:p-4" style={{ backgroundColor: TOPICS[item.topic].fill }}>
      <Evidence
        of={item.slug}
        className="mx-auto w-full max-w-[9.5rem] px-1.5 transition-transform duration-200 group-hover:-translate-y-1 group-hover:-rotate-2 motion-reduce:transition-none"
      />
      <Heading className="mt-3.5 text-[1.0625rem] leading-[1.36] font-bold tracking-[-0.035em] text-pretty">{keepQuotes(item.charge)}</Heading>
      {/* 줄이 바뀌면 덩어리째 내려간다. */}
      <p className="mt-1.5 mb-3.5 flex flex-wrap gap-x-2 text-[0.8125rem] leading-[1.5] font-medium text-ink/75">
        <span>{item.title}</span>
        {time && <span>{time}</span>}
        {timeBadges(item).map(({ text }) => (
          <span key={text}>{text}</span>
        ))}
        {hasSpicy(item) && <span className="font-bold text-ink">매운맛</span>}
      </p>
      <Link href={`/t/${item.slug}`} aria-label={`테스트 시작: ${item.title}`} className={`${buttonClass("white", "sm")} mt-auto w-full after:absolute after:inset-0 after:content-['']`}>
        시작
      </Link>
    </article>
  );
}
