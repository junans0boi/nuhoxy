import type { Item } from "@/lib/content/types";
import type { KindModule } from "./contract";

/** kinds/<kind>/index.ts를 모은다. 손으로 고치는 목록이 없다. */
const kinds = new Map(
  Object.entries(import.meta.glob("./*/index.ts", { eager: true, import: "default" })).map(([path, value]) => {
    const folder = path.split("/").at(-2);
    // 각 폴더는 defineKind로 자기 콘텐츠 타입을 맞춰 두었다. 여기서는 kind로 짝을 찾으므로 타입을 넓힌다.
    const kind = value as KindModule<Item> | undefined;
    if (!kind || kind.kind !== folder) throw new Error(`kinds/${folder}/index.ts: kind가 폴더 이름과 다릅니다`);
    return [kind.kind, kind];
  }),
);

/** 화면이 아직 없는 형식이면 undefined */
export const kindOf = (item: Item): KindModule<Item> | undefined => kinds.get(item.kind);
