/** 허브 홈(A7)의 목록 데이터와 필터. */
import type { Test } from "./types.ts";

export interface HubItem {
  href: string;
  title: string;
  subtitle: string;
  category: string;
  emoji: string;
  color: string;
  /** 목록 맨 앞 */
  season: boolean;
}

/**
 * 테스트 엔진이 아닌 콘텐츠(예: /fortune, /t/minority)는 화면이 생기면 여기에 넣는다.
 * key는 오픈 일정(lib/launch.ts)의 키다.
 */
export const EXTRA_ITEMS: readonly (HubItem & { key: string })[] = [
  {
    key: "fortune",
    href: "/fortune",
    title: "너 혹시 2027년에 대박 날 줄 알아?",
    subtitle: "생년월일로 보는 신년운세",
    category: "운세",
    emoji: "🔮",
    color: "#A78BFA",
    season: true,
  },
  {
    key: "minority",
    href: "/t/minority",
    title: "너 혹시 정상이야?",
    subtitle: "10문제면 소수파 지수 나옴",
    category: "게임",
    emoji: "⚖️",
    color: "#9AD600",
    season: false,
  },
];

export function toHubItems(tests: readonly Test[], extra: readonly HubItem[] = EXTRA_ITEMS): HubItem[] {
  const items = [
    ...tests.map(({ slug, title, subtitle, category, emoji, color, season }) => ({
      href: `/t/${slug}`,
      title,
      subtitle,
      category,
      emoji,
      color,
      season,
    })),
    ...extra,
  ];
  return items.sort((a, b) => Number(b.season) - Number(a.season));
}

const normalize = (value: string) => value.toLowerCase().replace(/\s+/g, "");

/** category가 null이면 전체. 검색은 제목·부제·카테고리에서 띄어쓰기를 무시하고 찾는다. */
export function filterItems(items: readonly HubItem[], category: string | null, query: string): HubItem[] {
  const needle = normalize(query);
  return items.filter(
    (item) =>
      (category === null || item.category === category) &&
      normalize(`${item.title} ${item.subtitle} ${item.category}`).includes(needle),
  );
}

export type TreePhase = "before" | "open" | "closed";

const TREE_OPEN = Date.parse("2026-12-25T00:00:00+09:00");
const TREE_DELETE = Date.parse("2027-01-31T00:00:00+09:00");

/** 시즌 배너 문구를 고르는 데만 쓴다. 트리 공개 판정은 서버가 한다(D15). */
export function treePhase(now: number): TreePhase {
  if (now < TREE_OPEN) return "before";
  return now < TREE_DELETE ? "open" : "closed";
}
