/**
 * 브라우저 저장소를 읽고 쓰는 한 곳. 저장소가 막혔거나 꽉 찼으면 그 값만 메모리에 두어,
 * 화면을 옮겨 다니는 동안은 이어진다. 서버로 보내지 않는다.
 */
type Area = "sessionStorage" | "localStorage";

/** 저장소에 쓰지 못한 값. null은 지우지 못한 값이다. */
const memory = new Map<string, string | null>();
const listeners = new Set<() => void>();

export function read(area: Area, key: string): string | null {
  const held = memory.get(key);
  if (held !== undefined) return held;
  try {
    return globalThis[area].getItem(key);
  } catch {
    return null;
  }
}

export function write(area: Area, key: string, value: string | null): void {
  try {
    if (value === null) globalThis[area].removeItem(key);
    else globalThis[area].setItem(key, value);
    memory.delete(key);
  } catch {
    memory.set(key, value);
  }
  listeners.forEach((listener) => listener());
}

/** useSyncExternalStore용. 이 탭에서 값이 바뀌면 부른다. */
export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function parse(raw: string | null): unknown {
  try {
    return JSON.parse(raw ?? "null");
  } catch {
    return null;
  }
}

let keeps: boolean | undefined;

/** 창을 닫아도 남는 저장소를 쓸 수 있는가. 한 번만 확인한다. */
export function canKeep(): boolean {
  if (keeps === undefined) {
    try {
      localStorage.setItem("play:probe", "1");
      localStorage.removeItem("play:probe");
      keeps = true;
    } catch {
      keeps = false;
    }
  }
  return keeps;
}
