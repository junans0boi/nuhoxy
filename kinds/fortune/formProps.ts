import type { FortuneItem } from "@/lib/content/types";
import type { FortuneFormProps } from "./BirthForm";

/** 브라우저에는 번호를 정하는 데 필요한 것만 넘긴다. 결과 글은 결과 화면에만 있으면 된다. */
export const formProps = ({ slug, year, results, money, work, love }: FortuneItem): FortuneFormProps => ({
  slug,
  year,
  resultKeys: results.map(({ key }) => key),
  lines: { money: money.length, work: work.length, love: love.length },
});
