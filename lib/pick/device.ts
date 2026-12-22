/**
 * 이 기기에서 낸 문제와 채점한 문제의 코드. localStorage에만 두고 서버로 보내지 않는다.
 * 대화방에서 링크를 누르면 늘 새 탭이라, 탭 저장소만으로는 자기가 낸 문제를 알아보지 못한다.
 * 저장소가 막힌 브라우저에서도 화면을 옮겨 다니는 동안은 메모리로 유지된다.
 */

/** 코드 목록. 새것이 앞에 온다. */
export interface Device {
  /** 내 답으로 만든 문제 */
  quizzes: readonly string[];
  /** 내가 맞혔거나 친구에게서 받은 채점표. 문제가 quizzes에 있으면 받은 것이다. */
  sheets: readonly string[];
}

const KEEP = 20;
const memory = new Map<string, string>();
const listeners = new Set<() => void>();
const keyOf = (slug: string) => `pick:${slug}`;

/** useSyncExternalStore용. 같은 브라우저의 다른 탭에서 바뀌어도 부른다. */
export function subscribeDevice(listener: () => void): () => void {
  listeners.add(listener);
  globalThis.addEventListener?.("storage", listener);
  return () => {
    listeners.delete(listener);
    globalThis.removeEventListener?.("storage", listener);
  };
}

export function readDevice(slug: string): string | null {
  try {
    return localStorage.getItem(keyOf(slug)) ?? memory.get(keyOf(slug)) ?? null;
  } catch {
    return memory.get(keyOf(slug)) ?? null;
  }
}

/** 깨진 값은 없는 것으로 본다. */
export function parseDevice(raw: string | null): Device {
  let value: Partial<Record<keyof Device, unknown>> | null = null;
  try {
    value = JSON.parse(raw ?? "null");
  } catch {
    // 아래에서 빈 목록이 된다.
  }
  const codes = (list: unknown) => (Array.isArray(list) ? list.filter((code) => typeof code === "string") : []);
  return { quizzes: codes(value?.quizzes), sheets: codes(value?.sheets) };
}

export function remember(slug: string, list: keyof Device, code: string): void {
  const device = parseDevice(readDevice(slug));
  restoreDevice(slug, JSON.stringify({ ...device, [list]: [code, ...device[list].filter((old) => old !== code)].slice(0, KEEP) }));
}

/** 앞서 readDevice로 읽어 둔 값으로 되돌린다. */
export function restoreDevice(slug: string, raw: string | null): void {
  const next = raw ?? "{}";
  memory.set(keyOf(slug), next);
  try {
    localStorage.setItem(keyOf(slug), next);
  } catch {
    // 메모리만 쓴다.
  }
  listeners.forEach((listener) => listener());
}
