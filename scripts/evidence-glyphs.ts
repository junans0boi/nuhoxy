/**
 * 증거물 그림 속 글자를 외곽선으로 바꿔 lib/design/evidence-glyphs.ts에 적는다. `npm run evidence:glyphs`
 * 저장 이미지와 링크 미리보기는 SVG 안에서 웹 글꼴을 쓸 수 없어 글자 모양을 그대로 넣는다. Pretendard(OFL)에서 뽑는다.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { EVIDENCE_KEYS, evidenceMarkup } from "../lib/design/evidence.ts";

interface Glyph {
  advanceWidth: number;
  path: { commands: { command: string; args: number[] }[] };
}
interface Font {
  unitsPerEm: number;
  glyphForCodePoint(code: number): Glyph;
}
// next/font가 쓰는 글꼴 읽개를 빌린다. 이 스크립트를 돌릴 때만 필요하고 사이트에는 들어가지 않는다.
const kit = createRequire(import.meta.url)("next/dist/compiled/@next/font/dist/fontkit");
const create: (data: Buffer) => Font = kit.create ?? kit.default.create ?? kit.default;
const font = create(readFileSync("node_modules/pretendard/dist/public/static/Pretendard-ExtraBold.otf"));

const chars = new Set<string>();
for (const key of [...EVIDENCE_KEYS, ""]) {
  evidenceMarkup(key, (_x, _y, _size, text) => {
    for (const char of text) chars.add(char);
    return "";
  });
}
const scale = 1000 / font.unitsPerEm;
const letter: Record<string, string> = { moveTo: "M", lineTo: "L", quadraticCurveTo: "Q", bezierCurveTo: "C", closePath: "Z" };
const rows = [...chars].sort().map((char) => {
  const glyph = font.glyphForCodePoint(char.codePointAt(0)!);
  // 글꼴은 위가 +이고 SVG는 아래가 +다.
  const path = glyph.path.commands.map(({ command, args }) => letter[command] + args.map((n, i) => Math.round(n * scale) * (i % 2 ? -1 : 1) || 0).join(" ")).join("");
  return `  ${JSON.stringify(char)}: [${Math.round(glyph.advanceWidth * scale)}, ${JSON.stringify(path)}],`;
});
writeFileSync(
  "lib/design/evidence-glyphs.ts",
  `/** scripts/evidence-glyphs.ts가 만든다. 손으로 고치지 않는다. 글자마다 [너비, 외곽선]이고 글자 크기를 1000으로 본다. */\nexport const GLYPHS: Readonly<Record<string, readonly [advance: number, path: string]>> = {\n${rows.join("\n")}\n};\n`,
);
console.log(`글자 ${rows.length}개`);
