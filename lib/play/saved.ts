/**
 * 보관함: 이 기기에서 나온 결과의 목록(localStorage). 결과 key와 날짜, 모의고사면 맞힌 개수, 맞히기면 누가 맞혔는지만 남긴다.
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
  /** 모의고사에서 맞힌 개수 */
  score?: number;
  /** 친구 맞히기에서 친구가 내 답을 맞힌 결과 */
  byFriend?: boolean;
}

/** 실제로 있는 날짜인가. "2026-99-99"나 "2026-02-30"은 아니다. */
function isDate(date: unknown): date is string {
  if (typeof date !== "string" || !/^\d{4}-\d\d-\d\d$/.test(date)) return false;
  const time = Date.parse(`${date}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(date);
}

/** 저장된 이름으로 목록을 찾는다. "constructor"처럼 객체에 처음부터 있는 이름은 없는 것으로 본다. */
export const lookUp = <T>(record: Readonly<Record<string, T>>, name: string): T | undefined =>
  Object.hasOwn(record, name) ? record[name] : undefined;

/** localStorage의 이름. 결과 화면의 첫 그림을 고르는 스크립트(store.ts의 ownScript)도 읽는다. */
export const SAVED_KEY = "play:saved";
const KEY = SAVED_KEY;

export const readSaved = (): string | null => read("localStorage", KEY);

/** 새것부터. 모양이 틀린 것은 버린다. */
export function parseSaved(raw: string | null): SavedResult[] {
  const value = parse(raw);
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry: Partial<SavedResult> | null) => {
    const { slug, key, date, score, byFriend } = entry ?? {};
    if (typeof slug !== "string" || typeof key !== "string" || !isDate(date)) return [];
    return [{ slug, key, date, ...(Number.isInteger(score) && { score }), ...(byFriend === true && { byFriend }) }];
  });
}

type Kept = Pick<SavedResult, "slug" | "key" | "byFriend">;

/** 이름이 같아도 내가 맞힌 결과와 친구가 맞힌 결과는 다른 것이다. */
const without = ({ slug, key, byFriend = false }: Kept) =>
  parseSaved(readSaved()).filter((entry) => entry.slug !== slug || entry.key !== key || (entry.byFriend ?? false) !== byFriend);

/** 맨 앞에 더한다. 같은 결과가 또 나오면 날짜와 맞힌 개수가 새로워진다. */
export const addSaved = (result: Omit<SavedResult, "date">, now?: Date): void =>
  write("localStorage", KEY, JSON.stringify([{ ...result, date: kstDate(now) }, ...without(result)]));

export const removeSaved = (kept: Kept): void => write("localStorage", KEY, JSON.stringify(without(kept)));

/** 목록을 통째로 바꾼다. 보관함 링크를 합칠 때 쓴다. */
export const replaceSaved = (list: readonly SavedResult[]): void => write("localStorage", KEY, JSON.stringify(list));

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
