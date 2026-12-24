/** 저장 이미지 두 가지의 배치를 같은 기준으로 본다. card.test.ts와 versus.test.ts가 쓴다. */
import assert from "node:assert/strict";
import {
  type BoxOp,
  CARD_WIDTH,
  INNER_WIDTH,
  INNER_X,
  type Measure,
  SAFE_BOTTOM,
  SAFE_TOP,
  type SheetLayout,
  type StampOp,
  type TextOp,
} from "../lib/card/sheet.ts";

/** 모든 글자의 너비를 글자 크기와 같게 보는 가짜 측정. 실제보다 넓다. */
export const wideMeasure: Measure = (text, size) => [...text].length * size;

export const boxesOf = ({ ops }: SheetLayout): BoxOp[] => ops.filter((op): op is BoxOp => op.kind === "box");

interface Rect {
  left: number;
  right: number;
  top: number;
  bottom: number;
}
const overlaps = (a: Rect, b: Rect) => a.left < b.right - 0.01 && b.left < a.right - 0.01 && a.top < b.bottom - 0.01 && b.top < a.bottom - 0.01;

/** 글자가 실제로 차지하는 자리. 한글은 줄 가운데에서 위아래로 글자 크기의 절반을 넘지 않는다. */
function rectOf(op: TextOp, measure: Measure): Rect {
  const width = measure(op.text, op.size, op.role);
  const left = op.align === "left" ? op.x : op.align === "right" ? op.x - width : op.x - width / 2;
  return { left, right: left + width, top: op.y - op.size / 2, bottom: op.y + op.size / 2 };
}

function stampRect({ cx, cy, width, height, rotate }: StampOp): Rect {
  const angle = (Math.abs(rotate) * Math.PI) / 180;
  const [w, h] = [width * Math.cos(angle) + height * Math.sin(angle), height * Math.cos(angle) + width * Math.sin(angle)];
  return { left: cx - w / 2, right: cx + w / 2, top: cy - h / 2, bottom: cy + h / 2 };
}

/**
 * 판정서는 기운 채로 그림과 안전 영역 안에 들고 로고 줄, 주소 줄과 겹치지 않는다.
 * 판정서 안의 글은 안쪽 여백 안에 있고, 글끼리, 글과 도장이 겹치지 않는다. 바탕 칸은 글을 반만 덮지 않는다.
 */
export function assertSheet({ sheet, ops, desk }: SheetLayout, name: string, measure: Measure) {
  const center = { x: sheet.x + sheet.width / 2, y: sheet.y + sheet.height / 2 };
  const angle = (sheet.rotate * Math.PI) / 180;
  const turn = (x: number, y: number) => ({
    x: center.x + (x - center.x) * Math.cos(angle) - (y - center.y) * Math.sin(angle),
    y: center.y + (x - center.x) * Math.sin(angle) + (y - center.y) * Math.cos(angle),
  });
  const [left, right, bottom] = [sheet.x, sheet.x + sheet.width, sheet.y + sheet.height];
  const corners = [turn(left, sheet.y - sheet.tab.height), turn(left + sheet.tab.width, sheet.y - sheet.tab.height), turn(right, sheet.y), turn(left, bottom), turn(right, bottom)];
  const deskRects = desk.map((op) => rectOf(op, measure));
  const middle = (SAFE_TOP + SAFE_BOTTOM) / 2;
  const above = Math.max(...deskRects.filter((rect) => rect.bottom < middle).map((rect) => rect.bottom));
  const below = Math.min(...deskRects.filter((rect) => rect.top > middle).map((rect) => rect.top));
  for (const { x, y } of corners) {
    assert.ok(x >= 0 && x <= CARD_WIDTH, `${name}: 판정서 가로 ${x}`);
    assert.ok(y >= above && y <= below, `${name}: 판정서 세로 ${y} (${above}~${below})`);
  }
  for (const rect of deskRects) assert.ok(rect.top >= SAFE_TOP && rect.bottom <= SAFE_BOTTOM && rect.left >= 0 && rect.right <= CARD_WIDTH, `${name}: ${JSON.stringify(rect)}`);
  deskRects.forEach((rect, i) => deskRects.slice(i + 1).forEach((other) => assert.ok(!overlaps(rect, other), `${name}: 책상 위 글이 겹친다`)));

  const inside = ({ left, right, top, bottom }: Rect, what: string) => {
    assert.ok(left >= INNER_X - 0.01 && right <= INNER_X + INNER_WIDTH + 0.01, `${name}: 가로로 넘친다 ${what}`);
    assert.ok(top >= sheet.y && bottom <= sheet.y + sheet.height - 20, `${name}: 세로로 넘친다 ${what}`);
  };
  const [tab, ...texts] = ops.filter((op): op is TextOp => op.kind === "text").map((op) => ({ text: op.text, rect: rectOf(op, measure) }));
  assert.ok(tab.rect.left >= sheet.x && tab.rect.right <= sheet.x + sheet.tab.width && sheet.tab.width <= sheet.width, `${name}: 색인`);
  texts.forEach(({ text, rect }, i) => {
    inside(rect, text);
    for (const other of texts.slice(i + 1)) assert.ok(!overlaps(rect, other.rect), `${name}: ${text} / ${other.text}`);
  });
  for (const op of ops) {
    if (op.kind === "stamp") {
      inside(stampRect(op), op.text);
      for (const { text, rect } of texts) assert.ok(!overlaps(stampRect(op), rect), `${name}: 도장과 ${text}`);
    } else if (op.kind === "art") {
      const art = { left: op.x, right: op.x + op.width, top: op.y, bottom: op.y + op.height };
      inside(art, op.of);
      assert.ok(art.bottom <= sheet.y + sheet.head.height, `${name}: 그림이 머리 밖으로 나온다`);
      for (const { text, rect } of texts) assert.ok(!overlaps(art, rect), `${name}: 그림과 ${text}`);
    } else if (op.kind === "box") {
      const box = { left: op.x, right: op.x + op.width, top: op.y, bottom: op.y + op.height };
      inside(box, "칸");
      for (const { text, rect } of texts) {
        const holds = rect.left >= box.left && rect.right <= box.right && rect.top >= box.top && rect.bottom <= box.bottom;
        assert.ok(holds || !overlaps(box, rect), `${name}: 칸 밖으로 나온 글 ${text}`);
      }
    }
  }
}
