/**
 * 보관함: 이 기기에서 나온 결과의 목록(localStorage). 결과 key와 날짜만 남긴다.
 * 고른 답, 생년월일, 이유는 넣지 않는다.
 */
import { kstDate } from "../time.ts";
import { parse, read, subscribe, write } from "./storage.ts";

export interface SavedResult {
  /** 콘텐츠 slug */
  slug: string;
  /** 결과 key */
  key: string;
  /** 나온 날(KST), YYYY-MM-DD */
  date: string;
}

const KEY = "play:saved";

export const readSaved = (): string | null => read("localStorage", KEY);

/** 새것부터. 모양이 틀린 것은 버린다. */
export function parseSaved(raw: string | null): SavedResult[] {
  const value = parse(raw);
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry: Partial<SavedResult> | null) => {
    const { slug, key, date } = entry ?? {};
    const valid = typeof slug === "string" && typeof key === "string" && typeof date === "string" && /^\d{4}-\d\d-\d\d$/.test(date);
    return valid ? [{ slug, key, date }] : [];
  });
}

const without = (slug: string, key: string) =>
  parseSaved(readSaved()).filter((entry) => entry.slug !== slug || entry.key !== key);

/** 맨 앞에 더한다. 같은 결과가 또 나오면 날짜만 새로워진다. */
export const addSaved = (slug: string, key: string, now?: Date): void =>
  write("localStorage", KEY, JSON.stringify([{ slug, key, date: kstDate(now) }, ...without(slug, key)]));

export const removeSaved = (slug: string, key: string): void =>
  write("localStorage", KEY, JSON.stringify(without(slug, key)));

export const clearSaved = (): void => write("localStorage", KEY, null);

/** 지우기 전의 값(readSaved)으로 되돌린다. */
export const restoreSaved = (raw: string | null): void => write("localStorage", KEY, raw);

/** 다른 탭에서 바뀐 것까지 듣는다. */
export function subscribeSaved(listener: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY || event.key === null) listener();
  };
  const unsubscribe = subscribe(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    unsubscribe();
    window.removeEventListener("storage", onStorage);
  };
}
