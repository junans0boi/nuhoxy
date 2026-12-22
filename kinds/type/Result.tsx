import { Chevron } from "@/components/Chevron";
import { Face } from "@/components/Face";
import { ResultScreen } from "@/components/result/ResultScreen";
import type { TypeItem } from "@/lib/content/types";

export function Result({ item, result }: { item: TypeItem; result: TypeItem["results"][number] }) {
  const others = item.results.filter((other) => other !== result);
  return (
    <ResultScreen item={item} result={result}>
      {/* 친구가 뭐가 나올지 짐작해 보는 자리다. 결과 화면으로 보내지 않고 그 자리에서 한 줄만 펼친다. */}
      <section className="mt-12">
        <h2 className="font-title text-2xl">다른 결과 {others.length}가지</h2>
        <ul className="mt-3 divide-y divide-line">
          {others.map((other) => (
            <li key={other.key}>
              <details className="group">
                <summary className="flex min-h-[68px] cursor-pointer list-none items-center gap-3 py-1.5 font-bold [&::-webkit-details-marker]:hidden">
                  <Face face={other.face} className="w-14" />
                  <span className="min-w-0 flex-1 text-[1.0625rem] leading-[1.35]">{other.title}</span>
                  <Chevron />
                </summary>
                <p className="pb-4 pl-[68px] leading-[1.5] text-muted">{other.say}</p>
              </details>
            </li>
          ))}
        </ul>
      </section>
    </ResultScreen>
  );
}
