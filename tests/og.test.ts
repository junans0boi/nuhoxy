import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { STAMP_TEXT } from "../lib/card/layout.ts";
import { itemFiles, readItem } from "../lib/content/files.ts";
import {
  ART,
  fitCharge,
  HOME_CARD,
  itemCard,
  layoutOg,
  markLines,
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
  TITLE_WIDTH,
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

const texts = (card: OgCard) => [card.title, card.line, ...[card.tab, card.stage, card.caseNo].filter((text) => text !== undefined)];

test("OG 이미지의 모든 글자가 로컬 글꼴에 있다(외부 글꼴 요청 없음)", () => {
  for (const weight of ["Black", "ExtraBold"]) {
    const points = fontCodePoints(`node_modules/pretendard/dist/public/static/Pretendard-${weight}.otf`);
    assert.ok(points.has("가".codePointAt(0)!));
    for (const text of [`${SITE_NAME}?`, STAMP_TEXT, ...cards.flatMap(texts)]) {
      for (const char of ogText(text)) assert.ok(points.has(char.codePointAt(0)!), `${weight}에 없는 글자 ${JSON.stringify(char)}: ${text}`);
    }
  }
});

test("글자를 걸러 내도 콘텐츠의 글은 그대로다", () => {
  for (const text of cards.flatMap(texts)) assert.equal(ogText(text), text.normalize("NFC").trim());
});

test("혐의는 글자가 가장 커지게 나누되, 형광펜 자리와 붙여 읽는 말을 되도록 가르지 않는다", () => {
  assert.deepEqual(fitCharge("너 혹시 1월에만 갓생 살지?", 330, "1월에만").lines, ["너 혹시 1월에만", "갓생 살지?"]);
  assert.deepEqual(fitCharge("너 혹시 벌써 내년 운이 궁금했지?", 330, "벌써 내년 운").lines, ["너 혹시", "벌써 내년 운이", "궁금했지?"]);
  for (const line of fitCharge("너 혹시 “아무거나” 해 놓고 먹고 싶은 거 있지?", 330, "“아무거나”").lines) assert.ok(!/^(놓고|거) /.test(line), line);
});

test("형광펜은 혐의의 표시한 말에만, 줄이 바뀌면 줄마다 이어 긋는다. 결과 이름은 전체에 긋는다", () => {
  const marked = (lines: string[], mark?: string) => markLines(lines, mark).map((pieces) => pieces.map(({ text, marked }) => (marked ? `[${text}]` : text)).join(""));
  assert.deepEqual(marked(["너 혹시 “넵.”의", "마침표 보고 멈칫했지?"], "마침표"), ["너 혹시 “넵.”의", "[마침표] 보고 멈칫했지?"]);
  assert.deepEqual(marked(["너 혹시 벌써 내년", "운이 궁금했지?"], "벌써 내년 운"), ["너 혹시 [벌써 내년]", "[운]이 궁금했지?"]);
  assert.deepEqual(marked(["마침표", "감식반"]), ["[마침표]", "[감식반]"]);
  for (const card of cards.filter(({ kind }) => kind === "charge")) {
    const pieces = markLines(layoutOg(card).title.lines, card.mark).flat();
    assert.equal(pieces.filter(({ marked }) => marked).map(({ text }) => text).join(" "), card.mark, card.title);
  }
});

/** 그리기(render.tsx)가 쌓는 대로 글의 높이를 더한다. 제목과 그림이 나란한 줄, 한 줄, 단계 */
const stackHeight = ({ tab, title, under, stage }: OgLayout): number =>
  Math.max(ART.height, (tab ? textHeight(tab) : 0) + textHeight(title, TITLE_LEADING)) + TITLE_GAP + textHeight(under) + (stage ? STAGE_GAP + textHeight(stage) : 0);
const ROOM = OG_FRAME.content.bottom - OG_FRAME.content.top;

test("모든 미리보기의 글이 제자리에 들고 그림과 겹치지 않으며, 대화방의 작은 그림에서도 읽히는 크기다", () => {
  for (const card of cards) {
    const layout = layoutOg(card);
    const { tab, title, under, stage } = layout;
    // 대화방 미리보기는 폭 280px쯤이다. 84px은 거기서 20px로 보인다.
    assert.ok(title.size >= 84, `${card.title}: ${title.size}`);
    assert.ok(title.lines.length <= (card.kind === "name" ? 2 : 4) && under.lines.length <= 1 && (stage?.lines.length ?? 0) <= 1 && (tab?.lines.length ?? 0) <= 1, card.line);
    assert.equal(title.lines.join(" "), card.title);
    assert.equal(under.lines.join(" "), card.line);
    assert.equal(stage?.lines.join(" "), card.stage);
    assert.equal(tab?.lines.join(" "), card.tab);
    assert.ok(Math.abs(layout.height - stackHeight(layout)) < 0.01, card.title);
    assert.ok(layout.height <= ROOM, `${card.title}: ${layout.height}`);
    for (const text of [title, ...(tab ? [tab] : [])]) for (const line of text.lines) assert.ok(widthOf(line) * text.size <= TITLE_WIDTH, `${card.title}: ${line}`);
    for (const text of [under, ...(stage ? [stage] : [])]) for (const line of text.lines) assert.ok(widthOf(line) * text.size <= TEXT_WIDTH, `${card.title}: ${line}`);
  }
});

test("한 줄이 길고 단계까지 있으면 이름을 줄여 그림 안에 넣는다", () => {
  const card: OgCard = { kind: "name", title: "갑자기 문어 얘기", line: "한 줄이 길어서 두 줄이 되고 그래도 끝나지 않아서 계속 이어지는 결과의 아주 긴 한 줄", stage: "5단계 중 4단계", stamp: true, tab: "단톡방 유형 테스트", art: "groupchat", topic: "chat" };
  const layout = layoutOg(card);
  assert.equal(layout.under.lines.length, 2);
  assert.ok(stackHeight(layout) <= ROOM, `${stackHeight(layout)}`);
  assert.ok(layout.title.size < layoutOg({ ...card, line: "짧다", stage: undefined }).title.size, "이름을 줄이는 경우를 시험한다");
});

test("편의 그림은 혐의가 가장 크고, 제목은 그 아래에 있다", () => {
  for (const item of items) {
    const card = itemCard(item);
    assert.deepEqual([card.title, card.mark, card.line, card.art, card.topic], [item.charge, item.chargeMark, item.title, item.slug, item.topic]);
    assert.ok(!card.stamp, "아직 풀지 않은 사람에게 딱 걸림을 찍지 않는다");
    const { title, under } = layoutOg(card);
    assert.ok(title.size > under.size * 1.6, `${item.slug}: ${title.size}`);
  }
  assert.equal(HOME_CARD.tab, undefined);
});

test("결과 그림은 결과 화면과 같은 순서다. 콘텐츠 제목, 이름, 한 줄, 그 아래 단계. 모의고사는 등수를 적지 않는다", () => {
  for (const item of items) {
    for (const result of item.results) {
      const card = resultCard(item, result);
      assert.deepEqual([card.tab, card.title, card.line], [item.title, result.title, result.say]);
      assert.equal(card.stage?.includes("단계 중") ?? false, item.kind === "level", card.stage);
      assert.equal(card.stamp, item.kind === "level" || item.kind === "type", item.slug);
      assert.ok(!texts(card).some((text) => text.includes("등급")), card.title);
    }
  }
});

test("이모지와 지원하지 않는 글자는 뺀다", () => {
  assert.equal(ogText("연애 💘 유형 👩‍👩‍👧 テスト\n끝"), "연애 유형 끝");
});
