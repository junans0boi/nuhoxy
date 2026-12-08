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

/** 모든 화면의 공통 푸터. 진행 화면(…/play)에서는 문항에 집중하도록 숨긴다. */
export function SiteFooter() {
  const pathname = usePathname();
  if (pathname.endsWith("/play")) return null;

  return (
    <footer className="mx-auto mt-12 max-w-md border-t border-border px-5 py-8 text-xs text-text-muted">
      <nav aria-label="사이트 정보">
        <ul className="flex flex-wrap gap-x-4">
          {LINKS.map(([href, label]) => (
            <li key={href}>
              <Link href={href} className="inline-flex min-h-11 min-w-11 items-center justify-center">
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <p className="mt-3">
        운영 {OPERATOR.brand} {OPERATOR.name}
      </p>
      <p className="mt-1 flex flex-wrap gap-x-4">
        <a href={`https://${OPERATOR.homepage}`} className="inline-flex min-h-11 items-center">
          {OPERATOR.homepage}
        </a>
        <a href={`mailto:${OPERATOR.email}`} className="inline-flex min-h-11 items-center">
          {OPERATOR.email}
        </a>
      </p>
      <p className="mt-1">© {OPERATOR.brand}</p>
    </footer>
  );
}
