import { SiteFrame } from "@/components/SiteFrame";
import { SHEET } from "@/components/ui";

/** 소개·정책 페이지의 공통 틀. 본문은 h2, p, ul로 쓴다. */
export function PolicyPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <SiteFrame>
      <div className="mx-auto max-w-[704px] px-4 pt-4 pb-12 lg:pt-8">
        <h1 className="font-title px-1 text-[1.75rem] lg:text-[2.25rem]">{title}</h1>
        <div className={`${SHEET} mt-4 px-5 pt-5 pb-3 leading-[1.75] sm:px-8 sm:pt-7 sm:pb-5 [&_a]:font-bold [&_a]:underline [&_a]:underline-offset-4 [&_h2]:mt-10 [&_h2]:mb-3 [&_h2]:text-lg [&_h2]:leading-[1.4] [&_h2]:font-extrabold [&_li]:mb-2 [&_li]:pl-1 [&_p]:mb-4 [&_ul]:mb-4 [&_ul]:list-disc [&_ul]:pl-5`}>
          {children}
        </div>
      </div>
    </SiteFrame>
  );
}
