import Link from "next/link";
import { OPERATOR } from "@/lib/site";

const LINKS = [
  ["/saved", "보관함"],
  ["/about", "소개"],
  ["/privacy", "개인정보처리방침"],
  ["/terms", "이용약관"],
  ["/feedback", "의견 보내기"],
  ["/contact", "문의"],
] as const;

const LINK = "inline-flex min-h-11 min-w-11 items-center underline-offset-4 hover:text-ink hover:underline";

/** 흰 바탕 위의 공통 푸터. feedbackFrom을 주면(결과 화면) 그 테스트에 대한 의견 링크가 맨 위에 붙는다. */
export function SiteFooter({ feedbackFrom }: { feedbackFrom?: string }) {
  return (
    <footer className="bg-paper px-[18px] pt-6 pb-10 text-sm leading-normal text-muted lg:px-10">
      {feedbackFrom && (
        <p className="mb-2 text-base">
          <Link href={`/feedback?from=${feedbackFrom}`} className={`${LINK} font-bold text-ink underline`}>
            이 테스트에 한마디
          </Link>
        </p>
      )}
      <nav aria-label="사이트 안내">
        <ul className="-mx-2 flex flex-wrap gap-x-1 font-bold">
          {LINKS.map(([href, label]) => (
            <li key={href}>
              <Link href={href} className={`${LINK} justify-center px-2`}>
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <p className="mt-1">
        운영 {OPERATOR.brand} {OPERATOR.name},{" "}
        <a href={`mailto:${OPERATOR.email}`} className={LINK}>
          {OPERATOR.email}
        </a>
      </p>
    </footer>
  );
}
