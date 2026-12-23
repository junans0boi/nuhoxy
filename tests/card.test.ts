import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ANSWER_HEADING,
  balanceText,
  BRAG_HEADING,
  BUBBLE,
  type BubbleOp,
  CARD_WIDTH,
  type CardLayout,
  type CardSpec,
  layoutCard,
  MAX_TEXT_WIDTH,
  type Measure,
  MIN_FACE,
  MIN_SPICY_FACE,
  type NoteOp,
  SAFE_BOTTOM,
  SAFE_TOP,
  SPICY_LEAD,
  tiltedHeight,
  wrapText,
} from "../lib/card/layout.ts";
import { cardSpec, stageLabel } from "../lib/card/spec.ts";
import { SPICY_LIMIT } from "../lib/content/check.ts";
import { itemFiles, readItem } from "../lib/content/files.ts";
import { COLORS } from "../lib/content/types.ts";
import { SITE_HOST } from "../lib/site.ts";
import { examItem, levelItem, typeItem } from "./fixtures.ts";

/** 모든 글자의 너비를 글자 크기와 같게 보는 가짜 측정. 실제보다 넓다. */
const measure: Measure = (text, size) => [...text].length * size;

const spec: CardSpec = {
  eyebrow: "도파민력 테스트",
  title: "딱 하나만 협회장",
  say: "하나만 보고 잔다고 했다. 하나가 좀 길었다.",
  brag: "하나만 본다는 약속을 매일 새로 한다.",
  color: "yellow",
  face: { shape: "bread", color: "orange", eyes: "side", mouth: "wavy" },
};
const answer = { question: "자기 전에 영상 하나만 보기로 했다", choice: "하나가 끝나면 다음 하나를 본다" };

/** 그린 순서대로 읽은 글. 얼굴, 쪽지, 점선은 자리만 적고, 말풍선은 자리 뒤에 안의 글을 적는다. */
const read = ({ ops }: CardLayout) =>
  ops
    .map((op) =>
      op.kind === "text" ? op.text : op.kind === "bubble" ? ["[말풍선]", ...op.lines.map((line) => line.text)].join(" ") : { face: "[얼굴]", note: "[쪽지]", rule: "[점선]" }[op.kind],
    )
    .join(" ");
const bubbles = ({ ops }: CardLayout) => ops.filter((op): op is BubbleOp => op.kind === "bubble");
const faceSize = ({ ops }: CardLayout) => ops.flatMap((op) => (op.kind === "face" ? [op.size] : []))[0];

/** 위에서 아래로 겹치지 않고, 주소까지 스토리 버튼이 덮지 않는 자리에 들고, 쪽지 글은 쪽지 안에 있다. */
function assertSafe({ ops }: CardLayout, name: string) {
  let above = SAFE_TOP;
  let note: NoteOp | undefined;
  for (const op of ops) {
    const tilted = op.kind === "bubble" ? tiltedHeight(op.width, op.height, op.rotate, op.cut) / 2 : 0;
    const [top, bottom] =
      op.kind === "face"
        ? [op.y, op.y + op.size]
        : op.kind === "note"
          ? [op.y - op.cut, op.y + op.border]
          : op.kind === "rule"
            ? [op.y - 2, op.y + 2]
            : op.kind === "bubble"
              ? [op.cy - tilted, op.cy + tilted]
              : [op.y - op.size / 2, op.y + op.size / 2];
    assert.ok(top >= above - 1e-6 && bottom <= SAFE_BOTTOM, `${name}: ${JSON.stringify(op)}`);
    above = bottom;
    if (op.kind === "note") {
      note = op;
      assert.ok(op.x - op.cut >= 0 && op.x + op.width + op.cut <= CARD_WIDTH && op.y + op.height + op.shadow <= SAFE_BOTTOM, `${name}: 쪽지`);
      assert.ok(op.shadow >= op.cut, `${name}: 칼선은 비워 둔 그림자 자리 안에 든다`);
    } else if (note && bottom <= note.y + note.height) {
      const width = op.kind === "text" ? measure(op.text, op.size, op.font) : op.kind === "rule" ? op.width : Infinity;
      assert.ok(width <= note.width - note.border * 2, `${name}: ${JSON.stringify(op)}`);
    } else if (note) {
      // 쪽지 아래에는 주소만 온다. 쪽지와 그 그림자를 벗어나 있다.
      assert.ok(top >= note.y + note.height + note.shadow, `${name}: ${JSON.stringify(op)}`);
    }
    if (op.kind === "bubble") {
      // 말풍선 글은 말풍선 안에, 말풍선은 꼬리와 칼선까지 그림 안에 든다.
      for (const line of op.lines) assert.ok(measure(line.text, op.size, "body") <= op.width - op.padX * 2, `${name}: ${line.text}`);
      assert.ok(op.lines.at(-1)!.y + op.size / 2 <= op.height / 2, `${name}: 말풍선 높이`);
      const reach = op.width / 2 + BUBBLE.tail + op.cut;
      assert.ok(op.cx - reach >= 0 && op.cx + reach <= CARD_WIDTH, `${name}: 말풍선 가로`);
    }
    if (op.kind === "text") {
      assert.equal(op.x, CARD_WIDTH / 2);
      assert.ok(measure(op.text, op.size, op.font) <= MAX_TEXT_WIDTH, `${name}: ${op.text}`);
    }
  }
}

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

test("콘텐츠 제목, 얼굴, 결과 이름, 한 줄, 쪽지, 주소가 위에서 아래로 놓인다", () => {
  const layout = layoutCard(spec, measure);
  assert.equal(layout.background, COLORS.yellow);
  assert.equal(read(layout), `${spec.eyebrow} [얼굴] ${spec.title} ${spec.say} [쪽지] ${BRAG_HEADING} ${spec.brag} ${SITE_HOST}`);
  assertSafe(layout, "답 없음");
});

test("내가 고른 답은 쪽지의 자랑할 점 아래에 질문과 함께 들어간다", () => {
  const short = { ...spec, title: "협회장", say: "하나가 좀 길었다." };
  const layout = layoutCard({ ...short, answer }, measure);
  assert.ok(read(layout).endsWith(`[쪽지] ${BRAG_HEADING} ${spec.brag} [점선] ${answer.question} ${answer.choice} ${SITE_HOST}`), read(layout));
  assertSafe(layout, "답 있음");
  // 빈 답은 없는 것과 같다.
  assert.equal(read(layoutCard({ ...short, answer: { question: "질문", choice: "" } }, measure)), read(layoutCard(short, measure)));
});

test("글이 길어 얼굴이 작아지면 질문부터, 그다음 답을 뺀다", () => {
  const withoutQuestion = layoutCard({ ...spec, answer }, measure);
  assert.ok(read(withoutQuestion).endsWith(`[점선] ${ANSWER_HEADING} ${answer.choice} ${SITE_HOST}`), read(withoutQuestion));

  const long = { ...spec, label: "5단계 중 4단계", say: "하나만 보고 잔다고 했다. 하나가 좀 길었다. 그래서 하나를 더 봤다." };
  const withoutAnswer = layoutCard({ ...long, answer: { ...answer, choice: "하나가 끝나면 다음 하나를 보고 그다음 하나도 본다" } }, measure);
  assert.ok(read(withoutAnswer).endsWith(`${BRAG_HEADING} ${spec.brag} ${SITE_HOST}`), read(withoutAnswer));

  for (const [name, layout] of Object.entries({ withoutQuestion, withoutAnswer })) {
    assert.ok(faceSize(layout) >= MIN_FACE, `${name}: ${faceSize(layout)}`);
    assertSafe(layout, name);
  }
});

test("줄이는 순서: 질문을 빼고, 답을 둔 채 0.9배, 답을 빼고 1배, 0.9배, 0.8배", () => {
  /** 쪽지에 남은 답과 글자 배율. 결과 이름의 크기(116)로 배율을 읽는다. */
  const stateOf = (layout: CardLayout) => {
    const text = read(layout);
    const kept = text.includes(answer.question) ? "질문과 답" : text.includes(ANSWER_HEADING) ? "답" : "없음";
    const title = layout.ops.find((op) => op.kind === "text" && op.font === "title");
    return `${kept} ${Math.round(((title as { size: number }).size / 116) * 10) / 10}`;
  };
  // 한 줄을 조금씩 늘리며 바뀌는 차례를 모은다.
  const seen: string[] = [];
  for (let words = 1; words <= 40; words++) {
    const state = stateOf(layoutCard({ ...spec, say: "가나 ".repeat(words).trim(), answer }, measure));
    if (seen.at(-1) !== state) seen.push(state);
  }
  assert.deepEqual(seen, ["질문과 답 1", "답 1", "답 0.9", "없음 1", "없음 0.9", "없음 0.8"]);
});

test("길이 규칙을 꽉 채운 글도 겹치지 않고, 주소까지 스토리 버튼이 덮지 않는 자리에 든다", () => {
  const word = (length: number) => "가나다 ".repeat(20).slice(0, length - 1) + "끝";
  const full = { ...spec, eyebrow: word(16), label: "15문항 중 14개 맞힘", title: word(12), say: word(45), brag: word(45) };
  for (const [name, card] of Object.entries({ "답 없음": full, "답 있음": { ...full, answer: { question: word(60), choice: word(30) } } })) {
    const layout = layoutCard(card, measure);
    assertSafe(layout, name);
    assert.ok(faceSize(layout) >= MIN_FACE, `${name}: 얼굴 ${faceSize(layout)}`);
  }
});

test("모든 콘텐츠의 모든 결과가, 가장 긴 답을 골랐어도 안전 영역 안에 있고 얼굴이 작아지지 않는다", async () => {
  const longest = (texts: readonly string[]) => texts.reduce((a, b) => ([...b].length > [...a].length ? b : a), "");
  for (const item of await Promise.all(itemFiles().map(readItem))) {
    // 이유로 뽑힐 수 있는 답 가운데 가장 긴 질문과 가장 긴 보기를 짝지은 것. 실제로는 이보다 길 수 없다.
    const asked = item.kind === "level" || item.kind === "type" ? item.questions : [];
    const worst = { question: longest(asked.map((question) => question.text)), choice: longest(asked.flatMap((question) => question.choices.map((choice) => choice.text))) };
    for (const result of item.results) {
      const card = cardSpec(item, result);
      const cards: Record<string, CardSpec> = { "링크로 온 사람": card };
      if (asked.length > 0) cards["가장 긴 답"] = { ...card, answer: worst };
      if (item.kind === "exam") cards["맞힌 개수"] = { ...card, label: `${item.questions.length}문항 중 ${item.questions.length}개 맞힘` };
      if (item.kind === "pick") cards["채점표"] = { ...card, label: `친구 답 ${item.questions.length}개 중 ${item.questions.length}개 맞힘` };
      for (const [who, each] of Object.entries(cards)) {
        const name = `${item.slug}/${result.key} ${who}`;
        const layout = layoutCard(each, measure);
        assertSafe(layout, name);
        assert.ok(faceSize(layout) >= MIN_FACE, `${name}: 얼굴 ${faceSize(layout)}`);
        // 자랑할 점은 어떤 경우에도 빠지지 않는다.
        assert.ok(read(layout).includes(`${BRAG_HEADING} ${result.brag}`), name);
      }
    }
  }
});

test("단계는 한 줄 아래에, 전체가 몇 개인지까지 적는다. 모의고사는 등수를 적지 않는다", () => {
  const [level, exam, type] = [levelItem(), examItem(), typeItem()];
  assert.deepEqual([0, 3].map((i) => stageLabel(level, level.results[i])), ["5단계 중 1단계", "5단계 중 4단계"]);
  assert.equal(stageLabel(exam, exam.results[4]), undefined);
  assert.equal(stageLabel(type, type.results[0]), undefined);

  assert.equal(read(layoutCard(cardSpec(level, level.results[3]), measure)), `견본 테스트 [얼굴] 결과 3 3번이 나왔다 5단계 중 4단계 [쪽지] ${BRAG_HEADING} 3번이라 좋다 ${SITE_HOST}`);
  assert.ok(!read(layoutCard(cardSpec(exam, exam.results[4]), measure)).includes("등급"));
});

const spicy = {
  lines: ["속으로 보낸 답장 올해 1,204통. 전송은 3통.", "대화창 맨 아래는 3주째 친구의 물음표다.", "“그때 말했잖아” 했는데, 속으로 한 말이었다."],
  defense: "그 1,204통에 화난 말은 한 통도 없었다.",
} as const;

test("매운맛을 고르면 쪽지 자리에 머리말, 말풍선 딱지 셋, 변호가 들어가고 내 답은 빠진다", () => {
  const card = { ...spec, spicy: { lines: [...spicy.lines] as [string, string, string], defense: spicy.defense } };
  const layout = layoutCard({ ...card, answer }, measure);
  const text = read(layout);
  assert.ok(text.startsWith(`${spec.eyebrow} [얼굴] ${spec.title}`), text);
  assert.ok(text.includes(`${SPICY_LEAD} [말풍선] `), text);
  assert.ok(text.endsWith(`${spicy.defense} ${SITE_HOST}`), text);
  for (const line of spicy.lines) assert.ok(text.replaceAll(" [말풍선]", "").replace(/\s+/g, " ").includes(line), line);
  assert.ok(!text.includes(BRAG_HEADING) && !text.includes("[쪽지]") && !text.includes(answer.choice), text);
  // 줄 셋은 번갈아 왼쪽, 오른쪽에 붙고 꼬리도 그쪽으로 난다.
  assert.deepEqual(bubbles(layout).map((bubble) => [Math.sign(bubble.cx - CARD_WIDTH / 2), bubble.tail]), [[-1, "left"], [1, "right"], [-1, "left"]]);
  assertSafe(layout, "매운맛");
  assert.ok(faceSize(layout) >= MIN_SPICY_FACE, `얼굴 ${faceSize(layout)}`);
  // 매운맛이 없으면 지금 그대로다.
  assert.equal(read(layoutCard({ ...spec, answer }, measure)), read(layoutCard({ ...card, spicy: undefined, answer }, measure)));
});

test("매운맛 검사 상한(줄 32자, 변호 40자)을 꽉 채워도 말풍선은 두 줄, 변호도 두 줄 안이고 겹치지 않는다", () => {
  // 가장 짧은 낱말(두 글자)로 채우면 줄 끝에서 버려지는 자리가 가장 많다.
  const fill = (length: number, word = "가나") => (word + " ").repeat(length).slice(0, length - 1) + "끝";
  const full = {
    ...spec,
    eyebrow: fill(16),
    title: fill(8),
    say: fill(45),
    spicy: { lines: [fill(SPICY_LIMIT.line), fill(SPICY_LIMIT.line, "가나다라마"), fill(SPICY_LIMIT.line, "가")] as [string, string, string], defense: fill(SPICY_LIMIT.defense) },
  };
  // 결과 이름까지 두 줄이고 단계도 있으면 얼굴이 MIN_SPICY_FACE보다 작아질 수 있다. 그래도 겹치거나 넘치지는 않는다.
  const cards = { "결과 이름 한 줄": full, "모두 꽉 채움": { ...full, title: fill(12), label: "5단계 중 5단계" } };
  for (const [name, card] of Object.entries(cards)) {
    const layout = layoutCard(card, measure);
    assertSafe(layout, name);
    for (const bubble of bubbles(layout)) assert.ok(bubble.lines.length <= 2, `${name}: ${bubble.lines.join(" / ")}`);
    // 마지막 말풍선과 주소 사이가 변호다.
    const after = layout.ops.slice(layout.ops.lastIndexOf(bubbles(layout).at(-1)!) + 1, -1);
    assert.ok(after.length >= 1 && after.length <= 2, `${name}: ${JSON.stringify(after)}`);
    if (card === full) assert.ok(faceSize(layout) >= MIN_SPICY_FACE, `${name}: 얼굴 ${faceSize(layout)}`);
    else assert.ok(faceSize(layout) >= 150, `${name}: 얼굴 ${faceSize(layout)}`);
  }
});

test("매운맛이 있는 모든 콘텐츠의 모든 결과가 매운맛 카드로도 안전 영역 안에 든다", async () => {
  let checked = 0;
  for (const item of await Promise.all(itemFiles().map(readItem))) {
    for (const result of item.results) {
      if (!result.spicy) continue;
      const name = `${item.slug}/${result.key} 매운맛`;
      const layout = layoutCard({ ...cardSpec(item, result), spicy: result.spicy }, measure);
      assertSafe(layout, name);
      assert.ok(faceSize(layout) >= MIN_SPICY_FACE, `${name}: 얼굴 ${faceSize(layout)}`);
      assert.equal(bubbles(layout).length, 3, name);
      for (const bubble of bubbles(layout)) assert.ok(bubble.lines.length <= 2, `${name}: ${bubble.lines.join(" / ")}`);
      checked++;
    }
  }
  assert.ok(checked > 0, "매운맛이 있는 결과가 하나도 없다");
});
