/** 방문 측정의 값 목록과 분류. 브라우저와 서버가 함께 쓴다. */

/**
 * friend_visit, friend_start의 뜻은 visit.ts에, daily_visit과 return_visit은 daily.ts에 있다.
 * spicy_open은 결과 화면에서 매운맛을 누른 횟수. spicy_save, spicy_share는 매운맛을 고른 채 한 저장과 공유로,
 * save, share에도 함께 센다(그 안의 몇 번인지).
 * vs_view: 친구의 대결 링크(?vs=)로 와서 "친구는 ○○ 나왔대. 너는?"을 본 것(탭마다 한 번).
 * vs_complete: 그 탭에서 같은 편을 끝내 두 결과가 한 장에 나온 것. 둘 다 lib/play/versus.ts
 * banner_click: 홈 맨 위 알림판의 포스터를 누른 것. slug 자리에 포스터 id(content/banners.ts)를 넣는다.
 */
export const EVENTS = [
  "daily_visit",
  "return_visit",
  "pageview",
  "start",
  "complete",
  "save",
  "share",
  "friend_visit",
  "friend_start",
  "spicy_open",
  "spicy_save",
  "spicy_share",
  "vs_view",
  "vs_complete",
  "banner_click",
] as const;
export const SOURCES = ["instagram", "kakao", "search", "direct", "other"] as const;

export type EventName = (typeof EVENTS)[number];
export type Source = (typeof SOURCES)[number];

export interface Hit {
  event: EventName;
  /** 콘텐츠나 화면 이름. 결과 key, 쿼리, 생년월일을 넣지 않는다. */
  slug: string;
  source: Source;
}

export const SLUG = /^[a-z][a-z0-9-]{0,31}$/;
const PAGES = ["saved", "about", "privacy", "terms", "contact", "feedback"];

/** 주소에서 콘텐츠 이름만 남긴다. */
export function slugFromPath(pathname: string): string {
  const [first, second] = pathname.split("/").filter(Boolean);
  if (first === undefined) return "home";
  if (first === "t") return second && SLUG.test(second) ? second : "other";
  return PAGES.includes(first) ? first : "other";
}

const hostMatches = (host: string, domain: string) => host === domain || host.endsWith(`.${domain}`);

export function detectSource(referrer: string, userAgent: string, ownHost: string): Source {
  if (/Instagram/i.test(userAgent)) return "instagram";
  if (/KAKAOTALK/i.test(userAgent)) return "kakao";

  let host = "";
  try {
    host = new URL(referrer).host;
  } catch {
    return "direct";
  }
  if (host === ownHost) return "direct";
  if (hostMatches(host, "instagram.com")) return "instagram";
  if (hostMatches(host, "kakao.com")) return "kakao";
  if (
    /^(www\.)?google\.[a-z.]+$/.test(host) ||
    /^(m\.)?search\.(naver\.com|daum\.net|yahoo\.com)$/.test(host) ||
    hostMatches(host, "bing.com") ||
    hostMatches(host, "duckduckgo.com")
  ) {
    return "search";
  }
  return "other";
}

/** API 본문 검사. 형식이 틀리면 null */
export function parseHit(body: Record<string, unknown>): Hit | null {
  const event = EVENTS.find((value) => value === body.event);
  const source = SOURCES.find((value) => value === body.source);
  const slug = body.slug;
  if (!event || !source || typeof slug !== "string" || !SLUG.test(slug)) return null;
  return { event, source, slug };
}
