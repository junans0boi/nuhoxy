import Link from "next/link";
import type { ComponentPropsWithoutRef } from "react";
import { EmojiTile } from "@/components/EmojiTile";
import type { HubItem } from "@/lib/tests/hub";

type LinkProps = Omit<ComponentPropsWithoutRef<typeof Link>, "href" | "children" | "className">;

/**
 * 테스트 한 줄(목업 `.row`): 이모지 칸 + 제목과 한 줄 소개 + "분류 · 문항 수 · 걸리는 시간".
 * 홈 목록과 결과 화면의 "다른 테스트"가 함께 쓴다. 줄 사이 선은 감싸는 목록이 그린다(`TEST_LIST`).
 * 트리(`/tree`)는 `next/link`로 가면 안 되므로(D14) 이 부품에 넣지 않는다.
 *
 * @param href 기본은 `item.href`. 바로 시작하게 하려면 진행 화면 주소를 넘긴다.
 * @param selected PC 상세 패널에 보이는 줄. PC(1024px 이상)에서만 보조 면으로 칠한다
 */
export function TestRow({
  item,
  href = item.href,
  selected = false,
  ...rest
}: { item: HubItem; href?: string; selected?: boolean } & LinkProps) {
  return (
    <Link
      href={href}
      data-selected={selected || undefined}
      className="grid grid-cols-[48px_minmax(0,1fr)] grid-rows-[auto_auto] items-center gap-x-3.5 rounded-[14px] px-2 py-3.5 transition-colors duration-[120ms] hover:bg-surface lg:data-[selected]:bg-surface lg:grid-cols-[52px_minmax(0,1fr)_auto] lg:grid-rows-1 lg:gap-x-4 lg:px-3 lg:py-4"
      {...rest}
    >
      <EmojiTile emoji={item.emoji} color={item.color} size={48} className="row-span-2 lg:row-span-1 lg:hidden" />
      <EmojiTile emoji={item.emoji} color={item.color} className="hidden lg:grid" />
      <span className="min-w-0">
        <span className="block text-base leading-snug font-bold lg:text-[17px]">{item.title}</span>
        {item.subtitle && <span className="mt-0.5 block text-sm text-text-muted lg:text-[15px]">{item.subtitle}</span>}
      </span>
      <span className="col-start-2 mt-1 text-[13px] whitespace-nowrap text-text-muted lg:col-start-3 lg:mt-0 lg:text-right lg:text-sm">
        {[item.category, ...item.meta].join(" · ")}
      </span>
    </Link>
  );
}

/** `TestRow`를 담는 목록(`ul`)의 클래스. 줄 사이에 1px 선을 긋는다. */
export const TEST_LIST = "flex flex-col [&>li+li]:border-t [&>li+li]:border-border";
