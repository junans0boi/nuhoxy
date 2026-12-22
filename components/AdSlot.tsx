import { AdUnit } from "@/components/AdUnit";
import { ADS_ON, type GuardedItems } from "@/lib/ads";
import { getItems } from "@/lib/content/registry";

/** 브라우저가 콘텐츠의 형식을 모르므로 광고를 가려야 하는 것만 넘긴다. 광고를 껐으면 빈 목록이다. */
export const guardedItems = (): GuardedItems =>
  Object.fromEntries(getItems().flatMap(({ slug, kind }) => (ADS_ON && (kind === "fortune" || kind === "pick") ? [[slug, kind]] : [])));

/**
 * 고정 높이 광고 자리. 환경변수가 없으면 아무것도 그리지 않는다.
 * 위아래 64px 간격이 포함되어 있다(버튼 오클릭 방지). 화면당 하나만, 읽을거리 아래에 둔다.
 * 운세 화면과 문항 화면에서는 그리지 않는다.
 */
export function AdSlot() {
  return ADS_ON ? <AdUnit items={guardedItems()} /> : null;
}
