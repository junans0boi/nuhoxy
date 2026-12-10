"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useSyncExternalStore } from "react";
import { AdSlot } from "@/components/AdSlot";
import { EmojiTile } from "@/components/EmojiTile";
import { ShareActions } from "@/components/ShareActions";
import { TEST_LIST, TestRow } from "@/components/TestRow";
import { Disclaimer } from "@/components/tests/Disclaimer";
import { subjectParticle } from "@/components/tests/korean";
import { RESULT_CARD_WIDTH, ResultCard } from "@/components/tests/ResultCard";
import { buttonClass } from "@/components/ui";
import type { HubItem } from "@/lib/tests/hub";
import { parseLastResult, readLastResult } from "@/lib/tests/last-result";
import type { Result } from "@/lib/tests/types";

type ResultSummary = Pick<Result, "key" | "title" | "emoji" | "color">;

export interface ResultViewProps {
  slug: string;
  testTitle: string;
  result: Result;
  /** 친구 비교와 "나올 수 있는 유형"에 쓰는 전체 결과 */
  results: ResultSummary[];
  /** 지금 테스트를 뺀 다른 테스트 */
  others: HubItem[];
  /** 문항 수·걸리는 시간. 예: ["12문항", "약 2분"] */
  meta: string[];
}

const noSubscribe = () => () => {};

/** 목업 `.r-wrap`: PC는 왼쪽 카드 + 오른쪽 글, 모바일은 한 단 */
const WRAP =
  "mx-auto flex max-w-[1040px] flex-col gap-[22px] px-5 pt-5 pb-16 [word-break:keep-all] lg:grid lg:grid-cols-[auto_minmax(0,1fr)] lg:items-start lg:gap-10 lg:px-7 lg:pt-9 xl:gap-14 xl:px-8";
/** 카드 밑 설명 */
const CAPTION = `mt-2.5 text-center text-[13px] leading-[1.55] text-text-muted ${RESULT_CARD_WIDTH}`;
/** 모바일에서는 카드에 같은 글이 있으니 화면 읽기 프로그램에만 남긴다(목업 `.dup`). */
const DUP = "max-lg:sr-only";
const SECTION_HEADING = "text-lg leading-[1.4] font-extrabold";

/**
 * 결과 화면. 같은 주소(/r/[slug]/[result])를 두 가지로 보여 준다.
 * - 이 탭에서 방금 끝낸 결과(last-result에 같은 키가 있다): 내 결과 + 저장·공유 + 친구 비교(목업 #result)
 * - 그 밖(친구가 보낸 링크, 검색 유입, 서버 렌더링): 친구 결과 + 나도 해 보기(목업 #shared)
 */
export function ResultView({
  slug,
  testTitle,
  result,
  results,
  others,
  meta,
  friendKey,
}: ResultViewProps & { friendKey?: string | null }) {
  const raw = useSyncExternalStore(
    noSubscribe,
    () => readLastResult(slug),
    () => null,
  );
  const last = parseLastResult(raw);
  const mine = last?.result === result.key ? last : null;

  if (!mine) return <SharedResult slug={slug} testTitle={testTitle} result={result} results={results} others={others} meta={meta} />;

  const friend = results.find((item) => item.key === friendKey);
  const score = `유형 일치도 ${mine.score} / 10점`;

  return (
    <div className={WRAP}>
      <figure className="self-center lg:sticky lg:top-[100px] lg:self-start">
        <ResultCard
          className="animate-lift"
          testTitle={testTitle}
          emoji={result.emoji}
          title={result.title}
          score={score}
          description={result.description}
          punchline={result.punchline}
          color={result.color}
        />
        <figcaption className={CAPTION}>저장하면 이 모양 그대로 이미지가 돼요</figcaption>
      </figure>

      <div className="lg:max-w-[560px] lg:pt-1.5">
        <p className="text-[15px] font-semibold text-text-muted max-lg:hidden">{testTitle}</p>
        <h1 className={`mt-1.5 text-[34px] leading-[1.3] font-extrabold tracking-[-0.025em] ${DUP}`}>
          {result.title}
        </h1>
        <p className={`mt-1.5 font-semibold text-text-muted ${DUP}`}>{score}</p>
        <p className={`mt-[18px] text-[17px] leading-[1.75] ${DUP}`}>{result.description}</p>
        <p className={`mt-3.5 text-[17px] leading-[1.55] font-bold ${DUP}`}>“{result.punchline}”</p>

        {friend && <Compare friend={friend} me={result} />}

        <div className="lg:mt-7">
          <ShareActions
            slug={slug}
            kakao
            shareUrl={`/r/${slug}/${result.key}`}
            shareText={result.shareText}
            compareUrl={`/t/${slug}?f=${result.key}`}
            hint="친구 비교 링크로 들어온 친구는 끝나고 나랑 결과를 나란히 봐요."
            fileName={`nuhoxy-${slug}-${result.key}`}
            card={{
              eyebrow: testTitle,
              emoji: result.emoji,
              title: result.title,
              score,
              description: result.description,
              punchline: result.punchline,
              color: result.color,
            }}
          />
        </div>

        <AdSlot />
        <Disclaimer className="mt-7" />

        <OtherTests items={others.slice(0, 3)} />
        <p className="mt-4">
          <Link
            href={`/t/${slug}/play`}
            className="inline-flex min-h-11 items-center rounded text-[15px] font-bold underline underline-offset-4"
          >
            다시 하기
          </Link>
        </p>
      </div>
    </div>
  );
}

/** 친구 vs 나(목업 `.compare`). 친구 비교 링크로 시작해 끝냈을 때만 보인다(D12). */
function Compare({ friend, me }: { friend: ResultSummary; me: ResultSummary }) {
  const same = friend.key === me.key;
  return (
    <section
      aria-labelledby="compare-heading"
      className="mb-4 rounded-2xl border border-border p-[18px] lg:mt-6 lg:mb-0"
    >
      <h2 id="compare-heading" className="mb-3.5 text-[15px] font-bold text-text-muted">
        친구 vs 나
      </h2>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <CompareCell who="친구" item={friend} />
        <span aria-hidden="true" className="text-sm font-semibold text-text-muted">
          vs
        </span>
        <CompareCell who="나" item={me} />
      </div>
      <p className="mt-4 border-t border-border pt-3.5 text-center leading-normal font-bold">
        {same ? "같은 유형이에요. 설명이 필요 없는 사이" : "다른 유형이에요. 서로 해명할 게 많겠는데요"}
      </p>
    </section>
  );
}

function CompareCell({ who, item }: { who: string; item: ResultSummary }) {
  return (
    <div className="flex flex-col items-center gap-1.5 text-center">
      <EmojiTile emoji={item.emoji} color={item.color} size={56} />
      <p className="text-[13px] font-semibold text-text-muted">{who}</p>
      <p className="leading-[1.35] font-bold">{item.title}</p>
    </div>
  );
}

/** 친구가 보낸 결과 링크(목업 #shared). "나도 해 보기"는 ?f=를 붙여 바로 시작한다. */
function SharedResult({ slug, testTitle, result, results, others, meta }: ResultViewProps) {
  return (
    <>
      <div className={WRAP}>
        <figure className="self-center lg:sticky lg:top-[100px] lg:self-start">
          <ResultCard
            className="animate-lift"
            testTitle={testTitle}
            emoji={result.emoji}
            title={result.title}
            description={result.description}
            punchline={result.punchline}
            color={result.color}
          />
          <figcaption className={CAPTION}>친구가 공유한 결과</figcaption>
        </figure>

        <div className="lg:max-w-[560px] lg:pt-1.5">
          <p className="text-[15px] font-semibold text-text-muted">{testTitle}</p>
          <h1 className="mt-0.5 text-2xl leading-[1.35] font-extrabold tracking-[-0.025em] lg:mt-1.5 lg:text-[32px]">
            친구는 {result.title}
            {subjectParticle(result.title)} 나왔어요
          </h1>
          <p className={`mt-[18px] text-[17px] leading-[1.75] ${DUP}`}>{result.description}</p>
          <p className={`mt-3.5 text-[17px] leading-[1.55] font-bold ${DUP}`}>“{result.punchline}”</p>

          <div className="mt-[18px] lg:mt-7">
            <Link
              href={`/t/${slug}/play?f=${result.key}`}
              className={buttonClass("primary", { size: "lg", block: false }) + " max-lg:w-full"}
            >
              나도 해 보기
              <small className="text-sm font-medium text-[#C9C9CE]">{meta.join(" · ")}</small>
            </Link>
            <p className="mt-2.5 text-sm text-text-muted">끝나면 친구 결과랑 나란히 보여 줘요.</p>
          </div>

          <AdSlot />

          <h2 className={`mt-10 mb-1.5 ${SECTION_HEADING}`}>나올 수 있는 유형</h2>
          <p className="mb-3.5 text-sm text-text-muted">{results.length}가지 중 하나가 나와요</p>
          <ul className="grid grid-cols-2 gap-2 lg:grid-cols-3">
            {results.map((item) => {
              const isFriend = item.key === result.key;
              return (
                <li
                  key={item.key}
                  className={`flex items-center gap-2.5 rounded-xl border p-2.5 ${isFriend ? "border-text-primary" : "border-border"}`}
                >
                  <EmojiTile emoji={item.emoji} color={item.color} size={40} />
                  <span className="min-w-0">
                    {isFriend && <span className="block text-xs leading-[1.4] font-bold text-text-muted">친구 결과</span>}
                    <span className="block text-sm leading-[1.35] font-semibold">{item.title}</span>
                  </span>
                </li>
              );
            })}
          </ul>
          <Disclaimer className="mt-4" />
        </div>
      </div>

      {others.length > 0 && (
        <section aria-labelledby="more-heading" className="mx-auto max-w-[1040px] px-5 pb-[72px] lg:px-7 xl:px-8">
          <h2 id="more-heading" className={`mb-1.5 ${SECTION_HEADING}`}>
            다른 테스트
          </h2>
          <ul className="flex flex-col lg:grid lg:grid-cols-2 lg:gap-x-6">
            {others.slice(0, 4).map((item) => (
              <li key={item.href}>
                <TestRow item={item} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function OtherTests({ items }: { items: HubItem[] }) {
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="other-heading">
      <h2 id="other-heading" className={`mt-10 mb-1.5 ${SECTION_HEADING}`}>
        다른 테스트
      </h2>
      <ul className={TEST_LIST}>
        {items.map((item) => (
          <li key={item.href}>
            <TestRow item={item} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** 링크의 ?f=<결과 키>까지 읽는 결과 화면(D12). Suspense 안에서 쓴다. */
export function ResultViewWithFriend(props: ResultViewProps) {
  return <ResultView {...props} friendKey={useSearchParams().get("f")} />;
}
