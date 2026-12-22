import { guardedItems } from "@/components/AdSlot";
import { PageViews } from "@/components/PageViews";

/** 방문 측정. 레이아웃에 하나만 둔다. */
export function PageViewTracker() {
  return <PageViews items={guardedItems()} />;
}
