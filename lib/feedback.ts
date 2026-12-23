/**
 * 의견 보내기(/feedback)의 규칙. 화면의 글자 수와 서버 검사가 같은 셈을 쓰도록 브라우저와 서버가 함께 쓴다.
 * 이름, 연락처, IP는 받지도 저장하지도 않는다.
 */

/** 저장하는 값 → 화면에 보이는 이름. 순서대로 버튼이 놓인다. */
export const FEEDBACK_KINDS = {
  idea: "새 테스트 제안",
  fix: "고칠 점·틀린 곳",
  other: "그 밖에",
} as const;

export type FeedbackKind = keyof typeof FEEDBACK_KINDS;

export const isFeedbackKind = (value: unknown): value is FeedbackKind =>
  typeof value === "string" && Object.hasOwn(FEEDBACK_KINDS, value);

export const FEEDBACK_MIN = 5;
export const FEEDBACK_MAX = 500;

/** 사람을 거르는 빈칸의 이름. 화면에서 숨겨 두어 사람은 비워 두고, 칸을 모두 채우는 프로그램만 채운다. */
export const HONEYPOT = "website";

/**
 * 저장하고 셀 글. 줄바꿈과 ZWJ(이모지 잇기)만 남기고 제어 문자와 보이지 않는 서식 문자(글 방향 바꾸기 등)를 지운다.
 * 맥에서 쓴 한글이 자모로 나뉘어 오면(NFD) 합쳐서 센다. 빈 줄은 하나까지만 둔다.
 */
export function cleanFeedback(raw: string): string {
  return raw
    .normalize("NFC")
    .replace(/\r\n?|[\u2028\u2029]/g, "\n")
    .replace(/\t/g, " ")
    .replace(/(?![\n\u200D])[\p{Cc}\p{Cf}]/gu, "")
    .replace(/[^\S\n]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** 글자 수. 이모지 하나를 둘로 세지 않게 코드 포인트로 센다. */
export const feedbackLength = (text: string): number => [...text].length;

/** 글이 맞지 않으면 화면에 보여 줄 말, 맞으면 null. text는 cleanFeedback을 거친 것 */
export function feedbackTextProblem(text: string): string | null {
  const length = feedbackLength(text);
  if (length < FEEDBACK_MIN) return `${FEEDBACK_MIN}자 이상 적어 주세요.`;
  if (length > FEEDBACK_MAX) return `${FEEDBACK_MAX}자까지 적을 수 있어요. 지금 ${length}자예요.`;
  return null;
}
