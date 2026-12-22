/** 광고 설정과 광고를 막는 규칙 */

export const ADSENSE_CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;
export const ADSENSE_SLOT = process.env.NEXT_PUBLIC_ADSENSE_SLOT;
/** 둘 다 있을 때만 광고와 광고 스크립트를 싣는다. */
export const ADS_ON = Boolean(ADSENSE_CLIENT && ADSENSE_SLOT);

/** 광고를 가려야 하는 콘텐츠. slug → 형식 */
export type GuardedItems = Readonly<Record<string, "fortune" | "pick">>;

/**
 * 광고 스크립트가 있으면 안 되는 화면인가.
 * 운세는 생년월일 칸이 있고, 맞히기는 주소에 고른 답의 코드가 있다.
 */
export function isAdFree(pathname: string, search: string, items: GuardedItems): boolean {
  const [root, slug, page] = pathname.split("/").filter(Boolean);
  const kind = root === "t" ? items[slug] : undefined;
  if (kind === "fortune") return true;
  return kind === "pick" && (page === "play" || new URLSearchParams(search).has("s"));
}

let loaded = false;

/** 광고 스크립트는 사이트 안에서 화면을 옮겨도 문서에 남는다. 이 문서에서 불러왔는지 적어 둔다. */
export const markAdsLoaded = (): void => {
  loaded = true;
};
export const adsLoaded = (): boolean => loaded;
