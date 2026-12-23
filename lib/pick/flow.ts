/** 링크의 코드와 이 기기의 기록으로 어떤 화면을 보여 줄지 정한다. 화면 없이 테스트할 수 있게 순수 함수로 둔다. */
import { stageFor } from "../content/score.ts";
import { countHits, decodeQuiz, decodeSheet, encodeQuiz, encodeSheet, type Quiz, QUESTIONS, SALTS, type Sheet, type Side } from "./code.ts";
import type { Device } from "./device.ts";

/** 맞힐 문제 하나 */
export interface Challenge {
  quiz: Quiz;
  /** 문제 코드 */
  code: string;
  /** 이미 아는 내 답. 있으면 다시 묻지 않는다. */
  mine?: Quiz;
  /** 상대가 앞서 mine을 맞힌 개수 */
  back?: number;
  /** 문제를 낸 사람의 기기를 친구가 받아 들고 맞히는 중. 이 기기에 남기지 않는다. */
  here: boolean;
}

export type PlayView =
  /** 내 답 고르기 */
  | { name: "pick" }
  /** 코드가 깨졌거나 버전이 다르다 */
  | { name: "broken" }
  /** 내가 낸 문제다. 친구에게 보내는 화면 */
  | { name: "send"; quiz: Quiz; code: string }
  /** 친구 문제. done은 이 기기에서 이미 만든 채점표 코드 */
  | { name: "guess"; challenge: Challenge; done?: string };

type Params = Pick<URLSearchParams, "get">;

/** ?q=(1부터)의 문항 번호(0부터). 없으면 null이고, 링크나 소개 화면에서 새로 들어온 것이다. */
export function stepOf(params: Params): number | null {
  const q = params.get("q");
  return q === null ? null : Math.max(0, Math.trunc(Number(q)) - 1) || 0;
}

/** /play의 쿼리 → 화면 */
export function playView(params: Params, device: Device, version: number): PlayView {
  const [p, s] = [params.get("p"), params.get("s")];
  if (p === null && s === null) return { name: "pick" };

  // ?s=는 받은 채점표에 담긴 친구의 답을 이어서 맞히는 길이다.
  const sheet = s === null ? null : decodeSheet(s, version);
  const quiz = s === null ? decodeQuiz(p, version) : sheet?.mine;
  if (!quiz) return { name: "broken" };

  const code = encodeQuiz(quiz, version);
  // 이 기기에서 낸 문제가 아니면 폰을 건네받은 것이 아니라 그 화면의 주소를 받은 친구다.
  const own = device.quizzes.includes(code);
  const here = own && params.get("here") !== null;
  if (own && !here) return { name: "send", quiz, code };

  const challenge: Challenge = { quiz, code, here };
  const latest = decodeQuiz(device.quizzes[0], version);
  if (!here && latest) challenge.mine = latest;
  // 채점표를 받은 사람. 단체방의 다른 사람이면 자기 답만 쓰고 점수는 잇지 않는다.
  if (sheet && isMyQuiz(sheet.quiz, device, version)) {
    challenge.mine = sheet.quiz;
    challenge.back = countHits(sheet);
  }
  const done = here ? undefined : device.sheets.find((old) => {
    const seen = decodeSheet(old, version);
    return seen && encodeQuiz(seen.quiz, version) === code;
  });
  return { name: "guess", challenge, ...(done && { done }) };
}

const isMyQuiz = (quiz: Quiz, device: Device, version: number) => device.quizzes.includes(encodeQuiz(quiz, version));

/**
 * owner: 이 기기에서 낸 문제의 채점표를 받은 사람. guesser: 이 기기에서 맞혀서 보내 줄 사람.
 * stranger: 단체방의 다른 사람이거나, 두 사람 중 하나가 다른 브라우저로 연 것이다. 주소만으로는 가릴 수 없다.
 */
export type Role = "owner" | "guesser" | "stranger";
export function sheetRole(sheet: Sheet, device: Device, version: number): Role {
  if (isMyQuiz(sheet.quiz, device, version)) return "owner";
  return device.sheets.includes(encodeSheet(sheet, version)) ? "guesser" : "stranger";
}

/** 맞히다 만 친구 문제가 아직 유효하면 그 쿼리 */
export function resumable(query: string | null, device: Device, version: number): string | null {
  const view = query === null ? null : playView(new URLSearchParams(query), device, version);
  return view?.name === "guess" && !view.done ? query : null;
}

/** 다시 보낼 수 있는, 이 기기에서 가장 최근에 낸 문제의 코드 */
export const lastQuiz = (device: Device, version: number): string | undefined =>
  device.quizzes.find((code) => decodeQuiz(code, version) !== null);

/** 이 기기에서 맞혔거나 받은 채점표 가운데 이 결과가 나온 가장 새것. 보관함에서 결과를 열 때 쓰고, 그때는 누가 맞혔는지(?by=)도 본다. */
export const sheetFor = (resultKey: string, results: readonly { key: string; min: number }[], device: Device, version: number, by?: string | null): string | undefined =>
  device.sheets.find((code) => {
    const sheet = decodeSheet(code, version);
    if (sheet && by && isMyQuiz(sheet.quiz, device, version) !== (by === "friend")) return false;
    return sheet && stageFor(results, countHits(sheet)).key === resultKey;
  });

/** 새로 고른 답으로 문제를 만든다. 방금 낸 문제와 답이 같으면 링크도 그대로다. */
export function makeQuiz(picks: readonly Side[], device: Device, version: number, random = Math.random): Quiz {
  const latest = decodeQuiz(device.quizzes[0], version);
  if (latest?.picks.join() === picks.join()) return latest;
  return { picks, salt: Math.floor(random() * SALTS) };
}

export const makeSheet = ({ quiz, mine, back }: Challenge, guesses: readonly Side[], added?: Quiz): Sheet => {
  const own = added ?? mine;
  return { quiz, guesses, ...(own && { mine: own }), ...(own && back !== undefined && { back }) };
};

/** 채점표 주소. 결과 화면이라 대화방 미리보기에 결과 이름이 나온다. */
export function sheetPath(slug: string, results: readonly { key: string; min: number }[], sheet: Sheet, version: number): string {
  return `/t/${slug}/r/${stageFor(results, countHits(sheet)).key}?s=${encodeSheet(sheet, version)}`;
}

/** 채점표를 보낼 때 링크와 같이 가는 말 */
/**
 * 맞힌 개수 한 줄. 결과 화면과 저장 이미지가 같은 말을 쓴다. 누가 누구의 답을 맞혔는지는 보는 사람에 따라 적는다.
 * @param role 모르면 null. 폰을 돌려주기 전의 화면도 누가 보는지 몰라 null이다.
 */
export function hitLabel(hits: number, role: Role | null): string {
  const count = `${QUESTIONS}개 중 ${hits}개 맞힘`;
  return role === "guesser" ? `친구 답 ${count}` : role === "owner" ? `친구가 내 답 ${count}` : count;
}

export function sheetMessage(sheet: Sheet): string {
  const hits = countHits(sheet);
  if (sheet.back !== undefined) return `너는 ${sheet.back}개, 나는 ${hits}개 맞혔어. 채점표 봐`;
  const score = hits === QUESTIONS ? "나 5개 다 맞혔어" : hits === 0 ? "나 하나도 못 맞혔어" : `나 5개 중에 ${hits}개 맞혔어`;
  return sheet.mine ? `${score}. 이번엔 네가 내 답 맞혀 봐` : `${score}. 채점표 봐`;
}
