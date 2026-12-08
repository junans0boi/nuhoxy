import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "없는 페이지" };

/** 잘못되었거나 사라진 공유 링크로 들어온 사람을 홈으로 안내한다. */
export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[70dvh] max-w-md flex-col items-center justify-center px-5 py-8 text-center [word-break:keep-all]">
      <p className="text-5xl" aria-hidden>
        🫥
      </p>
      <h1 className="mt-4 text-2xl font-extrabold">여기는 아무것도 없어요</h1>
      <p className="mt-3 text-text-muted">주소가 잘못되었거나, 사라졌거나, 아직 열리지 않은 페이지예요.</p>
      <Link
        href="/"
        className="mt-8 flex min-h-14 w-full items-center justify-center rounded-lg bg-accent px-4 text-lg font-extrabold text-bg"
      >
        홈으로 가기
      </Link>
    </main>
  );
}
