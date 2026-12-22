import Link from "next/link";
import { SITE_NAME } from "@/lib/site";

/** 소개·정책 페이지의 공통 틀. 본문은 h2, p, ul로 쓴다. */
export function PolicyPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto min-h-[70dvh] max-w-md px-5 py-8 [word-break:keep-all] [overflow-wrap:anywhere]">
      <Link href="/" className="inline-flex min-h-11 items-center text-sm text-text-muted">
        ← {SITE_NAME}
      </Link>
      <h1 className="mt-4 text-3xl font-extrabold">{title}</h1>
      <div className="mt-6 text-[15px] leading-7 text-text-muted [&_a]:font-bold [&_a]:text-text-primary [&_a]:underline [&_a]:underline-offset-4 [&_h2]:mt-8 [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-text-primary [&_li]:mb-1 [&_p]:mb-3 [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:pl-5">
        {children}
      </div>
    </main>
  );
}
