import Link from "next/link";
import { AdSlot } from "@/components/AdSlot";
import { MoreItems } from "@/components/MoreItems";
import { ExamLabel } from "@/components/result/ExamLabel";
import { OwnReason } from "@/components/result/OwnReason";
import { ResultActions, VisitorLink } from "@/components/result/ResultActions";
import { ResultPaper } from "@/components/result/ResultPaper";
import { Record } from "@/components/result/Section";
import { SpicyPicker } from "@/components/result/Spicy";
import { Verdict } from "@/components/result/Verdict";
import { VersusBoard } from "@/components/result/VersusBoard";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { COLUMN } from "@/components/ui";
import { caseLabel } from "@/lib/content/case-number";
import { cardSpec } from "@/lib/card/spec";
import { visibleSpicy } from "@/lib/content/publish";
import type { Item, Result } from "@/lib/content/types";
import { scoreRange } from "@/lib/play/exam";
import { canVersus, versusResults } from "@/lib/play/versus";

/**
 * 결과 화면. 판정서 한 장이 맨 위에 있고 버튼과 해설은 모두 그 아래에 둔다.
 * 이 기기에서 한 사람과 링크로 온 사람의 차이는 OwnReason과 ResultActions가 맡는다.
 */
export function ResultScreen({
  item,
  result,
  label,
  highlights,
  children,
}: {
  item: Item;
  result: Result;
  /** 결과 이름 위의 짧은 글. 비우면 "판정" 예: "2027년 총운" */
  label?: string;
  /** 버튼 바로 아래에 넣는 짧은 결과. 예: 운세의 돈, 일, 연애 */
  highlights?: React.ReactNode;
  /** 해설 아래, 광고 위에 넣는 긴 내용. 예: 틀린 문항 다시 보기 */
  children?: React.ReactNode;
}) {
  // 매운맛이 있고 승인된 편에서만 맵기를 고른다. 다른 편의 화면은 그대로다.
  const spicy = visibleSpicy(item, result);
  const who = {
    slug: item.slug,
    kind: item.kind,
    resultKey: result.key,
    exam: item.kind === "exam" ? scoreRange(item, result.key) : undefined,
  };
  return (
    <>
      <SiteHeader>
        <Link href={`/t/${item.slug}`} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">
          {item.title}
        </Link>
      </SiteHeader>
      <main>
        {canVersus(item.kind) && (
          <VersusBoard
            slug={item.slug}
            kind={item.kind}
            resultKey={result.key}
            eyebrow={item.title}
            extra={{ charge: item.charge, topic: item.topic, art: item.slug, caseNo: caseLabel(item.slug) }}
            results={versusResults(item)}
          />
        )}
        <div className={COLUMN}>
          <Verdict
            item={item}
            result={result}
            label={label}
            score={who.exam && <ExamLabel slug={who.slug} resultKey={who.resultKey} exam={who.exam} />}
          />
          {spicy && <SpicyPicker slug={item.slug} spicy={spicy} />}
        </div>
        <ResultPaper slug={item.slug} resultKey={result.key}>
          <div className={COLUMN}>
            <OwnReason {...who} />
            <ResultActions {...who} shareText={item.shareText} card={cardSpec(item, result)} />
            <div className="mt-5 empty:hidden">{highlights}</div>
            <Record title={item.kind === "fortune" ? "총운 자세히" : undefined} body={result.body} />
            <VisitorLink {...who} />
            {children}
            <AdSlot />
          </div>
          <MoreItems except={item.slug} />
        </ResultPaper>
      </main>
      <SiteFooter feedbackFrom={item.slug} />
    </>
  );
}
