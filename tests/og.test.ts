import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { itemFiles, readItem } from "../lib/content/files.ts";
import {
  fitTitle,
  HOME_CARD,
  itemCard,
  layoutOg,
  OG_FRAME,
  type OgCard,
  type OgLayout,
  ogText,
  resultCard,
  STAGE_GAP,
  TEXT_WIDTH,
  textHeight,
  TITLE_GAP,
  TITLE_LEADING,
  widthOf,
} from "../lib/og/cards.ts";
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

const texts = (card: OgCard) => [card.title, card.line, ...[card.eyebrow, card.stage].filter((text) => text !== undefined)];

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

/**
 * 그리기(render.tsx)가 쌓는 대로 글 칸의 높이를 더한다. 위 여백, 사이트 이름 줄, 틈, 제목, 한 줄, 단계, 틈, 아래 여백.
 * layoutOg가 이름을 줄일 때 빠뜨린 것이 있으면 그림 높이를 넘는다.
 */
function stackHeight({ title, under, stage }: OgLayout): number {
  const { padTop, padBottom, siteHeight, gap } = OG_FRAME;
  const middle = textHeight(title, TITLE_LEADING) + TITLE_GAP + textHeight(under) + (stage ? STAGE_GAP + textHeight(stage) : 0);
  return padTop + siteHeight + gap + middle + gap + padBottom;
}

/** 글이 얼굴 자리로 넘어가지 않는다. */
const fitsWidth = ({ top, title, under, stage }: OgLayout) =>
  widthOf(top) * OG_FRAME.siteSize <= TEXT_WIDTH && [title, under, ...(stage ? [stage] : [])].every((text) => text.lines.every((line) => widthOf(line) * text.size <= TEXT_WIDTH));

test("모든 미리보기의 글이 그림 안에 들고 얼굴과 겹치지 않으며, 줄여도 읽히는 크기다", () => {
  for (const card of cards) {
    const layout = layoutOg(card);
    const { title, under, stage } = layout;
    assert.ok(title.size >= 96, `${card.title}: ${title.size}`);
    assert.ok(title.lines.length <= 2 && under.lines.length <= 2 && (stage?.lines.length ?? 0) <= 1, card.line);
    assert.equal(title.lines.join(" "), card.title);
    assert.equal(under.lines.join(" "), card.line);
    assert.equal(stage?.lines.join(" "), card.stage);
    assert.ok(stackHeight(layout) <= OG_FRAME.height, `${card.title}: ${stackHeight(layout)}`);
    assert.ok(fitsWidth(layout), card.title);
  }
});

test("이름과 한 줄이 둘 다 두 줄이고 단계까지 있으면 이름을 줄여 그림 안에 넣는다", () => {
  const card: OgCard = { ...HOME_CARD, title: "갑자기 문어 얘기", line: "한 줄이 길어서 두 줄이 되고 그래도 끝나지 않는 결과의 한 줄", stage: "5단계 중 4단계" };
  const layout = layoutOg(card);
  assert.equal(layout.title.lines.length, 2);
  assert.equal(layout.under.lines.length, 2);
  assert.ok(layout.title.size < fitTitle(card.title).size, "이름을 줄이는 경우를 시험한다");
  assert.ok(stackHeight(layout) <= OG_FRAME.height, `${stackHeight(layout)}`);
  // 줄이지 않았다면 넘쳤다.
  assert.ok(stackHeight({ ...layout, title: fitTitle(card.title) }) > OG_FRAME.height);
});

test("결과 그림은 결과 화면과 같은 순서다. 사이트 이름 옆에 콘텐츠 제목, 이름, 한 줄, 그 아래 단계. 모의고사는 등수를 적지 않는다", () => {
  for (const item of items) {
    for (const result of item.results) {
      const card = resultCard(item, result);
      assert.equal(card.eyebrow, item.title);
      assert.equal(card.line, result.say);
      assert.equal(card.stage?.includes("단계 중") ?? false, item.kind === "level", card.stage);
      assert.ok(!texts(card).some((text) => text.includes("등급")), card.title);
      assert.ok(layoutOg(card).top.endsWith(` · ${item.title}`));
    }
  }
  assert.equal(itemCard(items[0]).eyebrow, undefined);
  assert.equal(layoutOg(HOME_CARD).top, ogText(SITE_NAME));
});

test("이모지와 지원하지 않는 글자는 뺀다", () => {
  assert.equal(ogText("연애 💘 유형 👩‍👩‍👧 テスト\n끝"), "연애 유형 끝");
});
