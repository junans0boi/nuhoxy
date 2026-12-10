import type { Metadata } from "next";
import Link from "next/link";
import { EmojiTile } from "@/components/EmojiTile";
import { buttonClass } from "@/components/ui";

export const metadata: Metadata = { title: "없는 페이지" };

/** 잘못되었거나 사라진 공유 링크로 들어온 사람을 홈으로 안내한다. */
export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[70dvh] max-w-[640px] animate-fade flex-col items-center justify-center px-5 py-12 text-center [word-break:keep-all]">
      <EmojiTile emoji="🫥" size={64} />
      <h1 className="mt-6 text-2xl leading-[1.35] font-extrabold tracking-[-0.02em] lg:text-[28px]">
        여기는 아무것도 없어요
      </h1>
      <p className="mt-3 text-base leading-[1.7] text-text-muted">
        주소가 잘못되었거나, 사라졌거나, 아직 열리지 않은 페이지예요.
      </p>
      <Link href="/" className={`${buttonClass("primary", { block: false })} mt-8 min-w-[200px]`}>
        홈으로 가기
      </Link>
    </main>
  );
}
