import Link from "next/link";
import { Face } from "@/components/Face";
import { COLUMN, TEXT_BUTTON } from "@/components/ui";
import { COLORS, type FortuneItem } from "@/lib/content/types";
import { BirthForm } from "./BirthForm";
import { formProps } from "./formProps";

/** 친구 링크의 "나도 해 보기"와 "다시 하기"가 오는 곳. 다른 형식의 문항 화면처럼 머리막대와 광고가 없다. */
export function Play({ item }: { item: FortuneItem }) {
  return (
    <main className="min-h-dvh pb-8" style={{ backgroundColor: COLORS[item.color] }}>
      <div className={COLUMN}>
        <div className="flex min-h-[52px] items-center justify-between gap-2">
          <span className="font-extrabold">{item.title}</span>
          <Link href={`/t/${item.slug}`} className={`${TEXT_BUTTON} -mr-1`}>
            나가기
          </Link>
        </div>
        <Face face={item.face} className="mx-auto mt-4 w-[clamp(104px,20dvh,170px)]" />
        <h1 className="font-title mt-3 mb-5 text-center text-[1.75rem]">생일이 언제예요?</h1>
        <BirthForm {...formProps(item)} />
      </div>
    </main>
  );
}
