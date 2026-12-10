import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { LOCAL_TESTS } from "../content/tests/index.ts";
import {
  FORTUNE_CARD,
  HOME_CARD,
  MINORITY_CARD,
  type OgCard,
  ogText,
  resultCard,
  testCard,
  TREE_CARD,
} from "../lib/og/cards.ts";
import { emojiFileName } from "../lib/og/emoji.ts";
import { SITE_HOST, SITE_NAME } from "../lib/site.ts";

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

const cards: OgCard[] = [
  HOME_CARD,
  TREE_CARD,
  FORTUNE_CARD,
  MINORITY_CARD,
  ...LOCAL_TESTS.map(testCard),
  ...LOCAL_TESTS.flatMap((item) => item.results.map((result) => resultCard(item, result))),
];

test("OG 이미지의 모든 글자가 로컬 글꼴에 있다(외부 글꼴 요청 없음)", () => {
  for (const weight of ["SemiBold", "Bold", "ExtraBold"]) {
    const points = fontCodePoints(`node_modules/pretendard/dist/public/static/Pretendard-${weight}.otf`);
    assert.ok(points.has("가".codePointAt(0)!));
    for (const card of cards) {
      for (const text of [card.eyebrow, card.title, card.line, SITE_NAME, SITE_HOST]) {
        for (const char of ogText(text)) {
          assert.ok(points.has(char.codePointAt(0)!), `${weight}에 없는 글자 ${JSON.stringify(char)}: ${text}`);
        }
      }
    }
  }
});

test("글자를 걸러 내도 로컬 콘텐츠의 문구는 그대로다", () => {
  for (const card of cards) {
    for (const text of [card.eyebrow, card.title, card.line]) {
      assert.equal(ogText(text), text.normalize("NFC").trim(), text);
    }
  }
});

test("이모지와 지원하지 않는 글자는 뺀다", () => {
  assert.equal(ogText("연애 💘 유형 👩‍👩‍👧 テスト\n끝"), "연애 유형 끝");
});

test("이모지 그림 파일 이름은 Twemoji 규칙을 따른다", () => {
  assert.equal(emojiFileName("⚡"), "26a1.svg");
  assert.equal(emojiFileName("⚖️"), "2696.svg", "ZWJ가 없으면 FE0F를 뺀다");
  assert.equal(emojiFileName("🗂️"), "1f5c2.svg");
  assert.equal(emojiFileName("👩‍❤️‍👨"), "1f469-200d-2764-fe0f-200d-1f468.svg", "ZWJ 묶음은 FE0F를 둔다");
});
