import { caseLabel } from "@/lib/content/case-number";
import type { Item } from "@/lib/content/types";

/**
 * 문항 종이의 왼쪽 위에 적는 글. 예: "사건 No.006 눈치력 테스트"
 * 번호는 공개 순서표에서 나오므로 서버 컴포넌트에서만 부르고 브라우저에는 글만 넘긴다. 아직 안 연 편의 이름이 딸려 가지 않는다.
 */
export function playLabel({ slug, title }: Pick<Item, "slug" | "title">): string {
  const number = caseLabel(slug);
  return number ? `사건 ${number} ${title}` : title;
}
