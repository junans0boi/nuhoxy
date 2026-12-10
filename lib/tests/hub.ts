/** 허브 홈(A7)의 목록 데이터와 필터. 서버가 만들어 브라우저에 넘긴다. */
import { OVERALL } from "../../content/fortune.ts";
import { MINORITY_QUESTIONS } from "../../content/minority.ts";
import { MINORITY_TIERS } from "../minority/tiers.ts";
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
  /** 분류 뒤에 붙는 짧은 정보. 예: ["12문항", "약 2분"] */
  meta: string[];
}

/** PC 상세 패널의 목록 부분 */
export type HubDetailList =
  /** 나올 수 있는 유형. more는 다 싣지 못한 수 */
  | { kind: "types"; title: string; items: { emoji: string; title: string }[]; more: number }
  /** 진행 단계 */
  | { kind: "steps"; title: string; items: string[] }
  /** 점수 구간별 한마디 */
  | { kind: "tiers"; title: string; items: { range: string; text: string }[] };

/** PC 상세 패널(1024px 이상)에 보이는 내용 */
export interface HubDetail {
  intro: string;
  /** 세 칸: [이름, 값] */
  facts: [string, string][];
  /** 예시 문제(밸런스게임) */
  sample?: { text: string; options: readonly [string, string] };
  list: HubDetailList;
  /** 시작 버튼 글자 */
  start: string;
  note: string;
}

/** 홈 목록 한 줄. 줄과 패널의 시작 버튼은 start로 바로 간다. */
export interface HomeItem extends HubItem {
  start: string;
  detail: HubDetail;
}

const minutes = (questionCount: number) => Math.max(1, Math.ceil(questionCount / 6));

/** 문항 하나에 10초로 잡는다(12문항 → 약 2분, 15문항 → 약 3분). */
export const testMeta = (questionCount: number): string[] => [
  `${questionCount}문항`,
  `약 ${minutes(questionCount)}분`,
];

/** 유형이 이보다 많으면 앞의 TYPES_SHOWN개만 싣고 "외 n가지"를 붙인다. */
const TYPES_MAX = 8;
const TYPES_SHOWN = 6;

function typeList(all: readonly { emoji: string; title: string }[]): Extract<HubDetailList, { kind: "types" }> {
  const items = (all.length > TYPES_MAX ? all.slice(0, TYPES_SHOWN) : all).map(({ emoji, title }) => ({ emoji, title }));
  return { kind: "types", title: "나올 수 있는 유형", items, more: all.length - items.length };
}

/** 테스트 화면(components/tests/Disclaimer.tsx)의 안내와 같은 말 */
const TEST_NOTE = "답은 서버에 저장하지 않아요.";

/**
 * 테스트 엔진이 아닌 콘텐츠(예: /fortune, /t/minority)는 화면이 생기면 여기에 넣는다.
 * key는 오픈 일정(lib/launch.ts)의 키다. 패널 문구는 각 첫 화면의 문구를 옮겼다.
 */
export const EXTRA_ITEMS: readonly (HomeItem & { key: string })[] = [
  {
    key: "fortune",
    href: "/fortune",
    start: "/fortune",
    title: "너 혹시 2027년에 대박 날 줄 알아?",
    subtitle: "생년월일로 보는 신년운세",
    category: "운세",
    emoji: "🔮",
    color: "#A78BFA",
    season: true,
    meta: ["생년월일만", "약 30초"],
    detail: {
      intro: "생년월일을 고르면 총운·돈·일·연애를 봐 줄게.",
      facts: [
        ["입력", "생년월일"],
        ["시간", "약 30초"],
        ["총운", `${OVERALL.length}가지`],
      ],
      list: { ...typeList(OVERALL), title: "이런 총운이 나와요" },
      start: "운세 보기",
      note: "생년월일은 이 기기 안에서만 계산하고, 보내거나 저장하지 않아요.",
    },
  },
  {
    key: "minority",
    href: "/t/minority",
    start: "/t/minority",
    title: "너 혹시 정상이야?",
    subtitle: "10문제면 소수파 지수 나옴",
    category: "게임",
    emoji: "⚖️",
    color: "#9AD600",
    season: false,
    meta: ["10문제", "약 1분"],
    detail: {
      intro: "둘 중 하나만 골라. 다른 사람들의 투표와 비교해서 네가 얼마나 반대편인지 알려 줄게.",
      facts: [
        ["문제", `${MINORITY_QUESTIONS.length}개`],
        ["시간", "약 1분"],
        ["결과", "소수파 지수"],
      ],
      sample: { text: MINORITY_QUESTIONS[0].text, options: MINORITY_QUESTIONS[0].options },
      list: {
        kind: "tiers",
        title: "소수파 지수에 따라",
        items: MINORITY_TIERS.map(({ range, text }) => ({ range, text })),
      },
      start: "시작하기",
      note: "재미로 하는 게임이에요. 끝까지 고르면 답이 익명으로 집계에 저장돼요.",
    },
  },
];

const bySeason = <T extends HubItem>(items: T[]): T[] => items.sort((a, b) => Number(b.season) - Number(a.season));

function hubItem({ slug, title, subtitle, category, emoji, color, season, questions }: Test): HubItem {
  return { href: `/t/${slug}`, title, subtitle, category, emoji, color, season, meta: testMeta(questions.length) };
}

export function toHubItems(tests: readonly Test[], extra: readonly HubItem[] = EXTRA_ITEMS): HubItem[] {
  return bySeason([...tests.map(hubItem), ...extra]);
}

/** 홈 목록. 테스트 줄은 소개 화면을 건너뛰고 진행 화면으로 바로 간다. */
export function toHomeItems(tests: readonly Test[], extra: readonly HomeItem[] = EXTRA_ITEMS): HomeItem[] {
  return bySeason([
    ...tests.map((test) => ({
      ...hubItem(test),
      start: `/t/${test.slug}/play`,
      detail: {
        intro: test.intro,
        facts: [
          ["문항", `${test.questions.length}개`],
          ["시간", `약 ${minutes(test.questions.length)}분`],
          ["결과", `${test.results.length}가지`],
        ],
        list: typeList(test.results),
        start: "시작하기",
        note: TEST_NOTE,
      } satisfies HubDetail,
    })),
    ...extra,
  ]);
}

/** 분류 탭 순서: 목록에 처음 나오는 순서 */
export const hubCategories = (items: readonly HubItem[]): string[] => [...new Set(items.map((item) => item.category))];

const normalize = (value: string) => value.toLowerCase().replace(/\s+/g, "");

/** category가 null이면 전체. 검색은 제목·부제·카테고리에서 띄어쓰기를 무시하고 찾는다. */
export function filterItems<T extends HubItem>(items: readonly T[], category: string | null, query: string): T[] {
  const needle = normalize(query);
  return items.filter(
    (item) =>
      (category === null || item.category === category) &&
      normalize(`${item.title} ${item.subtitle} ${item.category}`).includes(needle),
  );
}

/** 홈 주소의 거르기 조건. 머리막대의 탭·검색이 다른 화면에서도 이 주소로 홈에 온다. */
export const HUB_PARAMS = { category: "c", query: "q" } as const;

export function hubHref(category: string | null, query: string): string {
  const params = new URLSearchParams();
  if (category) params.set(HUB_PARAMS.category, category);
  if (query.trim()) params.set(HUB_PARAMS.query, query);
  const search = params.toString();
  return search ? `/?${search}` : "/";
}

export type TreePhase = "before" | "open" | "closed";

const TREE_OPEN = Date.parse("2026-12-25T00:00:00+09:00");
const TREE_DELETE = Date.parse("2027-01-31T00:00:00+09:00");

/** 시즌 알림 문구를 고르는 데만 쓴다. 트리 공개 판정은 서버가 한다(D15). */
export function treePhase(now: number): TreePhase {
  if (now < TREE_OPEN) return "before";
  return now < TREE_DELETE ? "open" : "closed";
}

/** 트리 편지 알림 줄과 패널. /tree는 next/link가 아니라 <a>로 간다(D14). 날짜는 트리 화면 문구와 같다. */
export const TREE_ITEM = {
  href: "/tree",
  title: "크리스마스 트리 편지",
  category: "시즌",
  emoji: "🎄",
  color: "#0F5C3E",
} as const;

const TREE_FACTS: [string, string][] = [
  ["공개", "12월 25일"],
  ["삭제", "1월 31일"],
  ["로그인", "필요 없음"],
];

export interface TreeNotice {
  /** 알림 줄 위의 작은 글자 */
  when: string;
  title: string;
  /** 알림 줄 오른쪽 글자이자 패널 시작 버튼 */
  action: string;
  subtitle: string;
  detail: Omit<HubDetail, "start">;
}

export const TREE_NOTICE: Record<Exclude<TreePhase, "closed">, TreeNotice> = {
  before: {
    when: "12월 25일 0시 공개",
    title: "크리스마스 자정, 내 트리에 누가 뭘 달았는지 공개된다",
    action: "트리 만들고 편지 받기",
    subtitle: "12월 25일 0시에 열리는 트리 편지",
    detail: {
      intro: "친구들이 내 트리에 편지를 달면, 12월 25일 0시에 열려요.",
      facts: TREE_FACTS,
      list: {
        kind: "steps",
        title: "이렇게 진행돼요",
        items: ["트리 만들기", "내 비공개 링크부터 보관하기", "친구에게 편지 링크 보내기", "12월 25일 0시에 공개"],
      },
      note: "로그인 없이 만들고 써요. 광고도 없어요.",
    },
  },
  open: {
    when: "1월 31일 삭제",
    title: "크리스마스 트리 편지가 열렸어",
    action: "내 트리 확인하러 가기",
    subtitle: "트리 편지가 공개됐어요",
    detail: {
      intro: "올해 트리 만들기와 편지 쓰기는 마감됐어요. 보관해 둔 비공개 링크로 편지를 열어 보세요.",
      facts: TREE_FACTS,
      list: {
        kind: "steps",
        title: "이렇게 보면 돼요",
        items: ["보관해 둔 비공개 링크 열기", "친구들이 단 편지 읽기", "간직할 편지는 1월 31일 전에 옮겨 두기"],
      },
      note: "트리와 편지는 2027년 1월 31일에 삭제돼요.",
    },
  },
};
