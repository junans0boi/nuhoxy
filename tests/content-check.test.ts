import assert from "node:assert/strict";
import { test } from "node:test";
import { checkItem, levelShares, textLength, typeShares } from "../lib/content/check.ts";
import { collectItems } from "../lib/content/collect.ts";
import type { Item } from "../lib/content/types.ts";
import { examItem, fortuneItem, levelItem, pickItem, typeItem } from "./fixtures.ts";

/** 견본을 한 군데 고친 뒤 나온 오류 */
function errorsAfter<T extends Item>(item: T, change: (item: T) => void): string[] {
  change(item);
  return checkItem(item).errors;
}
const assertOnly = (errors: string[], pattern: RegExp) => {
  assert.equal(errors.length, 1, errors.join("\n") || "오류가 없다");
  assert.match(errors[0], pattern);
};

test("규칙을 지킨 콘텐츠는 형식마다 통과한다", () => {
  for (const item of [levelItem(), typeItem(), examItem(), pickItem(), fortuneItem()]) {
    assert.deepEqual(checkItem(item).errors, [], item.kind);
    assert.deepEqual(checkItem(item).warnings, [], item.kind);
  }
});

test("글자 수는 눈에 보이는 글자로 센다", () => {
  assert.equal(textLength("가 나"), 3);
  assert.equal(textLength("가".normalize("NFD")), 1);
});

test("길이 규칙: 딱 맞으면 통과, 한 글자 넘으면 이름과 함께 오류", () => {
  const long = (length: number) => "가".repeat(length);
  assert.deepEqual(errorsAfter(levelItem(), (item) => (item.title = long(16))), []);
  assertOnly(errorsAfter(levelItem(), (item) => (item.title = long(17))), /title.*17자.*16자 안쪽/);
  assertOnly(errorsAfter(levelItem(), (item) => (item.tagline = long(41))), /tagline.*41자/);
  assertOnly(errorsAfter(levelItem(), (item) => (item.results[1].title = long(13))), /결과 r1의 title.*13자/);
  assertOnly(errorsAfter(levelItem(), (item) => (item.results[1].say = long(46))), /결과 r1의 say.*46자/);
  assertOnly(errorsAfter(levelItem(), (item) => (item.results[1].brag = long(46))), /결과 r1의 brag.*46자/);
  assertOnly(errorsAfter(levelItem(), (item) => (item.about = [long(100), long(99)])), /about.*199자/);
  assertOnly(errorsAfter(levelItem(), (item) => (item.results[2].body = [long(199)])), /결과 r2의 body.*199자/);
});

test("얼굴: 바탕과 같은 몸 색, 소품 3개, 결과끼리 같은 얼굴", () => {
  assertOnly(errorsAfter(levelItem(), (item) => (item.face.color = "red")), /대표 얼굴.*같습니다\(red\)/);
  assertOnly(errorsAfter(levelItem(), (item) => (item.results[0].face.color = "red")), /결과 r0.*같습니다/);
  assertOnly(errorsAfter(levelItem(), (item) => (item.face.extras = ["blush", "sweat", "crown"])), /소품이 3개/);
  assertOnly(errorsAfter(levelItem(), (item) => (item.results[1].face = item.results[0].face)), /r0와 r1의 얼굴/);
});

test("같은 key, 읽을거리 돌려쓰기", () => {
  assertOnly(errorsAfter(pickItem(), (item) => (item.results[1].key = "r0")), /r0와 r0의 key/);
  assertOnly(errorsAfter(levelItem(), (item) => (item.results[0].body = item.about)), /같은 문단이 두 번/);
});

test("쓰지 않는 말은 오류, 문맥을 봐야 하는 말은 경고", () => {
  assertOnly(errorsAfter(levelItem(), (item) => (item.questions[0].text = "내 mbti는")), /MBTI/);
  assertOnly(errorsAfter(levelItem(), (item) => (item.shareText = "해 봐 🔥")), /이모지/);
  const item = levelItem();
  item.tagline = "영상 중독 진단";
  const { errors, warnings } = checkItem(item);
  assert.deepEqual(errors, []);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /영상 중독 진단/);
});

test("공개 시각과 승인 날짜", () => {
  assertOnly(errorsAfter(levelItem(), (item) => (item.publishAt = "2027-01-09T00:00:00")), /시간대/);
  assertOnly(errorsAfter(levelItem(), (item) => (item.review = "2027-02-30")), /review/);
  const draft = levelItem();
  delete draft.review;
  assert.deepEqual(checkItem(draft).errors, []);
  assert.match(checkItem(draft).warnings[0], /review가 없어/);
});

test("level: 단계 확률은 정확히 계산되고, 5~45%를 벗어나면 오류", () => {
  const shares = levelShares(levelItem());
  assert.ok(Math.abs(Object.values(shares).reduce((a, b) => a + b) - 1) < 1e-9);
  // 10문항에서 전부 0점일 때만 나오는 단계
  const item = levelItem();
  item.results[1].min = 1;
  assert.ok(Math.abs(levelShares(item).r0 - 0.25 ** 10) < 1e-12);
  const errors = checkItem(item).errors;
  assert.match(errors[0], /r0.*0\.0%.*5~45%/);
});

test("level: 문항 수, 단계 수, min 순서, 점수가 안 갈리는 문항", () => {
  assertOnly(errorsAfter(levelItem(), (item) => item.questions.pop()), /문항이\(가\) 9개/);
  assertOnly(errorsAfter(levelItem(), (item) => item.results.pop()), /결과이\(가\) 4개/);
  assertOnly(errorsAfter(levelItem(), (item) => (item.results[0].min = 1)), /첫 단계/);
  assertOnly(errorsAfter(levelItem(), (item) => (item.results[2].min = 10)), /min은 뒤로/);
  assertOnly(errorsAfter(levelItem(), (item) => item.questions[3].choices.forEach((choice) => (choice.points = 1))), /4번 문항은 어떤 보기/);
});

test("type: 안 나오는 결과와 쏠린 결과, 없는 key", () => {
  const item = typeItem();
  const shares = typeShares(item);
  assert.deepEqual(shares, typeShares(typeItem()), "같은 콘텐츠면 늘 같은 값");
  assert.ok(Math.abs(Object.values(shares).reduce((a, b) => a + b) - 1) < 1e-6);

  const skewed = errorsAfter(typeItem(), (it) =>
    it.questions.forEach((question) => question.choices.forEach((choice) => (choice.weights = { r0: 3 }))),
  );
  assert.ok(skewed.some((error) => /r0.*100\.0%.*3~25%/.test(error)));
  assert.ok(skewed.some((error) => /r1.*0\.0%/.test(error)));
  assertOnly(errorsAfter(typeItem(), (it) => (it.questions[0].choices[0].weights.nope = 1)), /없는 결과 key.*nope/);
});

test("exam: 정답 위치 쏠림, 범위 밖 정답, 출처", () => {
  const skewed = errorsAfter(examItem(), (item) => item.questions.forEach((question, i) => (question.answer = i % 2)));
  assert.ok(skewed.some((error) => /정답이 1번에 몰렸습니다\(12문항 중 6개\)/.test(error)));
  assert.ok(skewed.some((error) => /정답이 3번인 문항이 없습니다/.test(error)));
  const run = errorsAfter(examItem(), (item) => [0, 0, 0, 0, 1, 2, 3, 1, 2, 3, 1, 2].forEach((answer, i) => (item.questions[i].answer = answer)));
  assertOnly(run, /1~4번 문항의 정답이 모두 1번/);
  assert.ok(errorsAfter(examItem(), (item) => (item.questions[0].answer = 4)).some((error) => /정답 번호가 보기에 없습니다/.test(error)));
  assertOnly(errorsAfter(examItem(), (item) => (item.questions[0].source = "")), /1번 문항의 출처/);
});

test("pick과 fortune의 개수", () => {
  assert.ok(errorsAfter(pickItem(), (item) => item.results.pop()).some((error) => /0~5에 하나씩/.test(error)));
  assertOnly(errorsAfter(fortuneItem(), (item) => item.results.pop()), /총운이\(가\) 11개/);
  assertOnly(errorsAfter(fortuneItem(), (item) => (item.love = [])), /love 문장이 없습니다/);
});

test("파일 이름과 slug가 다르거나 default가 없으면 이름을 알려 준다", () => {
  assert.deepEqual(collectItems({ "./items/sample.ts": levelItem() }).map((item) => item.slug), ["sample"]);
  assert.throws(() => collectItems({ "./items/other.ts": levelItem() }), /other\.ts.*sample/);
  assert.throws(() => collectItems({ "./items/empty.ts": undefined }), /empty\.ts.*export default/);
  assert.throws(() => collectItems({}), /하나도 찾지 못했습니다/);
});
