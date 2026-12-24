import { CaseCard } from "@/components/case/CaseCard";
import { getItems } from "@/lib/content/registry";
import { homeOrder } from "@/lib/home/board";

/** 한 번에 보이는 다른 편의 수 */
const COUNT = 4;

/**
 * 소개, 결과, 404 화면 아래의 다른 사건. 없으면 아무것도 그리지 않는다.
 * @param except 지금 보는 편. 같은 주제를 먼저, 그다음은 홈 순서에서 이 편 다음 것부터 보여 이어서 하면 매번 새것이 나온다.
 */
export function MoreItems({ except }: { except?: string }) {
  const all = homeOrder(getItems());
  const at = all.findIndex((item) => item.slug === except);
  const topic = all[at]?.topic;
  const items = [...all.slice(at + 1), ...all.slice(0, Math.max(at, 0))];
  const picked = [...items.filter((item) => item.topic === topic).slice(0, 2), ...items.filter((item) => item.topic !== topic)];
  // 같은 주제가 모자라지 않게 남은 같은 주제를 뒤에 잇는다.
  const shown = [...new Set([...picked, ...items])].slice(0, COUNT);
  if (shown.length === 0) return null;
  return (
    <section aria-labelledby="more-title" className="mx-auto mt-12 w-full max-w-[1120px] px-5">
      <h2 id="more-title" className="font-title pb-3 text-[1.25rem]">
        {except ? "이 사건도 조사해 봐" : "이런 사건이 있어요"}
      </h2>
      <ul className="grid border-t border-line md:grid-cols-2 md:gap-x-12">
        {shown.map((item) => (
          <li key={item.slug} className="border-b border-line">
            <CaseCard item={item} />
          </li>
        ))}
      </ul>
    </section>
  );
}
