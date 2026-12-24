import { ExitLink } from "@/components/play/ExitLink";
import { playLabel } from "@/components/play/label";
import { QuestionSheet } from "@/components/play/QuestionSheet";
import { COLUMN } from "@/components/ui";
import type { FortuneItem } from "@/lib/content/types";
import { BirthForm } from "./BirthForm";
import { formProps } from "./formProps";

/** 친구 링크의 "나도 해 보기"와 "다시 하기"가 오는 곳. 다른 형식의 문항 화면처럼 머리막대와 광고가 없다. */
export function Play({ item }: { item: FortuneItem }) {
  return (
    <main className="min-h-dvh pb-8">
      <div className={COLUMN}>
        <div className="flex justify-end pt-2 pb-4">
          <ExitLink slug={item.slug} />
        </div>
        <QuestionSheet label={playLabel(item)}>
          <h1 className="font-title mb-5 text-[1.75rem]">생일이 언제예요?</h1>
          <BirthForm {...formProps(item)} />
        </QuestionSheet>
      </div>
    </main>
  );
}
