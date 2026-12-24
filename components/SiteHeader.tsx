import Link from "next/link";
import { buttonClass } from "@/components/ui";
import { Wordmark } from "@/components/Wordmark";

/**
 * 머리막대. 바탕이 투명해서 책상 위에 그대로 놓인다.
 * @param children 오른쪽 자리(콘텐츠 제목 등). 비우면 보관함 버튼
 */
export function SiteHeader({ children }: { children?: React.ReactNode }) {
  return (
    <header className="mx-auto flex min-h-16 w-full max-w-[1120px] flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2 lg:min-h-20">
      <Link href="/" className="inline-flex min-h-11 flex-none items-center rounded-lg px-1">
        <Wordmark className="text-[1.625rem] lg:text-[2rem]" />
      </Link>
      <div className="min-w-0 text-right leading-tight font-bold">
        {children ?? (
          <Link href="/saved" className={`${buttonClass("key", "sm")} whitespace-nowrap`}>
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 flex-none" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round">
              <path d="M3.5 7v11.5A1.5 1.5 0 0 0 5 20h14a1.5 1.5 0 0 0 1.5-1.5v-9A1.5 1.5 0 0 0 19 8h-7.5l-2-2.5H5A1.5 1.5 0 0 0 3.5 7z" />
            </svg>
            보관함
          </Link>
        )}
      </div>
    </header>
  );
}
