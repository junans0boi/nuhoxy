import assert from "node:assert/strict";
import { test } from "node:test";
import { isPreview, isPublished, spicyVisible, visibleItems, visibleSpicy } from "../lib/content/publish.ts";

const at = (value: string) => Date.parse(value);
const JAN_9 = "2027-01-09T00:00:00+09:00";

test("승인됐고 공개 시각이 지나야 열린다", () => {
  const item = { slug: "a", publishAt: JAN_9, review: "2026-12-30" };
  assert.equal(isPublished(item, at("2027-01-08T23:59:59+09:00")), false);
  assert.equal(isPublished(item, at(JAN_9)), true);
  assert.equal(isPublished({ ...item, review: undefined }, at(JAN_9)), false, "승인 전");
  assert.equal(isPublished({ slug: "a", review: "2026-12-30" }, 0), true, "시각이 없으면 바로");
});

test("시간대가 없는 공개 시각은 조용히 넘어가지 않는다", () => {
  assert.throws(() => isPublished({ slug: "a", publishAt: "2027-01-09T00:00:00", review: "2026-12-30" }, 0), /a: publishAt/);
});

test("미리보기는 개발에서 켜지고 운영 빌드에서 꺼진다", () => {
  assert.equal(isPreview({ NODE_ENV: "development" }), true);
  assert.equal(isPreview({ NODE_ENV: "production" }), false);
  assert.equal(isPreview({ NODE_ENV: "production", CONTENT_PREVIEW: "" }), false);
  assert.equal(isPreview({ NODE_ENV: "production", CONTENT_PREVIEW: "1" }), true);
  assert.equal(isPreview({ NODE_ENV: "development", CONTENT_PREVIEW: "0" }), false);
  assert.throws(() => isPreview({ CONTENT_PREVIEW: "yes" }));
});

test("목록은 공개된 것만, 새것부터. 미리보기는 전부", () => {
  const items = [
    { slug: "old", review: "2026-12-30" },
    { slug: "draft" },
    { slug: "later", publishAt: "2027-02-01T00:00:00+09:00", review: "2026-12-30" },
    { slug: "new", publishAt: JAN_9, review: "2026-12-30" },
  ];
  const slugs = (preview: boolean) => visibleItems(items, at("2027-01-10T00:00:00+09:00"), preview).map((item) => item.slug);
  assert.deepEqual(slugs(false), ["new", "old"]);
  assert.deepEqual(slugs(true), ["later", "new", "draft", "old"]);
});

test("매운맛은 spicyReview로만 열린다. 편의 review로는 열리지 않는다", () => {
  const spicy = { lines: ["하나", "둘", "셋"] as [string, string, string], defense: "괜찮다" };
  const approved = { review: "2026-12-23", spicyReview: "2026-12-24" };
  const draft = { review: "2026-12-23", spicyReview: undefined };
  assert.equal(spicyVisible(approved, false), true);
  assert.equal(spicyVisible(draft, false), false, "이미 공개된 편이어도 매운맛 승인 전");
  assert.equal(spicyVisible(draft, true), true, "미리보기");
  assert.equal(spicyVisible(draft, isPreview({ NODE_ENV: "production" })), false, "운영 빌드");
  assert.equal(spicyVisible(draft, isPreview({ NODE_ENV: "production", CONTENT_PREVIEW: "1" })), true, "CONTENT_PREVIEW=1");
  assert.equal(visibleSpicy(approved, { spicy }, false), spicy);
  assert.equal(visibleSpicy(draft, { spicy }, false), undefined);
  assert.equal(visibleSpicy(approved, {}, true), undefined, "매운맛이 없는 결과");
});
