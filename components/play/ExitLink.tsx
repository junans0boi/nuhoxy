import Link from "next/link";
import { GHOST } from "@/components/ui";

/** 문항 화면에서 소개로 나가는 버튼. 높이는 44px 이상이다. */
export const ExitLink = ({ slug }: { slug: string }) => (
  <Link href={`/t/${slug}`} className={`${GHOST} -mr-2 text-[min(0.9375rem,6.5vw)]! whitespace-nowrap`}>
    나가기
  </Link>
);
