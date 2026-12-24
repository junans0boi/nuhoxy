import { Evidence } from "@/components/case/Evidence";
import { Stamp } from "@/components/case/Stamp";
import { SourceMark } from "@/components/result/SourceMark";
import { SHEET } from "@/components/ui";
import { BRAG_HEADING } from "@/lib/card/layout";
import { stageLabel } from "@/lib/card/spec";
import { caseLabel } from "@/lib/content/case-number";
import { TOPICS } from "@/lib/content/topics";
import type { Item, ItemKind, Result } from "@/lib/content/types";
import { keepQuotes } from "@/lib/design/text";

/** 결과 이름 위에 찍는 도장. 운세에는 인정할 혐의가 없고, 맞히기는 아직 하지 않은 사람도 보는 화면이라 찍지 않는다. */
const STAMPS: Partial<Record<ItemKind, string>> = { level: "딱 걸림", type: "딱 걸림", exam: "채점 완료" };

const LABEL = "text-sm leading-[1.5] font-semibold text-muted";

/**
 * 판정서 한 장. 그대로 캡처해도 어디서 무엇을 하고 나온 결과인지 알 수 있게 편 이름, 혐의, 결과 이름, 한 줄, 자랑할 점, 주소를 담고
 * 버튼은 넣지 않는다. 누가 보든 같은 글이라 서버가 다 그린다.
 *
 * 단계나 맞힌 개수는 한 줄 아래에 작게 둔다. 낮게 나온 사람도 숫자보다 이름을 먼저 보게 해 캡처를 숨기지 않게 한다.
 */
export function Verdict({
  item,
  result,
  label = "판정",
  score,
}: {
  item: Item;
  result: Result;
  /** 결과 이름 위의 짧은 글. 예: "2027년 총운" */
  label?: string;
  /** 맞힌 개수. 브라우저에서 늦게 붙어도 아래가 밀리지 않게 한 줄 자리를 잡아 둔다. */
  score?: React.ReactNode;
}) {
  const stamp = STAMPS[item.kind];
  return (
    <article className={`${SHEET} overflow-hidden`}>
      <div className="px-5 pt-4 pb-5" style={{ backgroundColor: TOPICS[item.topic].fill }}>
        <p className="flex flex-wrap justify-between gap-x-3 text-sm leading-[1.5] font-bold text-ink/75 tabular-nums">
          <span>판정서 {caseLabel(item.slug)}</span>
          <span>{item.title}</span>
        </p>
        <p className="text-sm leading-[1.5] text-ink/75">{keepQuotes(item.charge)}</p>
        <Evidence of={item.slug} className="mx-auto mt-4 w-[min(100%,9.5rem)]" />
      </div>
      <div className="px-5 pt-1 pb-4">
        {/* 도장도 글 사이에 자리를 차지한다. 화면이 좁거나 글자가 커도 다른 글을 덮지 않는다. */}
        <div className="mt-3 flex min-h-9 flex-wrap items-center justify-between gap-x-3">
          <p className={LABEL}>{label}</p>
          {stamp && <Stamp className="animate-pop my-[0.45em] mr-1 text-base">{stamp}</Stamp>}
        </div>
        <h1 className="font-title text-[2.25rem] leading-[1.18] min-[360px]:text-[2.625rem]">
          <span className="highlight">{result.title}</span>
        </h1>
        <p className="mt-2 text-[1.0625rem] leading-[1.55] text-balance">{keepQuotes(result.say)}</p>
        {item.kind === "level" && <Stages item={item} result={result} />}
        {score !== undefined && <p className="mt-2 min-h-[1.5em] text-[0.9375rem] leading-[1.5] font-bold">{score}</p>}
        <div className="mt-5 border-t border-line pt-4 leading-[1.5]">
          <h2 className={LABEL}>{BRAG_HEADING}</h2>
          <p className="mt-0.5 font-semibold text-balance">{keepQuotes(result.brag)}</p>
        </div>
        <SourceMark />
      </div>
    </article>
  );
}

/** 단계 막대. 실제 단계 수만큼 칸을 나누고 지금 단계까지 칠한다. 뜻은 아래 글이 전한다. */
function Stages({ item, result }: { item: Item; result: Result }) {
  const now = item.results.findIndex(({ key }) => key === result.key);
  return (
    <div className="mt-5">
      <div aria-hidden="true" className="flex gap-1">
        {item.results.map(({ key }, i) => (
          <span key={key} className={`h-1.5 flex-1 rounded-full ${i <= now ? "bg-ink" : "bg-line"}`} />
        ))}
      </div>
      <p className="mt-1.5 text-sm font-semibold text-muted tabular-nums">{stageLabel(item, result)}</p>
    </div>
  );
}
