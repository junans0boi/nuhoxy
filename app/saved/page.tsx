import type { Metadata } from "next";
import { SiteFrame } from "@/components/SiteFrame";
import { caseLabel } from "@/lib/content/case-number";
import { getItems } from "@/lib/content/registry";
import { scoreRange } from "@/lib/play/exam";
import { pageMetadata } from "@/lib/share/metadata";
import { type Catalog, SavedList } from "./SavedList";

export const metadata: Metadata = {
  ...pageMetadata({ title: "보관함", description: "이 기기에서 나온 결과 모음", image: "/opengraph-image" }),
  robots: { index: false },
};

/** 무엇이 보관돼 있는지는 브라우저만 안다. 결과를 그리는 데 필요한 칸만 넘긴다. */
export default function SavedPage() {
  const catalog: Catalog = Object.fromEntries(
    getItems().map((item) => [
      item.slug,
      {
        title: item.title,
        topic: item.topic,
        label: caseLabel(item.slug),
        ...(item.kind === "pick" && { pick: true }),
        results: Object.fromEntries(
          item.results.map(({ key, title }) => [key, { title, ...(item.kind === "exam" && { exam: scoreRange(item, key) }) }]),
        ),
      },
    ]),
  );
  return (
    <SiteFrame>
      <SavedList catalog={catalog} />
    </SiteFrame>
  );
}
