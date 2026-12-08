/** 방문 측정(D24)의 값 목록과 분류. 브라우저와 서버가 함께 쓴다. */

export const EVENTS = ["pageview", "start", "complete", "save", "share"] as const;
export const SOURCES = ["instagram", "kakao", "search", "direct", "other"] as const;

export type EventName = (typeof EVENTS)[number];
export type Source = (typeof SOURCES)[number];

export interface Hit {
  event: EventName;
  /** 콘텐츠 이름. 트리 id·키·결과 키·생년월일을 넣지 않는다. */
  slug: string;
  source: Source;
}

const SLUG = /^[a-z][a-z0-9-]{0,31}$/;
const PAGES = ["fortune", "about", "privacy", "terms", "contact"];

/** 주소에서 콘텐츠 이름만 남긴다. 트리 주소는 항상 "tree"다. */
export function slugFromPath(pathname: string): string {
  const [first, second] = pathname.split("/").filter(Boolean);
  if (first === undefined) return "home";
  if (first === "tree") return "tree";
  if (first === "t" || first === "r") return second && SLUG.test(second) ? second : "other";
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
  return { event, source, slug: slug.startsWith("tree") ? "tree" : slug };
}
