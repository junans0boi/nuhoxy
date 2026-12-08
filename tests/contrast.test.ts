import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { OVERALL } from "../content/fortune.ts";
import { LOCAL_TESTS } from "../content/tests/index.ts";
import { EXTRA_ITEMS } from "../lib/tests/hub.ts";

const css = readFileSync("app/globals.css", "utf8");
const token = (name: string) => new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{6})`).exec(css)![1];

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const v = parseInt(hex.slice(at, at + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const ratio = (a: string, b: string) => {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
};

test("글자색은 배경과 카드 면에서 4.5:1 이상", () => {
  const colors = [
    ...["text-primary", "text-muted", "accent", "danger"].map(token),
    ...LOCAL_TESTS.flatMap((item) => [item.color, ...item.results.map((result) => result.color)]),
    ...EXTRA_ITEMS.map((item) => item.color),
    ...OVERALL.map((item) => item.color),
  ];
  for (const color of colors) {
    for (const background of [token("bg"), token("surface")]) {
      assert.ok(ratio(color, background) >= 4.5, `${color} on ${background}: ${ratio(color, background).toFixed(2)}`);
    }
  }
});

test("입력 칸 테두리는 3:1 이상으로 보인다", () => {
  for (const background of [token("bg"), token("surface")]) {
    assert.ok(ratio(token("field-border"), background) >= 3, background);
  }
});
