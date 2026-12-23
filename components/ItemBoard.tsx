import Link from "next/link";
import { Face } from "@/components/Face";
import { getItems } from "@/lib/content/registry";
import { COLORS, type Item } from "@/lib/content/types";
import { boardSizes, homeBoard, homeOrder, spreadColors, type TileSize, timeBadges } from "@/lib/home/board";

const SPAN: Record<TileSize, string> = {
  one: "",
  wide: "@min-[19rem]:col-span-2",
  big: "@min-[19rem]:col-span-2 lg:row-span-2",
  full: "@min-[19rem]:max-lg:col-span-2 lg:col-span-4",
};

const WIDE_FACE = "-mb-8 w-[150px] lg:-mb-10 lg:w-[208px]";
const FACE: Record<TileSize, string> = {
  one: "-mb-6 w-32 lg:-mb-8 lg:w-44",
  wide: WIDE_FACE,
  big: "-mb-9 w-[184px] lg:-mb-14 lg:w-[380px]",
  full: WIDE_FACE,
};

/** 형식에서 정해지는 딱지. 콘텐츠 파일에 따로 적지 않는다. */
const KIND_BADGE: Partial<Record<Item["kind"], string>> = { pick: "친구랑" };

/** 흰 칼선을 두른 스티커 딱지. 읽는 글이라 ±3° 안에서만 기운다. */
const BADGE = "block rounded-full border-[2.5px] border-ink px-2.5 text-[0.8125rem] leading-[1.45] font-extrabold sticker-box [--cut:3px]";
const BADGE_TILT = ["-rotate-3", "rotate-2", "-rotate-1"];

/** 칸의 딱지들. 맨 위 고정의 끝나는 날은 잉크 바탕, 나머지는 흰 바탕이다. 칸의 색과 관계없이 읽힌다. */
function Badges({ item }: { item: Item }) {
  const kind = KIND_BADGE[item.kind];
  const badges = [...timeBadges(item), ...(kind ? [{ kind: "kind", text: kind }] : [])];
  if (badges.length === 0) return null;
  return (
    // 제목 앞에 있어 "1월 10일까지, 제목"처럼 읽힌다.
    <span className="mb-2 flex flex-wrap gap-x-2 gap-y-1.5 pt-0.5 pl-0.5">
      {badges.map(({ kind, text }, i) => (
        <span key={text} className={`${BADGE} ${BADGE_TILT[i % BADGE_TILT.length]} ${kind === "season" ? "bg-ink text-paper" : "bg-paper text-ink"}`}>
          {text}
        </span>
      ))}
    </span>
  );
}

/** 색 칸 하나. 얼굴이 칸 아래에서 내다본다. */
function Tile({ item, size, lead }: { item: Item; size: TileSize; lead: boolean }) {
  return (
    <li className={SPAN[size]}>
      <Link
        href={`/t/${item.slug}`}
        className={`flex h-full flex-col justify-between overflow-hidden px-4 pt-4 focus-visible:relative focus-visible:-outline-offset-6 lg:min-h-[250px] lg:px-[22px] lg:pt-[22px] ${size === "one" ? "min-h-[196px]" : ""}`}
        style={{ backgroundColor: COLORS[item.color] }}
      >
        <span>
          <Badges item={item} />
          <span className={`font-title block ${lead ? "text-[2rem] lg:text-[3rem]" : "text-2xl lg:text-[1.75rem]"}`}>{item.title}</span>
          <span className={`mt-1 block leading-[1.4] font-bold text-balance ${lead ? "lg:text-lg" : "text-[0.9375rem]"}`}>
            {item.tagline}
          </span>
        </span>
        <Face face={item.face} className={`max-w-full self-end ${FACE[size]}`} />
      </Link>
    </li>
  );
}

function Board({ items, sizes, lead = false }: { items: readonly Item[]; sizes: readonly TileSize[]; lead?: boolean }) {
  return (
    // 글자를 크게 키워 두 칸이 좁아지면 한 줄에 하나씩 놓는다. 좁은 칸에서는 "2026"이 중간에 끊긴다.
    <div className="@container">
      <ul className="grid @min-[19rem]:max-lg:grid-cols-2 lg:grid-cols-4">
        {items.map((item, i) => (
          <Tile key={item.slug} item={item} size={sizes[i]} lead={lead && i === 0} />
        ))}
      </ul>
    </div>
  );
}

/** 홈의 판. 칸이 틈 없이 붙고 몇 개든 빈칸이 없다. 모바일 2열, PC 4열. 첫 칸이 지금 미는 콘텐츠다. */
export function ItemBoard({ items }: { items: readonly Item[] }) {
  const board = homeBoard(items);
  return <Board items={board.items} sizes={board.sizes} lead />;
}

/**
 * 소개, 결과, 404 화면 아래의 다른 콘텐츠 4개. 없으면 아무것도 그리지 않는다.
 * @param except 지금 보는 콘텐츠. 홈 순서에서 그다음 것부터 보여 주어 이어서 하면 매번 새것이 나온다.
 */
export function MoreItems({ except }: { except?: string }) {
  const all = homeOrder(getItems());
  const at = all.findIndex((item) => item.slug === except);
  const items = [...all.slice(at + 1), ...all.slice(0, Math.max(at, 0))];
  if (items.length === 0) return null;
  const sizes = items.length < 4 ? boardSizes(items.length) : Array<TileSize>(4).fill("one");
  return (
    <section className="mt-12">
      <h2 className="font-title px-[18px] pb-4 text-2xl lg:px-10">이것도 해 보기</h2>
      <Board items={spreadColors(items, sizes)} sizes={sizes} />
    </section>
  );
}
