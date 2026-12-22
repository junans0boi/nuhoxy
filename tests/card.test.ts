import assert from "node:assert/strict";
import { test } from "node:test";
import {
  CARD_COLORS,
  CARD_HEIGHT,
  CARD_WIDTH,
  type CardOp,
  CONTENT_BOTTOM,
  CONTENT_TOP,
  layoutCard,
  MAX_TEXT_WIDTH,
  type Measure,
  type TextOp,
  treeRows,
  wrapText,
} from "../lib/card/layout.ts";
import { mixWithWhite, RESULT_CARD_MIX } from "../lib/color.ts";
import { SITE_HOST, SITE_NAME } from "../lib/site.ts";

/** 모든 글자의 너비를 글자 크기와 같게 보는 가짜 측정 */
const measure: Measure = (text, size) => [...text].length * size;

const texts = (ops: CardOp[]) => ops.filter((op): op is TextOp => op.kind === "text");
/** 바탕·로고 다음부터 스티커 자리·주소 앞까지가 본문이다. */
const body = (ops: CardOp[]) => ops.slice(2, -3);

const assertInside = (ops: CardOp[]) => {
  for (const op of body(ops)) {
    const [top, bottom, width] =
      op.kind === "text" ? [op.y - op.size / 2, op.y + op.size / 2, measure(op.text, op.size, op.weight)] : [op.y, op.y + op.height, op.width];
    assert.ok(top >= CONTENT_TOP && bottom <= CONTENT_BOTTOM, `세로 ${JSON.stringify(op)}`);
    assert.ok(width <= MAX_TEXT_WIDTH, `가로 ${JSON.stringify(op)}`);
  }
};

test("띄어쓰기에서 줄을 바꾸고 긴 낱말만 자른다", () => {
  const width = (text: string) => [...text].length;
  assert.deepEqual(wrapText("오늘도 칼퇴 성공", 6, width), ["오늘도 칼퇴", "성공"]);
  assert.deepEqual(wrapText("가나다라마바사 아", 3, width), ["가나다", "라마바", "사 아"]);
  assert.deepEqual(wrapText("가\n나", 9, width), ["가", "나"]);
  assert.deepEqual(wrapText("👨‍👩‍👧👨‍👩‍👧", 5, width), ["👨‍👩‍👧", "👨‍👩‍👧"], "이모지를 쪼개지 않는다");
});

test("트리 장식은 아래가 넓다", () => {
  assert.deepEqual(treeRows(0), []);
  assert.deepEqual(treeRows(3), [1, 2]);
  assert.deepEqual(treeRows(8), [1, 3, 4]);
  assert.equal(treeRows(50).reduce((a, b) => a + b), 50);
});

test("시안과 같은 자리: 로고 6.5%, 흰 이모지 칸 30%, 스티커 자리 81%·7.5%, 주소", () => {
  const ops = layoutCard({ eyebrow: "너 혹시 도파민 중독이야?", emoji: "⚡", title: "알림 노예", color: "#4DB8F5" }, measure);
  const [background, logo] = ops;
  assert.deepEqual(background, { kind: "box", x: 0, y: 0, width: CARD_WIDTH, height: CARD_HEIGHT, radius: 0, fill: mixWithWhite("#4DB8F5", RESULT_CARD_MIX) });
  assert.equal(logo.kind === "text" && logo.text, SITE_NAME);
  assert.equal(logo.kind === "text" && Math.round(logo.y - logo.size / 2), Math.round(CARD_HEIGHT * 0.065));

  const tile = ops.find((op) => op.kind === "box" && op.fill === CARD_COLORS.tile);
  assert.ok(tile?.kind === "box");
  assert.equal(Math.round(tile.width), Math.round(CARD_WIDTH * 0.3));

  const sticker = ops.at(-3);
  assert.ok(sticker?.kind === "box" && sticker.dash);
  assert.equal(Math.round(sticker.y), Math.round(CARD_HEIGHT * 0.81));
  assert.equal(Math.round(sticker.height), Math.round(CARD_HEIGHT * 0.075));
  assert.equal(texts(ops).at(-1)?.text, SITE_HOST);
  assertInside(ops);
});

test("글자는 검은색과 보조 글자색 두 가지뿐이고 한마디는 따옴표로 감싼다", () => {
  const ops = layoutCard(
    { eyebrow: "테스트", emoji: "🔥", title: "제목", score: "82점", description: "설명", punchline: "한마디", color: "#FF5A5F" },
    measure,
  );
  for (const op of texts(ops)) assert.ok([CARD_COLORS.text, CARD_COLORS.muted].includes(op.color), op.text);
  assert.ok(texts(ops).some((op) => op.text === "“한마디”"));
  const again = layoutCard({ title: "제목", punchline: "“이미 있음”" }, measure);
  assert.ok(texts(again).some((op) => op.text === "“이미 있음”"));
});

test("긴 문구도 본문 영역을 벗어나지 않는다", () => {
  const long = "아주 긴 한글 설명이 계속 이어집니다 ".repeat(40);
  const ops = layoutCard(
    { eyebrow: long, emoji: "🔥", title: long, score: "99점", description: long, punchline: long },
    measure,
  );
  assertInside(ops);
  assert.ok(texts(ops).some((op) => op.text.endsWith("…")));
});

test("신년운세처럼 여러 줄 설명도 줄을 지키며 본문 안에 든다", () => {
  const ops = layoutCard(
    {
      eyebrow: "2027 신년운세",
      emoji: "🔮",
      title: "조용히 쌓이는 해, 늦게 터지는 대박",
      description: ["돈 · 새는 돈부터 막으면 남는다", "일 · 하반기에 기회가 온다", "연애 · 먼저 연락하면 이긴다", "건강 · 잠이 보약"].join("\n"),
      punchline: "올해는 버티는 사람이 이긴다",
      color: "#A78BFA",
    },
    measure,
  );
  assertInside(ops);
  assert.ok(texts(ops).some((op) => op.text === "일 · 하반기에 기회가 온다"));
});

test("장식 50개를 흰 판 위에 모두 그린다", () => {
  const ops = layoutCard({ eyebrow: "내 트리 카드", title: "편지 50통 도착", ornaments: Array(50).fill("⭐") }, measure);
  assert.equal(texts(ops).filter((op) => op.text === "⭐").length, 50);
  assert.ok(ops.some((op) => op.kind === "box" && op.fill === CARD_COLORS.tile));
  assertInside(ops);
});

test("색이 없거나 잘못되면 회색 바탕", () => {
  for (const color of [undefined, "red"]) {
    const [background] = layoutCard({ eyebrow: "a", title: "b", color }, measure);
    assert.equal(background.kind === "box" && background.fill, CARD_COLORS.fallback);
  }
});
