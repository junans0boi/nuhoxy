/** 저장 이미지를 내보내는 길을 고른다. 브라우저마다 되는 일이 달라 한곳에 모은다. */

export interface Browser {
  userAgent: string;
  /** navigator.maxTouchPoints. 아이패드는 자기를 맥이라고 알려서 이것으로 가린다. */
  touchPoints: number;
  /** navigator.canShare가 이미지 파일을 받는가 */
  sharesFiles: boolean;
}

/** share: 공유 창의 "이미지 저장", download: 파일로 내려받기, show: 화면에 띄우고 꾹 눌러 저장 */
export type SaveWay = "share" | "download" | "show";

const isIOS = ({ userAgent, touchPoints }: Browser) => /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && touchPoints > 1);

/** 앱 안에서 열린 화면. 내려받기를 눌러도 아무 일이 없는 곳이 많다. */
export const isInApp = (browser: Browser): boolean =>
  /Instagram|KAKAOTALK|FBAN|FBAV|FB_IAB|NAVER\(|DaumApps|Line\/|; wv\)/i.test(browser.userAgent) ||
  // 아이폰의 정식 브라우저는 모두 Safari라고 적는다.
  (isIOS(browser) && !/Safari\//.test(browser.userAgent));

export function saveWay(browser: Browser): SaveWay {
  // 안드로이드와 PC의 공유 창에는 "저장"이 없어 바로 내려받는다.
  if (!isInApp(browser) && !isIOS(browser)) return "download";
  return browser.sharesFiles ? "share" : "show";
}

export const thisBrowser = (file: File): Browser => ({
  userAgent: navigator.userAgent,
  touchPoints: navigator.maxTouchPoints,
  sharesFiles: Boolean("share" in navigator && navigator.canShare?.({ files: [file] })),
});

export function download(file: File): void {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}
