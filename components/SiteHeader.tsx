import Link from "next/link";
import { SITE_NAME } from "@/lib/site";

/**
 * 머리막대. 바탕이 투명해서 흰 화면과 색 화면에 같이 쓴다.
 * @param children 오른쪽 자리(콘텐츠 제목 등). 비우면 보관함 링크
 */
export function SiteHeader({ children }: { children?: React.ReactNode }) {
  return (
    <header className="flex min-h-14 items-center justify-between gap-4 px-[18px] py-1 lg:min-h-[72px] lg:px-10">
      <Link href="/" className="font-title inline-flex min-h-11 flex-none items-center text-[1.625rem] lg:text-[2rem]">
        {SITE_NAME}
      </Link>
      <div className="min-w-0 text-right leading-tight font-bold">
        {children ?? (
          <Link href="/saved" className="inline-flex min-h-11 min-w-11 items-center justify-end underline-offset-4 hover:underline">
            보관함
          </Link>
        )}
      </div>
    </header>
  );
}
