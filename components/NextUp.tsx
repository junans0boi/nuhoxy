import Link from "next/link";
import { Face } from "@/components/Face";
import { COLORS, type Item } from "@/lib/content/types";
import { isPreview } from "@/lib/content/publish";
import { getNextUp } from "@/lib/content/registry";
import { whenLabel } from "@/lib/home/next";

/**
 * 홈 판 아래 "다음 편" 예고 띠. 승인된 다음 편이 없으면 그리지 않는다.
 * 홈은 빌드 때 만들고 매일 18:05에 다시 만들므로, 편이 열리면 다음 편으로 넘어간다.
 * 미리보기 빌드에서는 모든 편이 이미 보이니 예고하지 않는다.
 */
export function NextUp() {
  if (isPreview()) return null;
  const next = getNextUp();
  if (!next) return null;
  const item: Item = next.item;
  return (
    <section aria-label="다음 편" className="mx-auto w-full max-w-[560px] px-[18px] pt-8">
      <div
        className="sticker-box relative flex items-center gap-4 overflow-hidden rounded-[22px] border-[3px] border-ink px-5 py-4"
        style={{ background: COLORS[item.color] }}
      >
        <Face face={item.face} className="w-16 -rotate-6" />
        <div className="min-w-0">
          <p className="text-[0.8125rem] font-extrabold">다음 편 · {whenLabel(next.time)}</p>
          <p className="font-title mt-1 text-[1.375rem] leading-tight">{item.title}</p>
          <p className="mt-1 text-[0.875rem] leading-snug">{item.tagline}</p>
        </div>
      </div>
      <p className="mt-2 text-center text-[0.8125rem] text-muted">
        새 편은 저녁 6시에 열려요. <Link href="/saved" className="underline underline-offset-4">보관함</Link>에 해 본 결과가 남아요.
      </p>
    </section>
  );
}
