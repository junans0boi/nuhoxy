import assert from "node:assert/strict";
import { test } from "node:test";
import { isOwn, parseSharedLink } from "../lib/analytics/visit.ts";
import { CARD_HEIGHT, CARD_WIDTH, type Measure, SAFE_BOTTOM, SAFE_TOP } from "../lib/card/layout.ts";
import { COLUMN_WIDTH, isVersusSpec, layoutVersus, MIN_VERSUS_FACE, type VersusLayout, versusSpec } from "../lib/card/versus.ts";
import { itemFiles, readItem } from "../lib/content/files.ts";
import { COLORS } from "../lib/content/types.ts";
import { clearAnswers, clearOutcome, saveAnswers, saveOutcome } from "../lib/play/store.ts";
import { compareResults, keepVersus, parseVersus, readVersus, resultLink, versusResults } from "../lib/play/versus.ts";
import { SITE_HOST } from "../lib/site.ts";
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

/** 모든 글자의 너비를 글자 크기와 같게 보는 가짜 측정. 실제보다 넓다. */
const measure: Measure = (text, size) => [...text].length * size;
const read = ({ ops }: VersusLayout) => ops.flatMap((op) => (op.kind === "text" ? [op.text] : op.kind === "face" ? ["[얼굴]"] : op.kind === "badge" ? [`[${op.text}]`] : [])).join(" ");

/** 반쪽 바탕은 꽉 차고, 나머지는 스토리 버튼이 덮지 않는 자리에 들며, 양쪽 글은 제 반을 넘지 않고, 얼굴은 가운데 동그라미와 겹치지 않는다. */
function assertSafe(layout: VersusLayout, name: string) {
  const fills = layout.ops.filter((op) => op.kind === "fill");
  assert.deepEqual(fills.map(({ x, y, width, height }) => [x, y, width, height]), [[0, 0, CARD_WIDTH / 2, CARD_HEIGHT], [CARD_WIDTH / 2, 0, CARD_WIDTH / 2, CARD_HEIGHT]], name);
  const badge = layout.ops.find((op) => op.kind === "badge");
  assert.ok(badge, name);
  for (const op of layout.ops) {
    if (op.kind === "fill") continue;
    const [top, bottom] = op.kind === "face" ? [op.y, op.y + op.size] : op.kind === "badge" ? [op.y - op.radius, op.y + op.radius] : [op.y - op.size / 2, op.y + op.size / 2];
    assert.ok(top >= SAFE_TOP && bottom <= SAFE_BOTTOM, `${name}: ${JSON.stringify(op)}`);
    if (op.kind === "face") {
      assert.ok(op.x + op.size < badge.x - badge.radius - 8 || op.x > badge.x + badge.radius + 8, `${name}: 얼굴과 VS`);
    } else if (op.kind === "text") {
      const width = measure(op.text, op.size, op.font);
      const half = op.x === CARD_WIDTH / 2 ? null : op.x < CARD_WIDTH / 2 ? [0, CARD_WIDTH / 2] : [CARD_WIDTH / 2, CARD_WIDTH];
      if (half) {
        assert.ok(width <= COLUMN_WIDTH && op.x - width / 2 >= half[0] && op.x + width / 2 <= half[1], `${name}: ${op.text}`);
      } else {
        assert.ok(width <= 920, `${name}: ${op.text}`);
      }
    }
  }
}

test("대결 한 장: 제목, 한 줄, 두 얼굴과 VS, 나와 친구, 두 이름, 작은 한 줄, 주소 순서이고 반씩 두 결과의 색이다", () => {
  const level = levelItem();
  const versus = compareResults("level", versusResults(level), "r1", "r3");
  assert.ok(versus);
  const spec = versusSpec(level.title, versus);
  assert.ok(isVersusSpec(spec));
  assert.ok(!isVersusSpec({ title: "보통 저장 이미지" }));
  const layout = layoutVersus(spec, measure);
  assert.equal(read(layout), `견본 테스트 2단계 차이 [얼굴] [얼굴] [VS] 나 결과 1 친구 결과 3 ${versus.line} ${SITE_HOST}`);
  const [left, right] = layout.ops.filter((op) => op.kind === "fill");
  assert.deepEqual([left.kind === "fill" && left.color, right.kind === "fill" && right.color], [COLORS[level.results[1].color], COLORS[level.results[3].color]]);
  assertSafe(layout, "단계");
  assert.ok(!read(layout).includes("단계 중"), "단계 숫자는 넣지 않는다");
});

test("모든 유형·단계 편의 가장 긴 두 결과도 대결 한 장에 들고 얼굴이 작아지지 않는다", async () => {
  for (const item of await Promise.all(itemFiles().map(readItem))) {
    if (item.kind !== "type" && item.kind !== "level") continue;
    const results = versusResults(item);
    const longest = [...results].sort((a, b) => [...b.title].length - [...a.title].length);
    for (const [mine, friend] of [[longest[0], longest[1] ?? longest[0]], [longest[0], longest[0]]]) {
      const versus = compareResults(item.kind, results, mine.key, friend.key);
      assert.ok(versus, item.slug);
      const layout = layoutVersus(versusSpec(item.title, versus), measure);
      const name = `${item.slug} ${mine.key} vs ${friend.key}`;
      assertSafe(layout, name);
      const face = layout.ops.find((op) => op.kind === "face");
      assert.ok(face?.kind === "face" && face.size >= MIN_VERSUS_FACE, `${name}: 얼굴 ${face?.kind === "face" && face.size}`);
    }
  }
});
