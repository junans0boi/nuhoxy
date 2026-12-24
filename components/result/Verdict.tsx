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
const STAMPS: Partial<Record<ItemKind, string>> = { level: "혐의 인정", type: "혐의 인정", exam: "채점 완료" };

const LABEL = "text-[0.8125rem] leading-[1.5] font-bold text-muted";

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
  const { tint, ink } = TOPICS[item.topic];
  const stamp = STAMPS[item.kind];
  return (
    <article className={`${SHEET} overflow-hidden`}>
      <div className="flex flex-wrap items-center justify-between gap-x-3 px-[1.125rem] py-2.5" style={{ backgroundColor: tint }}>
        <p className="font-extrabold">판정서</p>
        <p className="text-[0.8125rem] font-bold tabular-nums" style={{ color: ink }}>
          {[caseLabel(item.slug), item.title].filter(Boolean).join(" · ")}
        </p>
      </div>
      <div className="px-[1.125rem] pt-3.5 pb-3">
        <dl className="flex flex-wrap gap-x-3 border-b border-line pb-3 leading-[1.45]">
          <dt className={`${LABEL} flex-none pt-px`}>혐의</dt>
          <dd className="min-w-0 flex-[1_1_11rem] text-[0.9375rem] font-bold">{keepQuotes(item.charge)}</dd>
        </dl>
        {/* 도장도 글 사이에 자리를 차지한다. 화면이 좁거나 글자가 커도 다른 글을 덮지 않는다. */}
        <div className="mt-2.5 flex min-h-9 flex-wrap items-center justify-between gap-x-3">
          <p className={LABEL}>{label}</p>
          {stamp && <Stamp className="animate-pop my-[0.45em] mr-1 text-base">{stamp}</Stamp>}
        </div>
        <h1 className="font-title text-[2.25rem] leading-[1.18] min-[360px]:text-[2.625rem]">
          <span className="highlight">{result.title}</span>
        </h1>
        <p className="mt-2 text-[1.0625rem] leading-[1.5] font-semibold text-balance">{keepQuotes(result.say)}</p>
        {item.kind === "level" && <Stages item={item} result={result} />}
        {score !== undefined && <p className="mt-2 min-h-[1.5em] text-[0.9375rem] leading-[1.5] font-extrabold">{score}</p>}
        <div className="mt-3.5 rounded-xl bg-desk px-3.5 py-2.5 leading-[1.45]">
          <h2 className={LABEL}>{BRAG_HEADING}</h2>
          <p className="font-bold text-balance">{keepQuotes(result.brag)}</p>
        </div>
        <SourceMark />
      </div>
    </article>
  );
}

/** 단계 막대. 실제 단계 수만큼 칸을 나누고 지금 단계에 형광펜을 칠한다. 뜻은 아래 글이 전한다. */
function Stages({ item, result }: { item: Item; result: Result }) {
  const now = item.results.findIndex(({ key }) => key === result.key);
  return (
    <div className="mt-3.5">
      <div aria-hidden="true" className="flex gap-1">
        {item.results.map(({ key }, i) => (
          <span key={key} className={`h-2.5 flex-1 rounded-[3px] ${i < now ? "bg-ink" : i === now ? "border-2 border-ink bg-hi" : "bg-soft"}`} />
        ))}
      </div>
      <p className="mt-1.5 text-sm font-extrabold tabular-nums">{stageLabel(item, result)}</p>
    </div>
  );
}
