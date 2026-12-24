import { SITE_NAME } from "@/lib/site";

/** 글자 로고. "너혹시"의 "혹시"에 형광펜을 긋고 물음표를 붙인다. 크기는 className으로 정한다. */
export function Wordmark({ className = "text-[1.625rem]" }: { className?: string }) {
  return (
    <span className={`font-title inline-flex items-baseline whitespace-nowrap ${className}`}>
      {SITE_NAME.slice(0, 1)}
      <span className="highlight">{SITE_NAME.slice(1)}</span>
      <span aria-hidden="true" className="ml-[0.12em] text-[0.8em]">
        ?
      </span>
    </span>
  );
}
