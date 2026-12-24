import { Chevron } from "@/components/Chevron";
import { ResultScreen } from "@/components/result/ResultScreen";
import { Section } from "@/components/result/Section";
import { buttonClass } from "@/components/ui";
import type { TypeItem } from "@/lib/content/types";

export function Result({ item, result }: { item: TypeItem; result: TypeItem["results"][number] }) {
  const others = item.results.filter((other) => other !== result);
  return (
    <ResultScreen item={item} result={result}>
      {/* 친구가 뭐가 나올지 짐작해 보는 자리다. 결과 화면으로 보내지 않고 그 자리에서 한 줄만 펼친다. */}
      <Section title={`다른 결과 ${others.length}가지`}>
        <ul className="flex flex-col gap-2.5">
          {others.map((other) => (
            <li key={other.key}>
              <details className="group">
                <summary className={`${buttonClass("key", "sm")} flex! w-full cursor-pointer list-none justify-between! text-left! text-base! [&::-webkit-details-marker]:hidden`}>
                  <span className="min-w-0">{other.title}</span>
                  <Chevron />
                </summary>
                <p className="px-1 pt-3.5 pb-2 leading-[1.5]">{other.say}</p>
              </details>
            </li>
          ))}
        </ul>
      </Section>
    </ResultScreen>
  );
}
