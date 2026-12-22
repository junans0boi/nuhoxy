import assert from "node:assert/strict";
import { test } from "node:test";
import {
  balanceText,
  CARD_WIDTH,
  type CardSpec,
  layoutCard,
  MAX_TEXT_WIDTH,
  type Measure,
  SAFE_BOTTOM,
  SAFE_TOP,
  type TextOp,
  wrapText,
} from "../lib/card/layout.ts";
import { cardSpec, stageLabel } from "../lib/card/spec.ts";
import { COLORS } from "../lib/content/types.ts";
import { SITE_HOST } from "../lib/site.ts";
import { examItem, levelItem, typeItem } from "./fixtures.ts";

/** 모든 글자의 너비를 글자 크기와 같게 보는 가짜 측정. 실제보다 넓다. */
const measure: Measure = (text, size) => [...text].length * size;

const spec: CardSpec = {
  eyebrow: "도파민력 테스트",
  title: "딱 하나만 협회장",
  say: "하나만 보고 잔다고 했다. 하나가 좀 길었다.",
  color: "yellow",
  face: { shape: "bread", color: "orange", eyes: "side", mouth: "wavy" },
};

test("띄어쓰기에서 줄을 바꾸고 긴 낱말만 자른다", () => {
  const width = (text: string) => [...text].length;
  assert.deepEqual(wrapText("오늘도 칼퇴 성공", 6, width), ["오늘도 칼퇴", "성공"]);
  assert.deepEqual(wrapText("가나다라마바사 아", 3, width), ["가나다", "라마바", "사 아"]);
});

test("마지막 줄에 짧은 낱말 하나만 남기지 않는다", () => {
  const width = (text: string) => [...text].length;
  const text = "두 시간 고민한 일이 20분 자고 나니 다 풀렸다";
  assert.equal(wrapText(text, 23, width).at(-1), "풀렸다");
  const lines = balanceText(text, 23, width);
  assert.equal(lines.length, 2);
  assert.ok(width(lines[1]) > 8, lines.join(" / "));
});

test("두 줄이면 문장이 끝나는 곳에서 나눈다. 한쪽이 너무 짧으면 길이를 맞춘다", () => {
  const width = (text: string) => [...text].length;
  assert.deepEqual(balanceText("방금 봤는데 또 본다. 그새 뭐가 올라왔을까 봐.", 20, width), ["방금 봤는데 또 본다.", "그새 뭐가 올라왔을까 봐."]);
  const [first] = balanceText("아. 그새 뭐가 올라왔을까 봐 또 본다.", 18, width);
  assert.notEqual(first, "아.");
  assert.deepEqual(balanceText("말 많은 애, 안 보이는 애, 방 잘못 찾은 애", 20, width), ["말 많은 애, 안 보이는 애,", "방 잘못 찾은 애"]);
});

test("콘텐츠 제목, 얼굴, 결과 이름, 한 줄, 주소가 위에서 아래로 놓인다", () => {
  const { background, ops } = layoutCard(spec, measure);
  assert.equal(background, COLORS.yellow);
  const joined = ops.map((op) => (op.kind === "face" ? "[얼굴]" : op.text)).join(" ");
  assert.equal(joined, `${spec.eyebrow} [얼굴] ${spec.title} ${spec.say} ${SITE_HOST}`);
  const tops = ops.map((op) => op.y);
  assert.deepEqual(tops, [...tops].sort((a, b) => a - b));
});

test("길이 규칙을 꽉 채운 글도 겹치지 않고, 주소까지 스토리 버튼이 덮지 않는 자리에 든다", () => {
  const word = (length: number) => "가나다 ".repeat(20).slice(0, length - 1) + "끝";
  const { ops } = layoutCard({ ...spec, eyebrow: word(16), label: "15문항 중 14개 맞힘, 5등급 중 1등급", title: word(12), say: word(45) }, measure);
  let above = SAFE_TOP;
  for (const op of ops) {
    const [top, bottom] = op.kind === "face" ? [op.y, op.y + op.size] : [op.y - op.size / 2, op.y + op.size / 2];
    assert.ok(top >= above && bottom <= SAFE_BOTTOM, JSON.stringify(op));
    above = bottom;
  }
  for (const op of ops.filter((op): op is TextOp => op.kind === "text")) {
    assert.equal(op.x, CARD_WIDTH / 2);
    assert.ok(measure(op.text, op.size, op.font) <= MAX_TEXT_WIDTH, op.text);
  }
});

test("단계나 등급은 얼굴과 결과 이름 사이에, 전체가 몇 개인지까지 적는다", () => {
  const [level, exam, type] = [levelItem(), examItem(), typeItem()];
  assert.deepEqual([0, 3].map((i) => stageLabel(level, level.results[i])), ["5단계 중 1단계", "5단계 중 4단계"]);
  assert.deepEqual([0, 4].map((i) => stageLabel(exam, exam.results[i])), ["5등급 중 5등급", "5등급 중 1등급"]);
  assert.equal(stageLabel(type, type.results[0]), undefined);

  const { ops } = layoutCard(cardSpec(level, level.results[3]), measure);
  const joined = ops.map((op) => (op.kind === "face" ? "[얼굴]" : op.text)).join(" ");
  assert.equal(joined, `견본 테스트 [얼굴] 5단계 중 4단계 결과 3 3번이 나왔다 ${SITE_HOST}`);
});
