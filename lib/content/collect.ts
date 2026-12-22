/**
 * content/items/*.ts를 모아 목록으로 만든다. 파일을 추가하면 저절로 등록된다. 손으로 고치는 목록은 없다.
 * 앱은 registry.ts(content/modules.ts로 번들러가 모은다), 스크립트와 테스트는 files.ts(폴더를 읽는다)가 이 함수를 쓴다.
 */
import type { Item } from "./types.ts";

/** @param modules 파일 경로 → 그 파일의 default export */
export function collectItems(modules: Record<string, unknown>): Item[] {
  // 모으기가 잘못되면 사이트가 조용히 비어 버리므로 멈춘다.
  if (Object.keys(modules).length === 0) throw new Error("content/items에서 콘텐츠를 하나도 찾지 못했습니다");
  return Object.entries(modules).map(([path, value]) => {
    const name = path.split("/").at(-1)!.replace(/\.ts$/, "");
    const item = value as Item | undefined;
    if (!item || typeof item !== "object") throw new Error(`content/items/${name}.ts: export default가 없습니다`);
    if (item.slug !== name) throw new Error(`content/items/${name}.ts: slug("${item.slug}")가 파일 이름과 다릅니다`);
    return item;
  });
}
