/**
 * 대결: 친구가 보낸 결과 링크(`/t/<slug>/r/<key>?vs=<key>`)로 와서 같은 편을 끝내면 두 결과를 한 장에 놓는다.
 * 유형·단계 편만 한다. 친구 결과 key는 이 탭에만(sessionStorage) 두고 서버로 보내지 않는다.
 * ?vs=는 "친구가 보낸 도전"이라는 표시다. 그래서 받은 사람 보관함에 같은 결과가 있어도 내 결과로 보지 않는다.
 */
import type { ColorKey, Face, Item, ItemKind } from "../content/types.ts";
import { read, write } from "./storage.ts";

export const VERSUS_PARAM = "vs";

/** 대결을 붙이는 형식. 맞히기·모의고사·운세는 견줄 결과가 이름 하나가 아니라 뺀다. */
export const canVersus = (kind: ItemKind): kind is "type" | "level" => kind === "type" || kind === "level";

/**
 * 주소의 ?vs= 값을 받아들일지. 이 편의 결과 key가 아니면(없는 key, 다른 편의 key, 빈 값) null
 * @param keys 받아들일 결과 key. 결과 주소에서는 그 주소의 결과 하나만 넘긴다.
 */
export function parseVersus(raw: string | null | undefined, kind: ItemKind, keys: readonly string[]): string | null {
  return raw && canVersus(kind) && keys.includes(raw) ? raw : null;
}

/** 보낼 결과 주소. 유형·단계 편은 내 결과 key를 ?vs=로 붙여, 받은 사람이 끝내면 두 결과가 한 장에 나온다. */
export function resultLink(slug: string, kind: ItemKind, key: string): string {
  const path = `/t/${slug}/r/${key}`;
  return canVersus(kind) ? `${path}?${VERSUS_PARAM}=${encodeURIComponent(key)}` : path;
}

const storeKey = (slug: string) => `play:versus:${slug}`;

/** 이 탭에 둔 친구 결과 key. 검사하지 않은 값이라 parseVersus로 다시 본다. */
export const readVersus = (slug: string): string | null => read("sessionStorage", storeKey(slug));

/** 친구 결과 key를 이 탭에 둔다. 시작해도 지우지 않아 끝낼 때까지 남는다. 새로 둔 것이면 true */
export function keepVersus(slug: string, key: string): boolean {
  if (readVersus(slug) === key) return false;
  write("sessionStorage", storeKey(slug), key);
  return true;
}

/** 대결 한 장에 필요한 결과의 칸. 화면에 넘길 때 결과 글은 빼고 이것만 넘긴다. */
export interface VersusResult {
  key: string;
  title: string;
  face: Face;
  color: ColorKey;
}

/** 결과 목록에서 대결에 쓸 칸만 남긴다. 단계 편은 목록 순서가 곧 단계다(lib/card/spec.ts의 stageLabel). */
export const versusResults = (item: Item): VersusResult[] => item.results.map(({ key, title, face, color }) => ({ key, title, face, color }));

export interface Versus {
  me: VersusResult;
  friend: VersusResult;
  same: boolean;
  /** 크게 쓰는 한 줄 */
  headline: string;
  /** 그 아래 작은 한 줄. 누가 이겼는지는 적지 않는다. */
  line: string;
}

/**
 * 두 결과를 견준다. 결과가 이 편에 없으면 null
 * 낮게 나온 쪽이 놀림감이 되지 않게 단계 편도 "몇 단계 차이"만 적고 누가 위인지는 적지 않는다.
 */
export function compareResults(kind: ItemKind, results: readonly VersusResult[], mine: string, friend: string): Versus | null {
  const a = results.findIndex((result) => result.key === mine);
  const b = results.findIndex((result) => result.key === friend);
  if (a === -1 || b === -1 || !canVersus(kind)) return null;
  const [me, them] = [results[a], results[b]];
  if (a === b) return { me, friend: them, same: true, headline: `둘 다 ‘${me.title}’`, line: "들킨 것까지 똑같다" };
  if (kind === "level") return { me, friend: them, same: false, headline: `${Math.abs(a - b)}단계 차이`, line: "누가 더 들켰는지는 둘만 안다" };
  return { me, friend: them, same: false, headline: "서로 다르게 들켰다", line: "둘 다 들킨 건 마찬가지" };
}
