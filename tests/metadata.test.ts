import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { itemImage, pageMetadata, resultImage } from "../lib/share/metadata.ts";

test("image를 준 때만 openGraph.images를 넣는다", () => {
  const images = (image?: string) => pageMetadata({ description: "설명", image }).openGraph?.images;
  assert.equal(images(), undefined);
  assert.deepEqual(images("/opengraph-image"), [{ url: "/opengraph-image", width: 1200, height: 630 }]);
});

test("콘텐츠와 결과의 미리보기 이미지는 이름을 alt에 적고, 그 주소에 그림 파일이 있다", () => {
  const [item, result] = [{ slug: "a", title: "도파민력 테스트" }, { key: "r1", title: "딱 하나만 협회장" }];
  assert.match(itemImage(item).alt, /도파민력 테스트$/);
  assert.match(resultImage(item, result).alt, /도파민력 테스트 결과: 딱 하나만 협회장$/);
  for (const [{ url }, params] of [[itemImage(item), { a: "[slug]" }], [resultImage(item, result), { a: "[slug]", r1: "[key]" }]] as const) {
    const file = url.split("/").map((part) => (params as Record<string, string>)[part] ?? part).join("/");
    assert.ok(existsSync(path.join("app", `${file}.tsx`)), file);
  }
});

test("페이지마다 미리보기 이미지가 opengraph-image 파일이나 image로 정해져 있다", () => {
  const pages = readdirSync("app", { recursive: true, encoding: "utf8" }).filter((file) => file.endsWith("page.tsx"));
  let checked = 0;
  for (const page of pages) {
    const source = readFileSync(path.join("app", page), "utf8");
    if (!source.includes("pageMetadata(")) continue;
    const hasFile = existsSync(path.join("app", path.dirname(page), "opengraph-image.tsx"));
    assert.ok(hasFile || /\bimage: /.test(source), page);
    checked++;
  }
  assert.ok(checked >= 7, String(checked));
});

test("path가 없으면 canonical과 og:url을 넣지 않는다", () => {
  const meta = pageMetadata({ title: "결과", description: "설명" });
  assert.equal(meta.alternates, undefined);
  assert.equal((meta.openGraph as { url?: string }).url, undefined);
});
