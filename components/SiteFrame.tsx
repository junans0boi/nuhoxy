import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

/** 흰 바탕 화면(홈, 정책, 404)의 틀: 머리막대, 본문, 푸터 */
export function SiteFrame({ header, children }: { header?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader>{header}</SiteHeader>
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
