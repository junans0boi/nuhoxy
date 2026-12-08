import { SITE_NAME } from "@/lib/site";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-[70dvh] max-w-md flex-col justify-center px-6">
      <h1 className="text-5xl font-extrabold tracking-tight">{SITE_NAME}</h1>
      <p className="mt-4 text-text-muted [word-break:keep-all]">콘텐츠를 준비하고 있어요.</p>
    </main>
  );
}
