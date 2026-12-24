import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ANSWER_HEADING,
  BRAG_HEADING,
  type CardSpec,
  cardText,
  DEFENSE_HEADING,
  layoutCard,
  NAME,
  SPICY_HEADING,
  SPICY_LEAD,
  STAMP_TEXT,
} from "../lib/card/layout.ts";
import { CTA, type Measure, type SheetLayout, type StampOp, type TextOp } from "../lib/card/sheet.ts";
import { cardSpec, stageLabel } from "../lib/card/spec.ts";
import { balanceText, fitName, wrapText } from "../lib/card/text.ts";
import { SPICY_LIMIT } from "../lib/content/check.ts";
import { itemFiles, readItem } from "../lib/content/files.ts";
import { BASE } from "../lib/design/colors.ts";
import { TOPICS } from "../lib/content/topics.ts";
import { SITE_HOST } from "../lib/site.ts";
import { assertSheet, boxesOf, wideMeasure as measure } from "./card-sheet.ts";
import { examItem, fortuneItem, levelItem, pickItem, typeItem } from "./fixtures.ts";

const spec: CardSpec = {
  eyebrow: "도파민력 테스트",
  charge: "너 혹시 하나만 보고 끈다더니 열두 개째지?",
  topic: "habit",
  art: "dopamine",
  caseNo: "No.015",
  title: "딱 하나만 협회장",
  say: "하나만 보고 잔다고 했다. 하나가 좀 길었다.",
  brag: "하나만 본다는 약속을 매일 새로 한다.",
};
const answer = { question: "자기 전에 영상 하나만 보기로 했다", choice: "하나가 끝나면 다음 하나를 본다" };

/** 판정서 안의 글을 그린 순서대로 읽는다. */
const read = ({ ops }: SheetLayout) => ops.flatMap((op) => (op.kind === "text" ? [op.text] : op.kind === "dash" ? ["[점선]"] : op.kind === "stamp" ? ["[도장]"] : [])).join(" ");
/** 결과 이름의 줄. 형광펜은 결과 이름에만 긋는다. */
const nameLines = ({ ops }: SheetLayout) => ops.filter((op): op is TextOp => op.kind === "text" && op.highlight !== undefined);
const nameSize = (layout: SheetLayout) => nameLines(layout)[0].size;
const stampOf = ({ ops }: SheetLayout) => ops.find((op): op is StampOp => op.kind === "stamp");

/** 틀을 벗어나지 않고, 이름의 낱말이 잘리지 않고, 그리는 글자의 글꼴을 모두 미리 받는다. */
function assertCard(card: CardSpec, name: string, by: Measure = measure): SheetLayout {
  const layout = layoutCard(card, by);
  assertSheet(layout, name, by);
  assert.equal(nameLines(layout).map(({ text }) => text).join(" "), card.title, name);
  const loaded = new Set(cardText(card));
  for (const op of [...layout.ops, ...layout.desk]) {
    if (op.kind !== "text" && op.kind !== "stamp") continue;
    for (const char of op.text) assert.ok(loaded.has(char), `${name}: 미리 받지 않은 글자 ${char}`);
  }
  return layout;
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

test("이름은 글자가 가장 커지는 줄 수로 놓고, 붙여 읽는 말 사이는 끊지 않는다", () => {
  const em = (text: string) => [...text].length;
  const room = { width: 800, height: 400, max: 184, leading: 1 };
  assert.deepEqual(fitName("종신 총무", room, em), { size: 184, lines: ["종신", "총무"] });
  assert.deepEqual(fitName("눈치", room, em).lines, ["눈치"]);
  assert.deepEqual(fitName("눈치 안 보고 집에 감", room, em).lines, ["눈치 안 보고", "집에 감"]);
  assert.deepEqual(fitName("못 본 척 장인", { ...room, width: 500 }, em).lines, ["못 본 척", "장인"]);
  // 높이가 모자라면 한 줄로 간다.
  assert.deepEqual(fitName("마침표 감식반", { ...room, height: 120 }, em).lines, ["마침표 감식반"]);
  // 첫 줄만 좁으면(옆에 도장) 그 줄에 맞춘다.
  assert.ok(fitName("마침표 감식반", { ...room, firstWidth: 450 }, em).size <= 150);
});

test("색인, 혐의, 결과 이름, 한 줄, 자랑할 점이 위에서 아래로 놓이고, 종이 밖에 로고와 권하는 말, 주소가 있다", () => {
  const layout = assertCard(spec, "답 없음");
  assert.equal(layout.background, TOPICS.habit.tint);
  const text = read(layout);
  assert.ok(text.startsWith(`${spec.eyebrow} ${spec.charge} 판정 ${spec.title} `), text);
  assert.ok(text.endsWith(`${spec.say} ${BRAG_HEADING} ${spec.brag}`), text);
  assert.equal(layout.desk.map((op) => op.text).join(" "), `너 혹시 ? 판정서 No.015 ${CTA} ${SITE_HOST}`);
  assert.ok(!layoutCard({ ...spec, caseNo: undefined }, measure).desk.some((op) => op.text.includes("판정서")), "번호가 없으면 빼고 그린다");
});

test("결과 이름이 판정서에서 가장 크다", () => {
  const layout = layoutCard(spec, measure);
  const others = layout.ops.flatMap((op) => (op.kind === "text" && op.highlight === undefined ? [op.size] : []));
  assert.ok(nameSize(layout) >= Math.max(...others) * 2, `${nameSize(layout)}`);
});

test("도장은 유형·단계 편에만 찍고, 어떤 글과도 겹치지 않는다", () => {
  for (const [item, stamped] of [[levelItem(), true], [typeItem(), true], [examItem(), false], [pickItem(), false], [fortuneItem(), false]] as const) {
    const layout = assertCard(cardSpec(item, item.results[1]), item.kind);
    assert.equal(stampOf(layout)?.text, stamped ? STAMP_TEXT : undefined, item.kind);
  }
});

test("내가 고른 답은 자랑할 점 아래에 질문과 함께 들어간다", () => {
  const short = { ...spec, title: "협회장", say: "하나가 좀 길었다." };
  const layout = assertCard({ ...short, answer }, "답 있음");
  assert.ok(read(layout).endsWith(`${BRAG_HEADING} ${spec.brag} [점선] ${answer.question} ${answer.choice}`), read(layout));
  // 빈 답은 없는 것과 같다.
  assert.equal(read(layoutCard({ ...short, answer: { question: "질문", choice: "" } }, measure)), read(layoutCard(short, measure)));
});

test("줄이는 순서: 질문을 빼고, 답을 둔 채 0.9배, 답을 빼고 1배, 0.9배, 0.8배", () => {
  // 질문이 두 줄이라 빼면 자리가 난다.
  const asked = { ...answer, question: `${answer.question}. 이불은 이미 덮었고 불도 껐다` };
  /** 남은 답과 글자 배율. 한 줄의 크기(42)로 배율을 읽는다. */
  const stateOf = (layout: SheetLayout) => {
    const text = read(layout);
    const kept = text.includes("[점선] 자기 전에") ? "질문과 답" : text.includes(ANSWER_HEADING) ? "답" : "없음";
    const say = layout.ops.find((op): op is TextOp => op.kind === "text" && op.text.startsWith("가나"));
    return `${kept} ${Math.round((say!.size / 42) * 10) / 10}`;
  };
  // 한 줄을 조금씩 늘리며 바뀌는 차례를 모은다.
  const seen: string[] = [];
  for (let words = 1; words <= 60; words++) {
    const layout = layoutCard({ ...spec, charge: "너 혹시 봤지?", title: "협회장", say: "가나 ".repeat(words).trim(), answer: asked }, measure);
    const state = stateOf(layout);
    if (seen.at(-1) !== state) seen.push(state);
    if (state !== "없음 0.8") assert.ok(nameSize(layout) >= NAME.min, `${state}: ${nameSize(layout)}`);
  }
  assert.deepEqual(seen, ["질문과 답 1", "답 1", "답 0.9", "없음 1", "없음 0.9", "없음 0.8"]);
});

test("길이 규칙을 꽉 채운 글도 겹치지 않고, 스토리 버튼이 덮지 않는 자리에 든다", () => {
  const word = (length: number) => "가나다 ".repeat(20).slice(0, length - 1) + "끝";
  const full = { ...spec, eyebrow: word(16), charge: word(32), label: "15문항 중 14개 맞힘", title: word(12), say: word(45), brag: word(45) };
  const stage = { label: "5단계 중 4단계", stage: { at: 4, of: 5 }, stamp: true };
  for (const [name, card] of Object.entries({ "답 없음": full, "답 있음": { ...full, answer: { question: word(60), choice: word(30) } }, "단계와 도장": { ...full, ...stage } })) {
    const layout = assertCard(card, name);
    assert.ok(nameSize(layout) >= 90, `${name}: 이름 ${nameSize(layout)}`);
  }
});

/** 실제 글꼴에 가까운 너비. 자간을 모르는 브라우저에서 그린 Pretendard보다 조금 넓다. */
const realMeasure: Measure = (text, size) => [...text].reduce((sum, char) => sum + (char === " " ? 0.25 : /[ㄱ-힣]/.test(char) ? 0.9 : 0.66), 0) * size;

test("모든 콘텐츠의 모든 결과가, 가장 긴 답을 골랐어도 판정서 안에 들고 이름이 작아지지 않는다", async () => {
  const longest = (texts: readonly string[]) => texts.reduce((a, b) => ([...b].length > [...a].length ? b : a), "");
  let checked = 0;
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
        for (const by of [measure, realMeasure]) {
          const name = `${item.slug}/${result.key} ${who}`;
          const layout = assertCard(each, name, by);
          assert.ok(nameSize(layout) >= (by === measure ? 100 : NAME.min), `${name}: 이름 ${nameSize(layout)}`);
          // 자랑할 점은 어떤 경우에도 빠지지 않는다.
          assert.ok(read(layout).includes(`${BRAG_HEADING} ${result.brag}`), name);
          checked++;
        }
      }
    }
  }
  assert.ok(checked > 400, `${checked}`);
});

test("단계는 한 줄 아래에 칸과 함께, 전체가 몇 개인지까지 적는다. 모의고사는 등수를 적지 않는다", () => {
  const [level, exam, type] = [levelItem(), examItem(), typeItem()];
  assert.deepEqual([0, 3].map((i) => stageLabel(level, level.results[i])), ["5단계 중 1단계", "5단계 중 4단계"]);
  assert.equal(stageLabel(exam, exam.results[4]), undefined);
  assert.equal(stageLabel(type, type.results[0]), undefined);

  const layout = layoutCard(cardSpec(level, level.results[3]), measure);
  assert.equal(read(layout), `견본 테스트 ${level.charge} 판정 결과 3 [도장] 3번이 나왔다 5단계 중 4단계 ${BRAG_HEADING} 3번이라 좋다`);
  // 칸 다섯 가운데 넷째까지 칠한다.
  const cells = boxesOf(layout).filter(({ height }) => height < 40 && height > 10);
  assert.deepEqual(cells.map(({ color }) => color === BASE.ink), [true, true, true, true, false]);
  assert.ok(!read(layoutCard(cardSpec(exam, exam.results[4]), measure)).includes("등급"));
});

const spicy = {
  lines: ["속으로 보낸 답장 올해 1,204통. 전송은 3통.", "대화창 맨 아래는 3주째 친구의 물음표다.", "“그때 말했잖아” 했는데, 속으로 한 말이었다."],
  defense: "그 1,204통에 화난 말은 한 통도 없었다.",
} as const;

test("매운맛을 고르면 자랑할 점 자리에 추가 증거 셋과 변호가 들어가고 내 답은 빠진다", () => {
  const card = { ...spec, spicy: { lines: [...spicy.lines] as [string, string, string], defense: spicy.defense } };
  const layout = assertCard({ ...card, answer }, "매운맛");
  const text = read(layout);
  const [one, two, three] = spicy.lines;
  assert.ok(text.endsWith(`${spec.say} ${SPICY_HEADING} 1 ${one} 2 ${two} 3 ${three} ${DEFENSE_HEADING} ${spicy.defense}`), text);
  assert.ok(!text.includes(BRAG_HEADING) && !text.includes(answer.choice) && !text.includes(SPICY_LEAD), text);
  // 매운맛이 없으면 순한맛 그대로다.
  assert.equal(read(layoutCard({ ...spec, answer }, measure)), read(layoutCard({ ...card, spicy: undefined, answer }, measure)));
});

/** 추가 증거와 변호의 줄 수 */
function evidenceLines({ ops }: SheetLayout): number[] {
  const texts = ops.filter((op): op is TextOp => op.kind === "text");
  const marks = ["1", "2", "3", DEFENSE_HEADING].map((mark) => texts.findLastIndex((op) => op.text === mark));
  return marks.map((at, i) => (marks[i + 1] ?? texts.length) - at - 1);
}

test("매운맛 검사 상한(줄 32자, 변호 40자)을 꽉 채워도 증거마다 두 줄, 변호도 두 줄 안이고 겹치지 않는다", () => {
  const fill = (length: number, word = "가나") => (word + " ").repeat(length).slice(0, length - 1) + "끝";
  const card: CardSpec = {
    ...spec,
    eyebrow: fill(16),
    charge: fill(32),
    title: fill(12),
    say: fill(45),
    label: "5단계 중 5단계",
    stage: { at: 5, of: 5 },
    stamp: true,
    spicy: { lines: [fill(SPICY_LIMIT.line), fill(SPICY_LIMIT.line, "가나다라마"), fill(SPICY_LIMIT.line, "가")], defense: fill(SPICY_LIMIT.defense) },
  };
  const layout = assertCard(card, "모두 꽉 채움", realMeasure);
  for (const count of evidenceLines(layout)) assert.ok(count >= 1 && count <= 2, `${evidenceLines(layout)}`);
  // 모든 칸이 한꺼번에 상한까지 찬 결과는 없다. 그래도 이름은 읽히는 크기로 남는다.
  assert.ok(nameSize(layout) >= 72, `이름 ${nameSize(layout)}`);
});

test("매운맛이 있는 모든 콘텐츠의 모든 결과가 매운맛 카드로도 판정서 안에 든다", async () => {
  let checked = 0;
  for (const item of await Promise.all(itemFiles().map(readItem))) {
    for (const result of item.results) {
      if (!result.spicy) continue;
      for (const by of [measure, realMeasure]) {
        const name = `${item.slug}/${result.key} 매운맛`;
        const layout = assertCard({ ...cardSpec(item, result), spicy: result.spicy }, name, by);
        // 넓게 잰 글은 넘치지 않는지만 본다. 이름의 크기는 실제에 가까운 너비로 본다.
        if (by === realMeasure) assert.ok(nameSize(layout) >= 92, `${name}: 이름 ${nameSize(layout)}`);
        for (const count of evidenceLines(layout)) assert.ok(count >= 1 && count <= 2, `${name}: ${evidenceLines(layout)}`);
        checked++;
      }
    }
  }
  assert.ok(checked > 0, "매운맛이 있는 결과가 하나도 없다");
});
