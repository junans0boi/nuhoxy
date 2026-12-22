import Link from "next/link";
import { Face } from "@/components/Face";
import { getItems } from "@/lib/content/registry";
import { COLORS, type Item } from "@/lib/content/types";

/** 색 칸 하나. 얼굴이 칸 아래에서 내다본다. */
function Tile({ item, wide = false }: { item: Item; wide?: boolean }) {
  return (
    <li className={wide ? "col-span-2" : ""}>
      <Link
        href={`/t/${item.slug}`}
        className={`flex h-full flex-col justify-between overflow-hidden px-4 pt-4 focus-visible:relative focus-visible:-outline-offset-6 lg:px-[22px] lg:pt-[22px] ${wide ? "min-h-[168px] lg:min-h-[258px]" : "min-h-[196px] lg:min-h-[258px]"}`}
        style={{ backgroundColor: COLORS[item.color] }}
      >
        <span className={`font-title ${wide ? "text-[1.75rem] lg:text-[2.375rem]" : "text-2xl lg:text-[1.625rem]"}`}>
          {item.title}
        </span>
        <Face
          face={item.face}
          className={`self-end ${wide ? "-mt-10 -mb-8 w-[172px] lg:-mt-16 lg:-mb-12 lg:w-[250px]" : "-mb-6 w-32 lg:-mb-8 lg:w-44"}`}
        />
      </Link>
    </li>
  );
}

/** 칸이 틈 없이 붙은 판. 모바일 2열, PC 4열 */
export function ItemBoard({ items, wideFirst = false }: { items: readonly Item[]; wideFirst?: boolean }) {
  return (
    <ul className="grid grid-cols-2 lg:grid-cols-4">
      {items.map((item, i) => (
        <Tile key={item.slug} item={item} wide={wideFirst && i === 0} />
      ))}
    </ul>
  );
}

/** 소개와 결과 화면 아래의 다른 콘텐츠 4개. 없으면 아무것도 그리지 않는다. */
export function MoreItems({ except }: { except: string }) {
  const items = getItems().filter((item) => item.slug !== except);
  if (items.length === 0) return null;
  return (
    <section className="mt-12">
      <h2 className="font-title px-[18px] pb-4 text-2xl lg:px-10">이것도 해 보기</h2>
      <ItemBoard items={items.slice(0, 4)} />
    </section>
  );
}
