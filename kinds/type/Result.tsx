import { Face } from "@/components/Face";
import { ResultScreen } from "@/components/result/ResultScreen";
import type { TypeItem } from "@/lib/content/types";

export function Result({ item, result }: { item: TypeItem; result: TypeItem["results"][number] }) {
  const others = item.results.filter((other) => other !== result);
  return (
    <ResultScreen item={item} result={result}>
      {/* 친구가 뭐가 나올지 짐작해 보는 자리다. 누를 것처럼 보이지 않게 칸을 씌우지 않는다. */}
      <section className="mt-12">
        <h2 className="font-title text-2xl">다른 결과 {others.length}가지</h2>
        <ul className="mt-5 grid grid-cols-[repeat(auto-fill,minmax(6rem,1fr))] sm:grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-x-2 gap-y-5">
          {others.map((other) => (
            <li key={other.key} className="text-center text-[0.9375rem] leading-[1.35] font-bold text-balance">
              <Face face={other.face} className="mx-auto mb-2 w-[84px]" />
              {other.title}
            </li>
          ))}
        </ul>
      </section>
    </ResultScreen>
  );
}
