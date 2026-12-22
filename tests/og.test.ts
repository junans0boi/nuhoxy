import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { itemFiles, readItem } from "../lib/content/files.ts";
import { HOME_CARD, itemCard, type OgCard, ogText, resultCard } from "../lib/og/cards.ts";
import { SITE_NAME } from "../lib/site.ts";

/** OTF의 cmap 표에서 글꼴에 있는 코드 포인트를 읽는다(format 4, 12). */
function fontCodePoints(file: string): Set<number> {
  const font = readFileSync(file);
  const tables = font.readUInt16BE(4);
  let cmap = 0;
  for (let i = 0; i < tables; i++) {
    const record = 12 + i * 16;
    if (font.toString("latin1", record, record + 4) === "cmap") cmap = font.readUInt32BE(record + 8);
  }
  const points = new Set<number>();
  for (let i = 0; i < font.readUInt16BE(cmap + 2); i++) {
    const table = cmap + font.readUInt32BE(cmap + 4 + i * 8 + 4);
    const format = font.readUInt16BE(table);
    if (format === 12) {
      for (let group = 0; group < font.readUInt32BE(table + 12); group++) {
        const at = table + 16 + group * 12;
        for (let c = font.readUInt32BE(at); c <= font.readUInt32BE(at + 4); c++) points.add(c);
      }
    } else if (format === 4) {
      const segments = font.readUInt16BE(table + 6) / 2;
      for (let s = 0; s < segments; s++) {
        const end = font.readUInt16BE(table + 14 + s * 2);
        const start = font.readUInt16BE(table + 16 + (segments + s) * 2);
        for (let c = start; c <= end && c !== 0xffff; c++) points.add(c);
      }
    }
  }
  return points;
}

const items = await Promise.all(itemFiles().map(readItem));
const cards: OgCard[] = [HOME_CARD, ...items.flatMap((item) => [itemCard(item), ...item.results.map((result) => resultCard(item, result))])];

// 제목 글꼴에 없는 글자는 Pretendard로 그린다. 거기에도 없으면 생성기가 외부에서 글꼴을 받는다.
test("OG 이미지의 모든 글자가 로컬 글꼴에 있다(외부 글꼴 요청 없음)", () => {
  const points = fontCodePoints("node_modules/pretendard/dist/public/static/Pretendard-ExtraBold.otf");
  assert.ok(points.has("가".codePointAt(0)!));
  for (const text of [SITE_NAME, ...cards.flatMap((card) => [card.title, card.line])]) {
    for (const char of ogText(text)) assert.ok(points.has(char.codePointAt(0)!), `없는 글자 ${JSON.stringify(char)}: ${text}`);
  }
});

test("글자를 걸러 내도 콘텐츠의 글은 그대로다", () => {
  for (const text of cards.flatMap((card) => [card.title, card.line])) assert.equal(ogText(text), text.normalize("NFC").trim());
});

test("이모지와 지원하지 않는 글자는 뺀다", () => {
  assert.equal(ogText("연애 💘 유형 👩‍👩‍👧 テスト\n끝"), "연애 유형 끝");
});
