import Link from "next/link";
import { Face } from "@/components/Face";
import { getItems } from "@/lib/content/registry";
import { COLORS, type Item } from "@/lib/content/types";
import { boardSizes, homeOrder, spreadColors, type TileSize } from "@/lib/home/board";

/** 좁은 칸의 제목 아래 한마디. 어떤 형식인지 알려 준다. 넓은 칸에는 자리가 있어 콘텐츠의 한 줄 소개를 쓴다. */
function hint(item: Item): string {
  switch (item.kind) {
    case "level":
      return "나는 몇 단계?";
    case "type":
      return `유형 ${item.results.length}가지`;
    case "exam":
      return `${item.questions.length}문제 시험`;
    case "pick":
      return "친구랑 둘이";
    case "fortune":
      return "생일만 넣으면 끝";
  }
}

const SPAN: Record<TileSize, string> = {
  one: "",
  wide: "col-span-2",
  big: "col-span-2 lg:row-span-2",
  full: "col-span-2 lg:col-span-4",
};

const WIDE_FACE = "-mb-8 w-[150px] lg:-mb-10 lg:w-[208px]";
const FACE: Record<TileSize, string> = {
  one: "-mb-6 w-32 lg:-mb-8 lg:w-44",
  wide: WIDE_FACE,
  big: "-mb-9 w-[184px] lg:-mb-14 lg:w-[380px]",
  full: WIDE_FACE,
};

/** 색 칸 하나. 얼굴이 칸 아래에서 내다본다. */
function Tile({ item, size, lead }: { item: Item; size: TileSize; lead: boolean }) {
  return (
    <li className={SPAN[size]}>
      <Link
        href={`/t/${item.slug}`}
        className={`flex h-full flex-col justify-between overflow-hidden px-4 pt-4 focus-visible:relative focus-visible:-outline-offset-6! lg:min-h-[250px] lg:px-[22px] lg:pt-[22px] ${size === "one" ? "min-h-[196px]" : ""}`}
        style={{ backgroundColor: COLORS[item.color] }}
      >
        <span>
          <span className={`font-title block ${lead ? "text-[2rem] lg:text-[3rem]" : "text-2xl lg:text-[1.75rem]"}`}>{item.title}</span>
          <span className={`mt-1 block leading-[1.4] font-bold ${lead ? "lg:text-lg" : "text-[0.9375rem]"}`}>
            {size === "one" ? hint(item) : item.tagline}
          </span>
        </span>
        <Face face={item.face} className={`max-w-full self-end ${FACE[size]}`} />
      </Link>
    </li>
  );
}

function Board({ items, sizes, lead = false }: { items: readonly Item[]; sizes: readonly TileSize[]; lead?: boolean }) {
  return (
    <ul className="grid grid-cols-2 lg:grid-cols-4">
      {items.map((item, i) => (
        <Tile key={item.slug} item={item} size={sizes[i]} lead={lead && i === 0} />
      ))}
    </ul>
  );
}

/** 홈의 판. 칸이 틈 없이 붙고 몇 개든 빈칸이 없다. 모바일 2열, PC 4열. 첫 칸이 지금 미는 콘텐츠다. */
export function ItemBoard({ items }: { items: readonly Item[] }) {
  const sizes = boardSizes(items.length);
  return <Board items={spreadColors(homeOrder(items), sizes)} sizes={sizes} lead />;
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
