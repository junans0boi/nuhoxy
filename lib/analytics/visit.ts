/**
 * 친구 링크로 들어온 방문을 가리는 규칙.
 *
 * 친구 링크 방문: 남의 결과나 맞히기 문제, 채점표 링크로 이 사이트에 막 들어온 것.
 *   새로고침, 뒤로 가기, 사이트 안에서의 이동은 세지 않는다.
 * 친구 링크 시작: 그 방문에서 같은 탭으로 이어진 첫 시작. 무엇을 시작했든 들어온 링크의 콘텐츠에 센다.
 */
import { parseDevice } from "../pick/device.ts";
import { parseSaved } from "../play/saved.ts";
import { parseOutcome } from "../play/store.ts";
import { SLUG } from "./events.ts";

export interface FriendLink {
  slug: string;
  /** 결과 key 또는 맞히기 코드. 내 것인지 견줄 때만 쓰고 보내지 않는다. */
  mark: string;
}

/** 공유되는 주소인지 본다. 아니면 null */
export function parseSharedLink(pathname: string, search: string): FriendLink | null {
  const [root, slug, page, key] = pathname.split("/").filter(Boolean);
  if (root !== "t" || !slug || !SLUG.test(slug)) return null;
  const params = new URLSearchParams(search);
  const mark = page === "r" && key ? params.get("s") || key : page === "play" ? params.get("s") || params.get("p") : null;
  return mark ? { slug, mark } : null;
}

/** 이 브라우저에 남은 기록. 저장소에서 읽은 값 그대로 */
export interface OwnRecords {
  /** 이 탭에서 나온 결과 */
  outcome: string | null;
  /** 보관함 */
  saved: string | null;
  /** 맞히기에서 만든 문제와 채점표 */
  device: string | null;
}

/** 내가 받은 결과이거나 내가 만든 문제, 채점표인가 */
export function isOwn({ slug, mark }: FriendLink, { outcome, saved, device }: OwnRecords): boolean {
  const { quizzes, sheets } = parseDevice(device);
  return (
    parseOutcome(outcome)?.key === mark ||
    parseSaved(saved).some((entry) => entry.slug === slug && entry.key === mark) ||
    quizzes.includes(mark) ||
    sheets.includes(mark)
  );
}

export interface Arrival {
  /** PerformanceNavigationTiming.type. 모르는 브라우저면 undefined */
  navigation: string | undefined;
  referrer: string;
  /** 지금 주소의 origin */
  origin: string;
}

/** 이 사이트 밖에서 막 들어왔는가 */
export function isArrival({ navigation, referrer, origin }: Arrival): boolean {
  if (navigation === "reload" || navigation === "back_forward") return false;
  return !URL.canParse(referrer) || new URL(referrer).origin !== origin;
}
