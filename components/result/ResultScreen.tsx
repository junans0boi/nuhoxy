import Link from "next/link";
import { AdSlot } from "@/components/AdSlot";
import { Face } from "@/components/Face";
import { MoreItems } from "@/components/ItemBoard";
import { ExamLabel } from "@/components/result/ExamLabel";
import { OwnReason } from "@/components/result/OwnReason";
import { ResultActions, VisitorLink } from "@/components/result/ResultActions";
import { ResultNote } from "@/components/result/ResultNote";
import { ResultPaper } from "@/components/result/ResultPaper";
import { SourceMark } from "@/components/result/SourceMark";
import { SpicyPicker } from "@/components/result/Spicy";
import { VersusBoard } from "@/components/result/VersusBoard";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { COLUMN } from "@/components/ui";
import { cardSpec, stageLabel } from "@/lib/card/spec";
import { visibleSpicy } from "@/lib/content/publish";
import { COLORS, type Item, type Result } from "@/lib/content/types";
import { scoreRange } from "@/lib/play/exam";
import { canVersus, versusResults } from "@/lib/play/versus";

/**
 * 색 칸의 얼굴. 쪽지까지 한 화면에 들어오게 화면 높이에도 맞춘다.
 * 흰 칼선을 두른 스티커가 비뚤게 붙어 있다. animate-pop과 같이 쓰면 더 기울어진 채 떨어져 이 기울기로 "탁" 붙는다.
 */
export const RESULT_FACE = "sticker -rotate-[5deg] w-[min(200px,50vw,24dvh)]";

/**
 * 단계나 맞힌 개수. 결과 이름과 한 줄이 먼저 읽히게 그 아래에 작게 둔다.
 * 낮게 나온 사람도 숫자보다 이름을 먼저 보게 해 캡처를 숨기지 않게 한다. 저장 이미지와 미리보기 그림도 같은 순서다.
 */
export const SCORE_LINE = "mt-1.5 text-[0.9375rem] leading-[1.5] font-extrabold text-balance";

/**
 * 결과 화면. 위의 색 칸은 그대로 캡처해도 한 장이 되게 얼굴, 이름, 한 줄, 쪽지, 주소만 담고 버튼은 아래 흰 종이에 둔다.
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
  /** 결과 이름 위의 짧은 글. 단계와 맞힌 개수는 한 줄 아래에 저절로 나오므로 그 밖의 형식만 쓴다. 예: "2027년 총운" */
  label?: string;
  /** 버튼 바로 아래에 넣는 짧은 결과. 예: 운세의 돈, 일, 연애 */
  highlights?: React.ReactNode;
  /** 해설 아래, 광고 위에 넣는 긴 내용. 예: 틀린 문항 다시 보기 */
  children?: React.ReactNode;
}) {
  const stage = stageLabel(item, result);
  // 매운맛이 있고 승인된 편에서만 맵기를 고른다. 다른 편의 화면은 그대로다.
  const spicy = visibleSpicy(item, result);
  const who = {
    slug: item.slug,
    kind: item.kind,
    resultKey: result.key,
    exam: item.kind === "exam" ? scoreRange(item, result.key) : undefined,
  };
  return (
    <div style={{ backgroundColor: COLORS[result.color] }}>
      <SiteHeader>
        <Link href={`/t/${item.slug}`} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">
          {item.title}
        </Link>
      </SiteHeader>
      <main>
        {canVersus(item.kind) && (
          <VersusBoard slug={item.slug} kind={item.kind} resultKey={result.key} eyebrow={item.title} results={versusResults(item)} />
        )}
        <div className={`${COLUMN} pb-7 text-center`}>
          <Face face={result.face} className={`mx-auto ${RESULT_FACE} animate-pop`} />
          {label && <p className="mt-1 font-extrabold text-balance">{label}</p>}
          <h1 className="font-title mt-1 text-[2.25rem]">{result.title}</h1>
          <p className="mt-1.5 text-lg leading-[1.4] font-bold text-balance">{result.say}</p>
          {who.exam ? (
            // 맞힌 개수는 브라우저에서 붙는다. 붙을 때 아래가 밀리지 않게 한 줄 자리를 잡아 둔다.
            <p className={`${SCORE_LINE} min-h-[1.5em]`}>
              <ExamLabel slug={who.slug} resultKey={who.resultKey} exam={who.exam} />
            </p>
          ) : (
            stage && <p className={SCORE_LINE}>{stage}</p>
          )}
          <ResultNote brag={result.brag}>
            <OwnReason {...who} />
          </ResultNote>
          {spicy && <SpicyPicker slug={item.slug} spicy={spicy} />}
          <SourceMark />
        </div>
        <ResultPaper slug={item.slug} resultKey={result.key}>
          <div className={COLUMN}>
            <ResultActions {...who} shareText={item.shareText} card={cardSpec(item, result)} />
            <div className="mt-5 empty:hidden">{highlights}</div>
            <div className="mt-8 flex flex-col gap-4 text-[1.0625rem] leading-[1.7]">
              {result.body.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
            <VisitorLink {...who} />
            {children}
            <AdSlot />
          </div>
          <MoreItems except={item.slug} />
        </ResultPaper>
      </main>
      <SiteFooter feedbackFrom={item.slug} />
    </div>
  );
}
