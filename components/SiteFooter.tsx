"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { OPERATOR } from "@/lib/site";

const LINKS = [
  ["/about", "소개"],
  ["/privacy", "개인정보처리방침"],
  ["/terms", "이용약관"],
  ["/contact", "문의"],
] as const;

const LINK = "inline-flex min-h-11 items-center rounded transition-colors duration-[120ms] hover:text-text-primary";

/** 모든 화면의 공통 푸터. 진행 화면(…/play)에서는 문항에 집중하도록 숨긴다. */
export function SiteFooter() {
  const pathname = usePathname();
  if (pathname.endsWith("/play")) return null;

  return (
    <footer className="mt-16 border-t border-border text-[13px] leading-[1.5] text-text-muted">
      <div className="mx-auto max-w-[1160px] px-5 pt-4 pb-8 lg:flex lg:items-start lg:justify-between lg:gap-8 lg:px-8">
        <nav aria-label="사이트 정보">
          <ul className="flex flex-wrap gap-x-5 font-semibold">
            {LINKS.map(([href, label]) => (
              <li key={href}>
                <Link href={href} className={LINK}>
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="mt-2 lg:mt-0 lg:text-right">
          <p className="flex flex-wrap gap-x-5 lg:justify-end">
            <a href={`https://${OPERATOR.homepage}`} className={LINK}>
              {OPERATOR.homepage}
            </a>
            <a href={`mailto:${OPERATOR.email}`} className={LINK}>
              {OPERATOR.email}
            </a>
          </p>
          <p className="mt-1">
            운영 {OPERATOR.brand} {OPERATOR.name} · © {OPERATOR.brand}
          </p>
        </div>
      </div>
    </footer>
  );
}
