"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { AdSlot } from "@/components/AdSlot";
import { SECONDARY_BUTTON } from "@/components/CopyButton";
import { ShareActions } from "@/components/ShareActions";
import { MINORITY_QUESTIONS } from "@/content/minority";
import { readAnswers, voteToken } from "@/lib/minority/client";
import { MIN_VOTES, type Choices, type QuestionReport, type Report } from "@/lib/minority/report";

type VoteResult = Report & { counted: number; changed: number };
/** status: 서버가 돌려준 상태 코드. 연결 오류면 0 */
type State = { data: VoteResult } | { error: string; status: number } | null;

const PRIMARY_LINK =
  "flex min-h-14 w-full items-center justify-center rounded-lg bg-accent px-4 text-lg font-extrabold text-bg";
const COLOR = "#C8FF00";

function comment(index: number | null): string {
  if (index === null) return "아직 표가 덜 모였어. 판정은 잠시 보류";
  if (index === 0) return "다수결이 사람이라면 바로 너";
  if (index <= 30) return "대체로 무난, 가끔 고집";
  if (index <= 60) return "다수와 소수를 넘나드는 경계인";
  return "대세는 남 얘기, 취향 확고한 마이웨이";
}

/** 문항별 판정. 소수파 쪽 비율은 내림하므로 두 비율이 같으면 정확히 반반이다. */
function verdict({ percent, minority }: QuestionReport): string {
  if (!percent) return "집계 중";
  if (minority) return "🙋 소수파";
  return percent[0] === percent[1] ? "반반" : "다수파";
}

const noSubscribe = () => () => {};

/** 지금 문항의 답만 골라낸다. 문항이 바뀌기 전에 저장한 답의 남은 키 때문에 서버가 거절하지 않게 한다. */
function parseChoices(raw: string): Choices | null {
  try {
    const value = JSON.parse(raw) as Choices;
    if (!MINORITY_QUESTIONS.every(({ id }) => value?.[id] === 0 || value?.[id] === 1)) return null;
    return Object.fromEntries(MINORITY_QUESTIONS.map(({ id }) => [id, value[id]]));
  } catch {
    return null;
  }
}

async function sendVote(answers: Choices): Promise<State> {
  try {
    const response = await fetch("/api/minority", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: voteToken(), answers }),
    });
    const body = await response.json();
    if (response.ok) return { data: body };
    return { error: body.error.message, status: response.status };
  } catch {
    return { error: "연결이 불안정해요. 잠시 후 다시 시도해 주세요.", status: 0 };
  }
}

function Result({ choices }: { choices: Choices }) {
  const [state, setState] = useState<State>(null);
  const [attempt, setAttempt] = useState(0);

  // 다시 보내도 표는 늘지 않으므로(서버가 막는다) 새로고침과 재시도에 그대로 쓴다.
  useEffect(() => {
    let cancelled = false;
    sendVote(choices).then((next) => !cancelled && setState(next));
    return () => {
      cancelled = true;
    };
  }, [choices, attempt]);

  if (!state) {
    return (
      <p role="status" className="py-24 text-center text-text-muted">
        투표를 모아 보는 중…
      </p>
    );
  }

  if ("error" in state) {
    return (
      <div className="flex flex-col gap-4 py-16 text-center">
        <p role="alert">{state.error}</p>
        {/* 요청 제한(429)은 내일까지 풀리지 않고, 잘못된 답(400)은 다시 보내도 같으므로 재시도를 주지 않는다. */}
        {state.status === 400 ? (
          <Link href="/t/minority/play" className={`${SECONDARY_BUTTON} flex items-center justify-center`}>
            처음부터 다시 하기
          </Link>
        ) : state.status !== 429 ? (
          <button
            type="button"
            onClick={() => {
              setState(null);
              setAttempt(attempt + 1);
            }}
            className={SECONDARY_BUTTON}
          >
            다시 시도
          </button>
        ) : null}
      </div>
    );
  }

  const { changed, eligible, minority, index, questions } = state.data;
  const title = index === null ? "소수파 지수 집계 중" : `소수파 지수 ${index}%`;
  const detail =
    index === null
      ? `문항마다 ${MIN_VOTES}표가 모이면 공개돼요. 나중에 다시 하면 그때까지 모인 표로 계산해요.`
      : `비율이 공개된 ${eligible}문항 중 ${minority}문항에서 소수파`;

  return (
    <>
      <article className="rounded-2xl border-2 border-accent bg-surface px-5 py-8 text-center">
        <p className="text-sm text-text-muted">소수파 밸런스게임</p>
        <p className="mt-4 text-7xl" aria-hidden>
          ⚖️
        </p>
        <h1 className="mt-4 text-3xl font-extrabold">{title}</h1>
        <p className="mt-3 text-sm text-text-muted">{detail}</p>
        <p className="mt-5 text-lg font-extrabold text-accent">“{comment(index)}”</p>
      </article>

      {changed > 0 && (
        <p className="mt-3 text-center text-sm text-text-muted">
          바꾼 답 {changed}개는 집계에 반영되지 않아요. 처음 고른 답이 남아 있어요.
        </p>
      )}

      <ol className="mt-6 flex flex-col gap-3">
        {MINORITY_QUESTIONS.map((question, i) => {
          const report = questions.find((item) => item.id === question.id);
          if (!report) return null;
          return (
            <li key={question.id} className="rounded-lg border border-border p-4">
              <p className="text-sm text-text-muted">
                {i + 1}. {question.text}
              </p>
              <ul className="mt-2 flex flex-col gap-2">
                {question.options.map((option, side) => {
                  const mine = choices[question.id] === side;
                  return (
                    <li key={option} className="relative overflow-hidden rounded bg-surface px-3 py-2">
                      {report.percent && (
                        <span
                          aria-hidden
                          className={`absolute inset-y-0 left-0 ${mine ? "bg-accent/25" : "bg-border"}`}
                          style={{ width: `${report.percent[side]}%` }}
                        />
                      )}
                      <span className="relative flex items-center justify-between gap-3 text-sm">
                        <span className={mine ? "font-extrabold" : ""}>
                          {option}
                          {mine && <span className="ml-2 text-xs text-accent">내 선택</span>}
                        </span>
                        {report.percent && <span className="font-grotesk">{report.percent[side]}%</span>}
                      </span>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-2 text-right text-xs text-text-muted">
                {verdict(report)}
              </p>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-center text-xs leading-5 text-text-muted">
        비율은 이 게임에 지금까지 투표한 사람 기준이에요. {MIN_VOTES}표 미만 문항은 지수에서 빠져요.
      </p>

      <div className="mt-6 flex flex-col gap-3">
        <ShareActions
          slug="minority"
          shareUrl="/t/minority"
          shareText={index === null ? "너는 어느 쪽 고를래?" : `내 소수파 지수 ${index}%. 너는 정상이야?`}
          fileName="nuhoxy-minority"
          card={{
            eyebrow: "소수파 밸런스게임",
            emoji: "⚖️",
            title,
            score: index === null ? undefined : detail,
            description: index === null ? "너는 어느 쪽을 고를래?" : undefined,
            punchline: comment(index),
            color: COLOR,
          }}
        />
        <Link href="/t/minority/play" className={`${SECONDARY_BUTTON} flex items-center justify-center`}>
          다시 하기
        </Link>
      </div>
      <AdSlot />
    </>
  );
}

/** 방금 고른 답을 읽어 투표하고 결과를 보여 준다. 답이 없으면 시작 화면으로 안내한다. */
export function MinorityResult() {
  // undefined: 아직 브라우저에서 읽기 전
  const raw = useSyncExternalStore<string | null | undefined>(noSubscribe, readAnswers, () => undefined);
  const choices = useMemo(() => (raw ? parseChoices(raw) : null), [raw]);

  if (raw === undefined) return null;
  if (!choices) {
    return (
      <div className="py-16 text-center">
        <h1 className="mb-6 text-2xl font-extrabold">아직 고른 답이 없어요</h1>
        <Link href="/t/minority" className={PRIMARY_LINK}>
          나도 해보기
        </Link>
      </div>
    );
  }
  return <Result choices={choices} />;
}
