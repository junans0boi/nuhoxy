/**
 * 방금 끝낸 테스트의 결과를 이 탭에만 남긴다. 결과 화면에서 "내 결과"와 점수를 보여 주는 데 쓴다.
 * 서버로 보내지 않는다. 처리방침의 "브라우저에 저장하는 정보"에 적혀 있다.
 */
export interface LastResult {
  result: string;
  /** 유형 일치도 1~10 */
  score: number;
}

/** 저장소가 막힌 브라우저에서도 화면 이동 동안은 유지된다. */
const memory = new Map<string, string>();
const storageKey = (slug: string) => `nuhoxy:result:${slug}`;

export function saveLastResult(slug: string, value: LastResult): void {
  const raw = JSON.stringify(value);
  memory.set(slug, raw);
  try {
    sessionStorage.setItem(storageKey(slug), raw);
  } catch {
    // memory만 쓴다.
  }
}

export function readLastResult(slug: string): string | null {
  try {
    return sessionStorage.getItem(storageKey(slug)) ?? memory.get(slug) ?? null;
  } catch {
    return memory.get(slug) ?? null;
  }
}

export function parseLastResult(raw: string | null): LastResult | null {
  try {
    const value = JSON.parse(raw ?? "null") as Partial<LastResult> | null;
    return typeof value?.result === "string" && typeof value.score === "number"
      ? { result: value.result, score: value.score }
      : null;
  } catch {
    return null;
  }
}
