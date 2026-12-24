import assert from "node:assert/strict";
import { test } from "node:test";
import { isOwn, parseSharedLink } from "../lib/analytics/visit.ts";
import { CARD_WIDTH, type SheetLayout, type TextOp } from "../lib/card/sheet.ts";
import { COLUMN_WIDTH, isVersusSpec, layoutVersus, MIN_VERSUS_NAME, type VersusSpec, versusSpec, versusText } from "../lib/card/versus.ts";
import { itemFiles, readItem } from "../lib/content/files.ts";
import { TOPICS } from "../lib/content/topics.ts";
import { BASE } from "../lib/design/colors.ts";
import { clearAnswers, clearOutcome, saveAnswers, saveOutcome } from "../lib/play/store.ts";
import { compareResults, keepVersus, parseVersus, readVersus, resultLink, versusResults } from "../lib/play/versus.ts";
import { SITE_HOST } from "../lib/site.ts";
import { assertSheet, wideMeasure } from "./card-sheet.ts";
import { examItem, levelItem, typeItem } from "./fixtures.ts";

const keys = typeItem().results.map(({ key }) => key);

test("?vs=는 이 편의 결과 key만 받는다", () => {
  assert.equal(parseVersus("r3", "type", keys), "r3");
  assert.equal(parseVersus("r3", "level", ["r3"]), "r3");
  assert.equal(parseVersus("nope", "type", keys), null, "없는 key");
  assert.equal(parseVersus("monk", "type", keys), null, "다른 편의 key");
  assert.equal(parseVersus("", "type", keys), null, "빈 값");
  assert.equal(parseVersus(null, "type", keys), null);
  assert.equal(parseVersus("r3", "type", ["r2"]), null, "결과 주소에서는 그 주소의 결과만 받는다");
  for (const kind of ["exam", "fortune", "pick"] as const) assert.equal(parseVersus("r3", kind, keys), null, kind);
});

test("유형·단계 편의 보낼 주소에만 내 결과 key가 ?vs=로 붙는다", () => {
  assert.equal(resultLink("readseen", "type", "brain"), "/t/readseen/r/brain?vs=brain");
  assert.equal(resultLink("nunchi", "level", "lv-4"), "/t/nunchi/r/lv-4?vs=lv-4");
  assert.equal(resultLink("exam", "exam", "a"), "/t/exam/r/a");
  assert.equal(resultLink("luck", "fortune", "a"), "/t/luck/r/a");
});

test("친구 결과 key는 시작하고 끝낼 때까지 이 탭에 남는다", () => {
  assert.equal(readVersus("keep"), null);
  assert.ok(keepVersus("keep", "r1"), "처음 두면 센다");
  assert.ok(!keepVersus("keep", "r1"), "다시 그려도 한 번만 센다");
  // 시작할 때 결과를 지우고, 푸는 동안 답을 쓰고, 끝나면 결과를 남긴다.
  clearOutcome("keep");
  saveAnswers("keep", [0, 1]);
  saveOutcome("keep", { key: "r2" });
  clearAnswers("keep");
  assert.equal(readVersus("keep"), "r1");
  assert.equal(readVersus("other"), null, "다른 편과 섞이지 않는다");
  assert.ok(keepVersus("keep", "r5"), "다른 친구의 링크로 오면 바꾼다");
  assert.equal(readVersus("keep"), "r5");
});

test("같은 결과면 '둘 다', 다르면 서로 다르게, 단계 편은 몇 단계 차이만 적는다", () => {
  const type = versusResults(typeItem());
  const same = compareResults("type", type, "r2", "r2");
  assert.deepEqual([same?.same, same?.headline, same?.me.key, same?.friend.key], [true, "둘 다 ‘결과 2’", "r2", "r2"]);
  const other = compareResults("type", type, "r2", "r5");
  assert.deepEqual([other?.same, other?.headline, other?.me.title, other?.friend.title], [false, "서로 다르게 들켰다", "결과 2", "결과 5"]);

  const level = versusResults(levelItem());
  assert.equal(compareResults("level", level, "r0", "r3")?.headline, "3단계 차이");
  assert.equal(compareResults("level", level, "r4", "r3")?.headline, "1단계 차이");
  assert.equal(compareResults("level", level, "r3", "r3")?.headline, "둘 다 ‘결과 3’");
  for (const versus of [compareResults("level", level, "r0", "r4"), other]) {
    assert.ok(!/이김|이겼|졌|높|낮|위|아래/.test(`${versus?.headline} ${versus?.line}`), "누가 이겼는지는 적지 않는다");
  }

  assert.equal(compareResults("type", type, "r2", "monk"), null, "없는 결과");
  assert.equal(compareResults("exam", versusResults(examItem()), "r0", "r1"), null, "모의고사는 붙이지 않는다");
});

test("대결 링크는 내 보관함에 같은 결과가 있어도 친구 링크로 센다", () => {
  const saved = '[{"slug":"readseen","key":"brain","date":"2026-12-22"}]';
  const records = { outcome: '{"key":"brain"}', saved, device: null };
  const versus = parseSharedLink("/t/readseen/r/brain", "?vs=brain");
  assert.deepEqual(versus, { slug: "readseen", mark: "brain", versus: true });
  assert.ok(versus && !isOwn(versus, records));

  const plain = parseSharedLink("/t/readseen/r/brain", "");
  assert.ok(plain && isOwn(plain, records), "?vs=가 없으면 지금처럼 내 결과");
  for (const search of ["?vs=", "?vs=other", "?vs"]) {
    assert.deepEqual(parseSharedLink("/t/readseen/r/brain", search), { slug: "readseen", mark: "brain" }, search);
  }
});

const read = ({ ops }: SheetLayout) => ops.flatMap((op) => (op.kind === "text" ? [op.text] : [])).join(" ");
/** 두 결과 이름의 줄. 형광펜은 두 이름에만 긋는다. */
const names = ({ ops }: SheetLayout) => ops.filter((op): op is TextOp => op.kind === "text" && op.highlight !== undefined);

/** 틀을 벗어나지 않고, 두 이름은 제 칸 안에서 같은 크기이고 낱말이 잘리지 않으며, 그리는 글자의 글꼴을 모두 미리 받는다. */
function assertVersus(spec: VersusSpec, name: string): SheetLayout {
  const layout = layoutVersus(spec, wideMeasure);
  assertSheet(layout, name, wideMeasure);
  const [left, right] = [true, false].map((isLeft) => names(layout).filter(({ x }) => x < CARD_WIDTH / 2 === isLeft));
  assert.deepEqual([left, right].map((lines) => lines.map(({ text }) => text).join(" ")), [spec.me.title, spec.friend.title], name);
  assert.equal(new Set(names(layout).map(({ size }) => size)).size, 1, `${name}: 두 이름의 크기가 다르다`);
  for (const { text, size, role } of names(layout)) assert.ok(wideMeasure(text, size, role) <= COLUMN_WIDTH, `${name}: ${text}`);
  assert.ok(names(layout)[0].size >= MIN_VERSUS_NAME, `${name}: 이름 ${names(layout)[0].size}`);
  const loaded = new Set(versusText(spec));
  for (const op of [...layout.ops, ...layout.desk]) if (op.kind === "text") for (const char of op.text) assert.ok(loaded.has(char), `${name}: 미리 받지 않은 글자 ${char}`);
  return layout;
}

test("대결 한 장: 제목, 큰 한 줄, 나와 친구의 이름, 작은 한 줄 순서이고 단계 숫자와 도장은 없다", () => {
  const level = levelItem();
  const versus = compareResults("level", versusResults(level), "r1", "r3");
  assert.ok(versus);
  const spec = versusSpec(level.title, versus);
  assert.ok(isVersusSpec(spec));
  assert.ok(!isVersusSpec({ title: "보통 저장 이미지" }));
  const layout = assertVersus(spec, "단계");
  assert.equal(read(layout), `견본 테스트 둘이 붙어 본 결과 2단계 차이 나 결과 1 친구 결과 3 ${versus.line}`);
  assert.equal(layout.background, BASE.soft);
  assert.equal(layout.desk.at(-1)?.text, SITE_HOST);
  assert.ok(!read(layout).includes("단계 중"), "단계 숫자는 넣지 않는다");
  assert.ok(!layout.ops.some((op) => op.kind === "stamp"), "누가 걸렸는지 찍지 않는다");
});

test("혐의와 주제, 사건 번호를 넘기면 대결 한 장에도 들어간다", () => {
  const level = levelItem();
  const versus = compareResults("level", versusResults(level), "r1", "r3")!;
  const layout = assertVersus(versusSpec(level.title, versus, { charge: level.charge, topic: level.topic, art: "noonchi", caseNo: "No.006" }), "혐의");
  assert.ok(read(layout).startsWith(`견본 테스트 ${level.charge} `), read(layout));
  assert.equal(layout.background, TOPICS[level.topic].tint);
  assert.ok(layout.desk.some((op) => op.text === "판정서 No.006"));
});

test("모든 유형·단계 편의 어떤 두 결과도 대결 한 장에 들고 이름이 작아지지 않는다", async () => {
  for (const item of await Promise.all(itemFiles().map(readItem))) {
    if (item.kind !== "type" && item.kind !== "level") continue;
    const results = versusResults(item);
    for (const mine of results) {
      for (const friend of results) {
        const versus = compareResults(item.kind, results, mine.key, friend.key);
        assert.ok(versus, item.slug);
        const name = `${item.slug} ${mine.key} vs ${friend.key}`;
        assertVersus(versusSpec(item.title, versus), name);
        assertVersus(versusSpec(item.title, versus, { charge: item.charge, topic: item.topic, art: item.slug, caseNo: "No.006" }), `${name} 혐의`);
      }
    }
  }
});
