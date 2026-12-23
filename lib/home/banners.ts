/**
 * 홈 맨 위 알림판(포스터가 몇 초마다 넘어가는 칸)의 형식과 고르기. 내용은 content/banners.ts에 적는다.
 * 홈은 빌드 때 만들고 매일 18:05에 다시 만드므로, 날짜로 고르는 일도 그때 한 번 한다.
 */
import { DAY, dayStart } from "../content/publish.ts";
import type { ColorKey, Face, Item } from "../content/types.ts";
import { whenLabel, type NextUp } from "./next.ts";

interface Dated {
  /** 주소에도 쓰고 banner_click 집계의 이름도 된다. 소문자, 숫자, 하이픈(analytics의 slug 규칙) */
  id: string;
  /** 눌러서 가는 곳. 사이트 안 주소만(예: "/t/noonchi", "/feedback", "/#upcoming") */
  href: string;
  /** 보이기 시작하는 날(YYYY-MM-DD, 한국 날짜의 0시부터). 비우면 처음부터 */
  from?: string;
  /** 마지막으로 보이는 날(YYYY-MM-DD, 한국 날짜의 자정까지). 비우면 끝없이 */
  to?: string;
}

/** 글과 그림을 직접 적는 포스터 */
export interface Banner extends Dated {
  /** 왼쪽 위 작은 딱지. 비우면 없음 */
  tag?: string;
  /** 큰 제목. 줄바꿈(\n)으로 두 줄까지, 줄마다 BANNER_LIMIT.titleLine자 안쪽 */
  title: string;
  /** 제목 아래 한 줄 */
  sub: string;
  /** 바탕색. 글자는 늘 ink */
  color: ColorKey;
  /** 오른쪽에 크게 붙는 얼굴 1~3개. 몸 색은 바탕색과 달라야 한다. */
  faces: readonly Face[];
}

/** 가장 먼저 열릴 편으로 채우는 자리. 열릴 편이 없거나 미리보기 빌드면 빠진다. */
export interface UpcomingSlot extends Dated {
  upcoming: true;
  tag?: string;
}

export type BannerEntry = Banner | UpcomingSlot;

/** 화면에 그리는 한 장 */
export interface Slide {
  id: string;
  href: string;
  tag?: string;
  /** 제목 줄 */
  lines: string[];
  sub: string;
  color: ColorKey;
  faces: readonly Face[];
}

/**
 * 길이 상한. 390px 휴대폰에서 포스터가 354×177px이고 얼굴 칸을 뺀 글자 칸이 그 6할쯤이다.
 * 제목은 그 칸에서 한 줄로 크게, 딱지는 한 줄, 아래 줄은 320px에서 두 줄 안에 들어가는 길이다.
 */
export const BANNER_LIMIT = { titleLine: 9, titleLines: 2, sub: 24, tag: 8, faces: 3 } as const;

export const isUpcoming = (entry: BannerEntry): entry is UpcomingSlot => "upcoming" in entry && entry.upcoming === true;

/** 오늘(now, 한국 날짜) 보일 기간인가. 틀린 날짜는 검사가 잡으므로 여기서는 보이지 않게 한다. */
export function inWindow({ from, to }: Pick<Dated, "from" | "to">, now: number): boolean {
  if (from !== undefined) {
    const start = dayStart(from);
    if (start === null || now < start) return false;
  }
  if (to !== undefined) {
    const end = dayStart(to);
    if (end === null || now >= end + DAY) return false;
  }
  return true;
}

/** /t/<slug>를 가리키면 그 slug. 아니면 undefined */
export function itemSlugOf(href: string): string | undefined {
  return /^\/t\/([a-z][a-z0-9-]{0,31})\/?(?:[?#].*)?$/.exec(href)?.[1];
}

/**
 * 지금 보일 포스터. 기간이 지난 것, 공개되지 않은 편을 가리키는 것은 뺀다.
 * @param next 가장 먼저 열릴 편. 없으면 공개 예정 자리를 뺀다.
 * @param visible 지금 보이는 편의 slug
 */
export function pickSlides(
  entries: readonly BannerEntry[],
  now: number,
  next: NextUp<Pick<Item, "title" | "color" | "face">> | undefined,
  visible: ReadonlySet<string>,
): Slide[] {
  const slides: Slide[] = [];
  for (const entry of entries) {
    if (!inWindow(entry, now)) continue;
    const slug = itemSlugOf(entry.href);
    if (slug !== undefined && !visible.has(slug)) continue;
    if (isUpcoming(entry)) {
      if (!next) continue;
      const { item, time } = next;
      slides.push({
        id: entry.id,
        href: entry.href,
        tag: entry.tag,
        lines: [item.title],
        sub: `${whenLabel(time)} 공개`,
        color: item.color,
        faces: [item.face],
      });
    } else {
      const { id, href, tag, title, sub, color, faces } = entry;
      slides.push({ id, href, tag, lines: title.split("\n"), sub, color, faces });
    }
  }
  return slides;
}
