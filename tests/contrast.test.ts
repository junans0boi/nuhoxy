import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { OVERALL } from "../content/fortune.ts";
import { LOCAL_TESTS } from "../content/tests/index.ts";
import { CARD_COLORS, cardBackground } from "../lib/card/layout.ts";
import { contrastRatio, EMOJI_TILE_MIX, mixWithWhite, RESULT_CARD_MIX } from "../lib/color.ts";
import { FORTUNE_CARD, MINORITY_CARD, OG_COLORS, TREE_CARD } from "../lib/og/cards.ts";
import { EXTRA_ITEMS } from "../lib/tests/hub.ts";

const css = readFileSync("app/globals.css", "utf8");
const token = (name: string) => {
  const match = new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{6})`).exec(css);
  assert.ok(match, `--${name} 토큰이 없다`);
  return match[1];
};

/** 콘텐츠·결과 색. 이제 글자색이 아니라 이모지 칸·결과 카드 바탕에 옅게 섞어 쓴다. */
const CONTENT_COLORS = [
  ...LOCAL_TESTS.flatMap((item) => [item.color, ...item.results.map((result) => result.color)]),
  ...EXTRA_ITEMS.map((item) => item.color),
  ...OVERALL.map((item) => item.color),
];

const assertAtLeast = (foreground: string, background: string, min: number) => {
  const value = contrastRatio(foreground, background);
  assert.ok(value >= min, `${foreground} on ${background}: ${value.toFixed(2)} < ${min}`);
};

test("글자·보조 글자·위험 글자는 바탕과 보조 면에서 4.5:1 이상", () => {
  for (const color of ["text-primary", "text-muted", "danger"].map(token)) {
    for (const background of [token("bg"), token("surface")]) assertAtLeast(color, background, 4.5);
  }
});

test("버튼 글자는 버튼 바탕에서 4.5:1 이상(마우스 올림 포함)", () => {
  for (const background of [token("text-primary"), token("primary-hover")]) assertAtLeast(token("bg"), background, 4.5);
  for (const background of [token("kakao"), token("kakao-hover")]) assertAtLeast(token("kakao-text"), background, 4.5);
});

test("검은 글자와 보조 글자는 모든 결과 색 22% 바탕에서 4.5:1 이상", () => {
  for (const color of CONTENT_COLORS) {
    const background = mixWithWhite(color, RESULT_CARD_MIX);
    for (const text of [token("text-primary"), token("text-muted")]) assertAtLeast(text, background, 4.5);
  }
});

// 글자 대비 기준은 아니다. 노랑·하늘·연두처럼 밝은 색은 16%로 섞으면 흰 바탕과 거의 같아져서 칸이 안 보인다.
test("콘텐츠 색은 16%로 섞어도 흰 바탕과 구분된다", () => {
  for (const color of CONTENT_COLORS) {
    const tile = mixWithWhite(color, EMOJI_TILE_MIX);
    const value = contrastRatio(tile, "#FFFFFF");
    assert.ok(value >= 1.09, `${color} → ${tile}: ${value.toFixed(3)} (더 진한 색으로)`);
  }
});

test("입력 칸 테두리는 바탕과 보조 면에서 3:1 이상", () => {
  for (const background of [token("bg"), token("surface")]) assertAtLeast(token("field-border"), background, 3);
});

test("강조색 토큰은 없다", () => {
  assert.doesNotMatch(css, /--accent\b|--color-accent\b/);
});

test("저장 카드 글자색은 화면 토큰과 같다", () => {
  assert.equal(CARD_COLORS.text, token("text-primary"));
  assert.equal(CARD_COLORS.muted, token("text-muted"));
  assert.equal(CARD_COLORS.fallback, token("surface"));
});

test("저장 카드·OG 글자는 모든 결과 색 22% 바탕과 색 없는 바탕에서 4.5:1 이상", () => {
  const ogColors = [TREE_CARD, FORTUNE_CARD, MINORITY_CARD].map((card) => card.color);
  const backgrounds = [...CONTENT_COLORS, ...ogColors].map(cardBackground).concat(OG_COLORS.fallback);
  for (const background of backgrounds) {
    for (const text of [CARD_COLORS.text, CARD_COLORS.muted, OG_COLORS.text, OG_COLORS.muted]) assertAtLeast(text, background, 4.5);
  }
});
