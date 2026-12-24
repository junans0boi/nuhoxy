"use client";

import Link from "next/link";
import { Section } from "@/components/result/Section";
import { useChosenSpicy } from "@/components/result/Spicy";
import { type ResultView, useResultView } from "@/components/result/useResultView";
import { VersusInvite } from "@/components/result/VersusInvite";
import { VersusSides } from "@/components/result/VersusSides";
import { ShareActions } from "@/components/ShareActions";
import { buttonClass, SHEET } from "@/components/ui";
import type { CardSpec } from "@/lib/card/layout";
import type { ItemKind } from "@/lib/content/types";
import { type ScoreRange, scoreLabel } from "@/lib/play/exam";
import { clearAnswers } from "@/lib/play/store";
import { canVersus, resultLink } from "@/lib/play/versus";

interface Props {
  slug: string;
  kind: ItemKind;
  resultKey: string;
  /** 모의고사면 이 등급의 점수 범위 */
  exam?: ScoreRange;
}

/** "2026-12-22" → "12월 22일" */
const monthAndDay = (date: string) => `${date.split("-").slice(1).map(Number).join("월 ")}일`;

/** 링크로 온 사람에게 이 결과가 누구 것인지 알리는 한마디 */
function visitorLine(kind: ItemKind, { score, forYou }: ResultView, exam?: ScoreRange): string {
  if (forYou) return "친구가 내 생일로 봐 준 운세예요. 생일을 넣으면 돈, 일, 연애까지 나와요.";
  if (kind === "fortune") return "친구가 보낸 운세예요. 내 운세는 어떨까요?";
  if (!exam) return "친구가 받은 결과예요. 나는 뭐가 나올까요?";
  return `${score === undefined ? "친구가 받은 결과예요" : `친구는 ${exam.total}문항 중 ${score}개 맞혔어요`}. 나는 몇 개나 맞힐까요?`;
}

const PlayLink = ({ slug, kind, forYou }: { slug: string; kind: ItemKind; forYou: boolean }) => (
  <Link href={`/t/${slug}/play`} className={buttonClass("ink")}>
    {forYou ? "돈, 일, 연애까지 보기" : kind === "fortune" ? "내 운세 보기" : "나도 해 보기"}
  </Link>
);

/**
 * 이 기기에서 나온 결과면 공유, 저장, 다시 하기를 보여 준다. 저장 이미지에는 내가 고른 답과 맞힌 개수가 더 들어간다.
 * 링크로 온 사람에게는 "나도 해 보기"가 먼저다. 서버는 누구인지 모르므로 이쪽으로 그린다.
 */
export function ResultActions({ slug, kind, resultKey, exam, shareText, card }: Props & { shareText: string; card: CardSpec }) {
  const view = useResultView(slug, resultKey, exam);
  const { own, score, forYou } = view;
  // 매운맛을 고른 채 저장하면 저장 그림에도 매운맛이 찍힌다.
  const spicy = useChosenSpicy(slug);

  if (!own) {
    return (
      <div className={`${SHEET} p-4`}>
        <VersusInvite slug={slug} kind={kind} resultKey={resultKey} title={card.title}>
          <p className="mb-3 text-center leading-[1.5] font-bold text-balance">{visitorLine(kind, view, exam)}</p>
        </VersusInvite>
        <PlayLink slug={slug} kind={kind} forYou={forYou} />
      </div>
    );
  }

  const path = `/t/${slug}/r/${resultKey}`;
  const fileName = `${slug}-${resultKey}`;
  if (own.friend) {
    // 받는 사람에게는 자기 운세다. 생일이나 돈, 일, 연애가 몇 번째 글인지는 주소에 넣지 않는다.
    return (
      <Section title="친구한테 알려 주기">
        <div className={`${SHEET} p-4`}>
          <ShareActions slug={slug} card={card} shareUrl={`${path}?for=you`} shareText="네 것도 대신 봤는데 이거 나왔어" fileName={fileName} />
        </div>
      </Section>
    );
  }
  const scored = exam && score !== undefined ? { path: `${path}?n=${score}`, label: scoreLabel(exam.total, score) } : null;
  return (
    <Section title={kind === "fortune" ? "친구한테도 보여 주기" : "친구도 조사해 보기"} note={own.savedOn && `${monthAndDay(own.savedOn)}에 내가 받은 결과예요`}>
      <div className={`${SHEET} p-4`}>
        {/* 운세는 겨루는 것이 아니라 나란히 놓지 않는다. */}
        {kind !== "fortune" && (
          <div className="mb-4">
            <p className="mb-3 text-[0.9375rem] leading-[1.5] text-muted">
              {canVersus(kind) ? "링크를 받은 친구가 끝내면 두 결과가 나란히 나와요." : "친구는 몇 개나 맞힐까요?"}
            </p>
            <VersusSides me={card.title} />
          </div>
        )}
        <ShareActions
          slug={slug}
          card={{ ...card, ...(scored && { label: scored.label }), ...(own.reason && { answer: own.reason }), ...(spicy && { spicy }) }}
          shareUrl={scored?.path ?? resultLink(slug, kind, resultKey)}
          shareText={scored ? `${scored.label}. ${shareText}` : shareText}
          fileName={fileName}
        />
      </div>
      <p className="mt-2 text-center">
        <Link
          href={`/t/${slug}/play`}
          onClick={() => clearAnswers(slug)}
          className="inline-flex min-h-11 items-center font-bold underline underline-offset-4"
        >
          다시 하기
        </Link>
      </p>
    </Section>
  );
}

/** 해설을 끝까지 읽은, 링크로 온 사람에게 한 번 더 권한다. */
export function VisitorLink({ slug, kind, resultKey, exam }: Props) {
  const { own, forYou } = useResultView(slug, resultKey, exam);
  if (own) return null;
  return (
    <div className="mt-8">
      <PlayLink slug={slug} kind={kind} forYou={forYou} />
    </div>
  );
}
