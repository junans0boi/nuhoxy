/**
 * 보관함 링크: 보관함 목록을 주소의 # 뒤에 담아 다른 브라우저로 옮긴다. # 뒤는 서버로 가지 않는다.
 *
 * 형식(1판): "1" 다음에 콘텐츠마다 slug와 결과들을 "_"로 이어 붙인다.
 *   결과 = ("K" 내 결과 | "F" 친구가 맞힌 결과) key "D" 날짜 ["S" 맞힌 개수]
 *   날짜는 2026-01-01부터 며칠째인지, 숫자는 36진법 소문자다.
 *   예: 1dopamineKstickerD9w_exam-weekKsummaryD9wSd
 * slug와 key는 소문자·숫자·"-"뿐이라 대문자와 "_"를 구분 글자로 쓴다. 모두 base64url 글자라
 * 주소에서 바뀌지 않고, 다시 base64로 감싸면 1/3이 길어져서 감싸지 않는다.
 */
import { kstDate } from "../time.ts";
import { fitScore, type ScoreRange } from "./exam.ts";
import { parseSaved, readSaved, replaceSaved, type SavedResult } from "./saved.ts";

const VERSION = "1";
/** 한 링크에서 가져오는 결과의 상한 */
export const LINK_LIMIT = 200;
/** 이보다 긴 링크는 읽지 않는다. 결과 200개가 다 다른 콘텐츠여도 넘지 않는 길이다. */
const MAX_LENGTH = 16_000;
const DAY_MS = 24 * 60 * 60 * 1000;
const BASE = Date.UTC(2026, 0, 1);

/** 이 사이트에 있는 결과인가. pick은 친구 맞히기, range는 모의고사 등급의 점수 범위 */
export type Known = (slug: string, key: string) => { pick?: boolean; range?: ScoreRange } | undefined;

const dayOf = (date: string) => (Date.parse(`${date}T00:00:00Z`) - BASE) / DAY_MS;
const dateOf = (day: number) => new Date(BASE + day * DAY_MS).toISOString().slice(0, 10);

/** 같은 결과인가. 보관함과 같이 내 것과 친구가 맞힌 것은 다르다. */
const idOf = ({ slug, key, byFriend }: SavedResult) => `${slug}/${key}/${byFriend === true}`;

/** 새것부터 놓인 목록을 링크의 # 뒤로. 2026년보다 앞선 날짜는 담지 못해 뺀다. */
export function encodeSavedLink(entries: readonly SavedResult[]): string {
  const groups = new Map<string, string>();
  let count = 0;
  for (const { slug, key, date, score, byFriend } of entries) {
    const day = dayOf(date);
    if (!Number.isInteger(day) || day < 0 || count >= LINK_LIMIT) continue;
    const scored = typeof score === "number" && Number.isInteger(score) && score >= 0 && score < 36 * 36 ? `S${score.toString(36)}` : "";
    groups.set(slug, `${groups.get(slug) ?? ""}${byFriend ? "F" : "K"}${key}D${day.toString(36)}${scored}`);
    count++;
  }
  return VERSION + [...groups].map(([slug, results]) => slug + results).join("_");
}

const GROUP = /^([a-z][a-z0-9-]{0,31})((?:[KF][a-z0-9][a-z0-9-]{0,31}D[0-9a-z]{1,4}(?:S[0-9a-z]{1,2})?)+)$/;
const RESULT = /([KF])([a-z0-9][a-z0-9-]{0,31})D([0-9a-z]{1,4})(?:S([0-9a-z]{1,2}))?/g;

/**
 * 링크의 # 뒤를 읽는다. 이 형식이 아니면 null.
 * 모르는 콘텐츠·결과, 오늘보다 뒤의 날짜는 버리고, 맞는 범위 밖의 개수와 맞히기가 아닌 편의 "친구가 맞힘"은 뺀다.
 * 같은 결과가 여럿이면 새것 하나만, 새것부터 LINK_LIMIT개까지.
 */
export function decodeSavedLink(text: string, known: Known, now: Date = new Date()): SavedResult[] | null {
  if (text.length > MAX_LENGTH || text[0] !== VERSION || !/^[A-Za-z0-9_-]*$/.test(text)) return null;
  const today = kstDate(now);
  const found = new Map<string, SavedResult>();
  for (const group of text.slice(1).split("_")) {
    const match = GROUP.exec(group);
    if (!match) continue;
    const slug = match[1];
    for (const [, mark, key, day, score] of match[2].matchAll(RESULT)) {
      const result = known(slug, key);
      const date = dateOf(parseInt(day, 36));
      if (!result || date > today) continue;
      const n = score === undefined ? undefined : result.range && fitScore(parseInt(score, 36), result.range);
      const entry: SavedResult = { slug, key, date, ...(n !== undefined && { score: n }), ...(mark === "F" && result.pick && { byFriend: true }) };
      const before = found.get(idOf(entry));
      if (!before || before.date < entry.date) found.set(idOf(entry), entry);
    }
  }
  return newestFirst([...found.values()]).slice(0, LINK_LIMIT);
}

/** 날짜가 같으면 원래 순서를 지킨다. */
const newestFirst = (entries: SavedResult[]) => entries.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

/**
 * 이 브라우저의 보관함에 링크의 결과를 합친다. 같은 결과는 하나만 남기고 날짜가 새로운 쪽을 따른다(같으면 이 브라우저 것).
 * added는 이 브라우저에 없던 결과의 수다.
 */
export function mergeSaved(local: readonly SavedResult[], incoming: readonly SavedResult[]): { list: SavedResult[]; added: number } {
  const list = [...local];
  const at = new Map(list.map((entry, index) => [idOf(entry), index]));
  let added = 0;
  for (const entry of incoming) {
    const index = at.get(idOf(entry));
    if (index === undefined) {
      at.set(idOf(entry), list.push(entry) - 1);
      added++;
    } else if (list[index].date < entry.date) list[index] = entry;
  }
  return { list: newestFirst(list), added };
}

/**
 * 링크의 # 뒤(text)를 이 브라우저의 보관함에 합친다. found는 링크에서 읽힌 결과의 수, added는 새로 들어온 수.
 * 이 형식이 아니면 null이고 보관함은 그대로다.
 */
export function importSavedLink(text: string, known: Known, now?: Date): { found: number; added: number } | null {
  const incoming = decodeSavedLink(text, known, now);
  if (!incoming) return null;
  const local = parseSaved(readSaved());
  const { list, added } = mergeSaved(local, incoming);
  if (list.some((entry, index) => entry !== local[index])) replaceSaved(list);
  return { found: incoming.length, added };
}
