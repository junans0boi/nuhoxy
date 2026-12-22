import assert from "node:assert/strict";
import { test } from "node:test";
import { contrastRatio, isHexColor, luminance, mixWithWhite } from "../lib/color.ts";

test("mixWithWhite는 CSS color-mix(in srgb)와 같은 #RRGGBB를 돌려준다", () => {
  assert.equal(mixWithWhite("#000000", 0), "#FFFFFF");
  assert.equal(mixWithWhite("#000000", 1), "#000000");
  assert.equal(mixWithWhite("#000000", 0.5), "#808080");
  // 255 - (255 - 0x6B) * 0.16 = 231.32 → E7, 255 - (255 - 0xCB) * 0.16 = 246.68 → F7
  assert.equal(mixWithWhite("#6BCBFF", 0.16), "#E7F7FF");
  assert.equal(mixWithWhite("#ff6b6b", 0.22), "#FFDEDE");
});

test("mixWithWhite는 비율을 0~1로 자르고 형식이 틀린 색을 거절한다", () => {
  assert.equal(mixWithWhite("#18181B", -1), "#FFFFFF");
  assert.equal(mixWithWhite("#18181B", 2), "#18181B");
  assert.throws(() => mixWithWhite("red", 0.2), TypeError);
  assert.throws(() => mixWithWhite("#FFF", 0.2), TypeError);
});

test("isHexColor", () => {
  assert.ok(isHexColor("#A78BFA"));
  assert.ok(!isHexColor("#A78BF"));
  assert.ok(!isHexColor(undefined));
});

test("대비 계산은 WCAG 값과 맞는다", () => {
  assert.equal(luminance("#FFFFFF"), 1);
  assert.equal(luminance("#000000"), 0);
  assert.equal(contrastRatio("#000000", "#FFFFFF"), 21);
  assert.equal(contrastRatio("#FFFFFF", "#000000"), 21);
  assert.equal(contrastRatio("#777777", "#FFFFFF").toFixed(2), "4.48");
});
