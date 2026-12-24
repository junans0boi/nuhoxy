import Link from "next/link";
import { buttonClass } from "@/components/ui";

/** 문항 화면에서 소개로 나가는 버튼. 높이는 글자를 키워도 48px에서 시작한다. */
export const ExitLink = ({ slug }: { slug: string }) => (
  <Link href={`/t/${slug}`} className={`${buttonClass("key", "sm")} min-h-[48px]! px-3! text-[min(0.9375rem,6.5vw)]! whitespace-nowrap`}>
    나가기
  </Link>
);
