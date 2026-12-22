import Link from "next/link";
import { SITE_NAME } from "@/lib/site";

/** 소개·정책 페이지의 공통 틀. 본문은 h2, p, ul로 쓴다. 본문 폭은 문항 화면과 같은 640px */
export function PolicyPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto min-h-[70dvh] max-w-[640px] animate-fade px-5 pt-6 pb-12 [word-break:keep-all] [overflow-wrap:anywhere] lg:px-0 lg:pt-10">
      <Link
        href="/"
        className="-ml-1.5 inline-flex min-h-11 items-center rounded-lg px-1.5 text-[15px] font-semibold text-text-muted transition-colors duration-[120ms] hover:text-text-primary"
      >
        ← {SITE_NAME}
      </Link>
      <h1 className="mt-4 text-[28px] leading-[1.3] font-extrabold tracking-[-0.02em] lg:text-[34px]">{title}</h1>
      <div className="mt-8 text-base leading-[1.75] [&_a]:font-bold [&_a]:underline [&_a]:underline-offset-4 [&_code]:rounded [&_code]:bg-surface [&_code]:px-1 [&_code]:text-[15px] [&_h2]:mt-10 [&_h2]:mb-3 [&_h2]:border-t [&_h2]:border-border [&_h2]:pt-8 [&_h2]:text-lg [&_h2]:leading-[1.4] [&_h2]:font-extrabold [&_h2:first-child]:mt-0 [&_h2:first-child]:border-0 [&_h2:first-child]:pt-0 [&_li]:mb-2 [&_li]:pl-1 [&_li::marker]:text-text-muted [&_p]:mb-4 [&_ul]:mb-4 [&_ul]:list-disc [&_ul]:pl-5">
        {children}
      </div>
    </main>
  );
}
