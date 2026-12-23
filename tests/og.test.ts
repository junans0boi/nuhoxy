import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { itemFiles, readItem } from "../lib/content/files.ts";
import { fitTitle, HOME_CARD, itemCard, layoutOg, LINE_LEADING, type OgCard, ogText, resultCard, TITLE_GAP, TITLE_LEADING } from "../lib/og/cards.ts";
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

const texts = (card: OgCard) => [card.title, card.line, ...(card.say === undefined ? [] : [card.say])];

// 제목 글꼴에 없는 글자는 Pretendard로 그린다. 거기에도 없으면 생성기가 외부에서 글꼴을 받는다.
test("OG 이미지의 모든 글자가 로컬 글꼴에 있다(외부 글꼴 요청 없음)", () => {
  const points = fontCodePoints("node_modules/pretendard/dist/public/static/Pretendard-ExtraBold.otf");
  assert.ok(points.has("가".codePointAt(0)!));
  for (const text of [SITE_NAME, ...cards.flatMap(texts)]) {
    for (const char of ogText(text)) assert.ok(points.has(char.codePointAt(0)!), `없는 글자 ${JSON.stringify(char)}: ${text}`);
  }
});

test("글자를 걸러 내도 콘텐츠의 글은 그대로다", () => {
  for (const text of cards.flatMap(texts)) assert.equal(ogText(text), text.normalize("NFC").trim());
});

test("제목은 글자가 가장 커지는 줄 수로, 같으면 고르게 나눈다", () => {
  assert.deepEqual(fitTitle("3문 1답").lines, ["3문 1답"]);
  assert.deepEqual(fitTitle("못 본 척 장인").lines, ["못 본 척", "장인"]);
  assert.deepEqual(fitTitle("아무거나라며").lines, ["아무거나라며"]);
});

test("모든 미리보기의 글이 얼굴과 겹치지 않고, 줄여도 읽히는 크기다", () => {
  for (const card of cards) {
    const { title, under, foot } = layoutOg(card);
    assert.ok(title.size >= 96, `${card.title}: ${title.size}`);
    assert.ok(title.lines.length <= 2 && under.lines.length <= 2 && (foot?.lines.length ?? 0) <= 2, card.line);
    assert.equal(title.lines.join(" "), card.title);
    assert.equal(under.lines.join(" "), card.say ?? card.line);
    if (foot) assert.equal(foot.lines.join(" "), card.line);
  }
});

test("결과 그림에는 이름 아래에 결과의 한 줄이, 맨 아래에 콘텐츠 제목이 들어간다. 모의고사는 등수를 적지 않는다", () => {
  for (const item of items) {
    for (const result of item.results) {
      const card = resultCard(item, result);
      assert.equal(card.say, result.say);
      assert.ok(card.line.startsWith(item.title));
      assert.equal(card.line.includes("단계 중"), item.kind === "level", card.line);
      assert.ok(!card.line.includes("등급"), card.line);
      // 위아래 여백과 사이트 이름을 뺀 높이(630 - 56 × 2 - 44) 안에 틈을 두고 들어간다.
      const { title, under, foot } = layoutOg(card);
      const height = title.lines.length * title.size * TITLE_LEADING + TITLE_GAP + [under, foot!].reduce((sum, text) => sum + text.lines.length * text.size * LINE_LEADING, 0);
      assert.ok(height <= 630 - 56 * 2 - 44 - 32, `${item.slug}/${result.key}: ${height}`);
    }
  }
  assert.equal(itemCard(items[0]).say, undefined);
});

test("이모지와 지원하지 않는 글자는 뺀다", () => {
  assert.equal(ogText("연애 💘 유형 👩‍👩‍👧 テスト\n끝"), "연애 유형 끝");
});
