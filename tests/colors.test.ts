import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { COLORS } from "../lib/content/types.ts";
import { TOPICS } from "../lib/content/topics.ts";
import { BASE, cssVariables } from "../lib/design/colors.ts";
import { contrastRatio } from "../lib/design/contrast.ts";

const css = readFileSync("app/globals.css", "utf8");

test("대비 계산은 WCAG 값과 맞는다", () => {
  assert.equal(contrastRatio("#000000", "#FFFFFF"), 21);
  assert.equal(contrastRatio("#777777", "#FFFFFF").toFixed(2), "4.48");
});

test("ink 글자는 모든 콘텐츠 색에서 4.5:1 이상", () => {
  for (const [name, color] of Object.entries(COLORS)) {
    assert.ok(contrastRatio(BASE.ink, color) >= 4.5, name);
  }
});

test("흰 종이와 버튼의 글자도 4.5:1 이상", () => {
  const pairs = [
    [BASE.ink, BASE.soft],
    [BASE.ink, BASE.line],
    [BASE.muted, BASE.paper],
    [BASE.muted, BASE.soft],
    [BASE.paper, BASE.ink],
    [BASE.paper, BASE["ink-hover"]],
    [BASE["kakao-ink"], BASE.kakao],
    [BASE.ink, BASE.desk],
    [BASE.muted, BASE.desk],
    [BASE.ink, BASE.hi],
    [BASE.ink, BASE["hi-soft"]],
    [BASE.paper, BASE.spicy],
    [BASE["spicy-ink"], BASE["spicy-soft"]],
    [BASE["spicy-ink"], BASE.paper],
  ];
  for (const [text, background] of pairs) assert.ok(contrastRatio(text, background) >= 4.5, `${text} on ${background}`);
});

test("주제 글자는 흰 종이와 자기 옅은 바탕에서 4.5:1 이상", () => {
  for (const [key, { ink, tint, fill }] of Object.entries(TOPICS)) {
    assert.ok(contrastRatio(BASE.ink, fill) >= 4.5, `ink on ${key}`);
    assert.ok(contrastRatio(ink, BASE.paper) >= 4.5, `${key} on paper`);
    assert.ok(contrastRatio(ink, tint) >= 4.5, `${key} on tint`);
  }
});

test("색 값은 한곳에만 있고 CSS는 모든 색을 이름으로 잇는다", () => {
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b/i);
  for (const name of Object.keys(cssVariables())) assert.ok(css.includes(`--color-${name.slice(2)}: var(${name});`), name);
});
