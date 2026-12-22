import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { isInApp, saveWay } from "../lib/share/save.ts";
import { sendLink } from "../lib/share/send.ts";

const IOS = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)";
const SAFARI = `${IOS} Version/18.5 Mobile/15E148 Safari/604.1`;
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15";
const ANDROID = "Mozilla/5.0 (Linux; Android 15; SM-S931N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36";
const APPS = [
  `${IOS} Mobile/15E148 Instagram 390.0.0.28.85 (iPhone16,1; iOS 18_5; ko_KR)`,
  `${IOS} Mobile/15E148 KAKAOTALK 25.8.0`,
  `${IOS} Mobile/15E148`,
  "Mozilla/5.0 (Linux; Android 15; SM-S931N; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0.0.0 Mobile Safari/537.36 Instagram 390.0.0.43.81 Android",
  "Mozilla/5.0 (Linux; Android 15; SM-S931N; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0.0.0 Mobile Safari/537.36;KAKAOTALK 2510800",
];
const way = (userAgent: string, sharesFiles: boolean, touchPoints = 5) => saveWay({ userAgent, sharesFiles, touchPoints });

test("앱 안에서는 내려받지 않는다. 파일을 공유할 수 있으면 공유 창, 아니면 이미지를 띄운다", () => {
  for (const app of APPS) {
    assert.ok(isInApp({ userAgent: app, sharesFiles: false, touchPoints: 5 }), app);
    assert.equal(way(app, true), "share", app);
    assert.equal(way(app, false), "show", app);
  }
});

test("아이폰과 아이패드는 공유 창으로 사진 앱에, 안드로이드와 PC는 파일로 저장한다", () => {
  assert.equal(way(SAFARI, true), "share");
  assert.equal(way(SAFARI, false), "show", "오래된 iOS");
  assert.equal(way(MAC, true, 5), "share", "아이패드");
  assert.equal(way(MAC, true, 0), "download");
  assert.equal(way(ANDROID, true), "download");
});

let copied: string[] = [];
function browser({ share, clipboard = true, command = true }: { share?: () => Promise<void>; clipboard?: boolean; command?: boolean }) {
  const writeText = async (text: string) => {
    if (!clipboard) throw new DOMException("막힘", "NotAllowedError");
    copied.push(text);
  };
  Object.defineProperty(globalThis, "navigator", { value: { ...(share && { share }), clipboard: { writeText } }, configurable: true });
  const area = { style: {}, select() {}, setSelectionRange() {}, remove() {}, value: "" };
  const document = { createElement: () => area, body: { appendChild() {} }, execCommand: () => (command && copied.push(area.value), command) };
  Object.defineProperty(globalThis, "document", { value: document, configurable: true });
}
const fail = (name: string) => async () => {
  throw new DOMException("", name);
};
const send = () => sendLink({ url: "https://example.com/t/a", text: "해 봐" });

beforeEach(() => {
  copied = [];
});

test("공유 창이 되면 보내고, 닫거나 이미 떠 있으면 아무 일도 하지 않는다", async () => {
  browser({ share: async () => {} });
  assert.equal(await send(), "sent");
  for (const name of ["AbortError", "InvalidStateError"]) {
    browser({ share: fail(name) });
    assert.equal(await send(), "closed");
  }
  assert.deepEqual(copied, []);
});

test("공유 창이 없거나 실패하면 복사하고, 복사도 막히면 직접 고르게 한다", async () => {
  for (const share of [undefined, fail("NotAllowedError")]) {
    copied = [];
    browser({ share });
    assert.equal(await send(), "copied");
    browser({ share, clipboard: false });
    assert.equal(await send(), "copied", "옛 방식");
    assert.deepEqual(copied, ["https://example.com/t/a", "https://example.com/t/a"]);
    browser({ share, clipboard: false, command: false });
    assert.equal(await send(), "manual");
  }
});
