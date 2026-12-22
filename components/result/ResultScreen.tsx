import Link from "next/link";
import { AdSlot } from "@/components/AdSlot";
import { Face } from "@/components/Face";
import { MoreItems } from "@/components/ItemBoard";
import { ResultActions } from "@/components/result/ResultActions";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { COLUMN } from "@/components/ui";
import { COLORS, type Item, type Result } from "@/lib/content/types";

/**
 * 결과 화면. 위는 결과 색과 얼굴, 아래는 흰 종이다.
 * 방금 끝낸 사람과 링크로 온 사람의 차이는 ResultActions가 맡는다.
 */
export function ResultScreen({
  item,
  result,
  label,
  children,
}: {
  item: Item;
  result: Result;
  /** 결과 이름 위의 짧은 글. 예: "5단계 중 3단계" */
  label?: React.ReactNode;
  /** 해설 아래, 광고 위에 넣는 형식별 내용(채점표, 해설 등) */
  children?: React.ReactNode;
}) {
  return (
    <div style={{ backgroundColor: COLORS[result.color] }}>
      <SiteHeader>
        <Link href={`/t/${item.slug}`} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">
          {item.title}
        </Link>
      </SiteHeader>
      <main>
        <div className={`${COLUMN} pb-9 text-center`}>
          <Face face={result.face} className="mx-auto w-[min(226px,58vw)] animate-pop" />
          {label && <p className="mt-2 font-extrabold">{label}</p>}
          <h1 className="font-title mt-1 text-[2.5rem]">{result.title}</h1>
          <p className="mt-2 text-lg leading-[1.45] font-bold text-balance">{result.say}</p>
        </div>
        <div className="rounded-t-[26px] bg-paper pt-6 pb-12">
          <div className={COLUMN}>
            <ResultActions
              slug={item.slug}
              resultKey={result.key}
              shareText={item.shareText}
              card={{ eyebrow: item.title, title: result.title, say: result.say, color: result.color, face: result.face }}
            />
            <p className="mt-8 rounded-[18px] px-[18px] py-4 leading-[1.5] font-bold" style={{ backgroundColor: COLORS[result.color] }}>
              <span className="block text-sm font-extrabold">자랑할 점</span>
              {result.brag}
            </p>
            <div className="mt-6 flex flex-col gap-4 text-[1.0625rem] leading-[1.7]">
              {result.body.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
            {children}
            <AdSlot />
          </div>
          <MoreItems except={item.slug} />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
