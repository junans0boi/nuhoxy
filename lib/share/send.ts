/** 링크 보내기: 공유 창 → 없거나 실패하면 복사 → 복사도 막히면 직접 고르게 한다. */
import { copyText } from "./clipboard.ts";

/** closed: 공유 창을 닫았거나 이미 떠 있다. 오류가 아니다. manual: 주소를 화면에 보여 줘야 한다. */
export type SendResult = "sent" | "copied" | "closed" | "manual";

/** 공유 창을 그냥 닫았거나(AbortError), 이미 열린 창이 있어 또 열지 못했다(InvalidStateError). */
export const isClosed = (error: unknown): boolean =>
  error instanceof DOMException && (error.name === "AbortError" || error.name === "InvalidStateError");

export async function sendLink(data: { url: string; text: string }): Promise<SendResult> {
  if (navigator.share) {
    try {
      await navigator.share(data);
      return "sent";
    } catch (error) {
      if (isClosed(error)) return "closed";
    }
  }
  return (await copyText(data.url)) ? "copied" : "manual";
}
