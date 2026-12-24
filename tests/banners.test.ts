import assert from "node:assert/strict";
import { test } from "node:test";
import { BANNERS } from "../content/banners.ts";
import { parseHit } from "../lib/analytics/events.ts";
import { summarizeBanners } from "../lib/analytics/summary.ts";
import { checkBanners } from "../lib/content/check.ts";
import { appRoutes, itemFiles, readItem } from "../lib/content/files.ts";
import { type Banner, type BannerEntry, inWindow, itemSlugOf, NEW_CASE_ID, pickSlides } from "../lib/home/banners.ts";

const at = (value: string) => Date.parse(value);
const NOW = at("2026-12-24T12:00:00+09:00");
const ROUTES = ["/", "/feedback", "/saved"];
const ITEMS = [{ slug: "noonchi", review: "2026-12-23" }, { slug: "draft" }];

const banner = (change: Partial<Banner> = {}): Banner => ({
  id: "test",
  tag: "새로 나옴",
  title: "매운맛\n나왔다",
  sub: "결과에서 한 번 더 눌러 봐",
  mark: "매운맛",
  cta: "테스트 시작",
  topic: "chat",
  href: "/t/noonchi",
  ...change,
});
const errorsOf = (entries: BannerEntry[]) => checkBanners(entries, ITEMS, ROUTES, NOW).errors;
const assertOnly = (errors: string[], pattern: RegExp) => {
  assert.equal(errors.length, 1, errors.join("\n") || "오류가 없다");
  assert.match(errors[0], pattern);
};

test("지금 알림판(content/banners.ts)은 검사를 통과한다", async () => {
  const items = await Promise.all(itemFiles().map(readItem));
  assert.deepEqual(checkBanners(BANNERS, items, appRoutes()).errors, []);
});

test("사이트의 화면 주소", () => {
  const routes = appRoutes();
  for (const path of ["/", "/feedback", "/saved", "/privacy"]) assert.ok(routes.includes(path), path);
  assert.ok(!routes.includes("/t"), "콘텐츠 화면은 /t/<slug>로 따로 본다");
  assert.ok(!routes.includes("/api"));
});

test("규칙을 지킨 포스터는 통과한다", () => {
  assert.deepEqual(errorsOf([banner(), banner({ id: "home", href: "/#upcoming" }), banner({ id: "say", href: "/feedback" })]), []);
});

test("주소: 없는 화면, 없는 편, 승인 전인 편, 바깥 주소", () => {
  assertOnly(errorsOf([banner({ href: "/nope" })]), /없는 화면/);
  assertOnly(errorsOf([banner({ href: "/t/ghost" })]), /없는 콘텐츠/);
  assertOnly(errorsOf([banner({ href: "/t/draft" })]), /승인 전/);
  assertOnly(errorsOf([banner({ href: "https://example.com/" })]), /사이트 안 주소/);
  assertOnly(errorsOf([banner({ href: "//example.com/feedback" })]), /사이트 안 주소/);
});

test("길이: 제목 줄, 줄 수, 아래 줄, 색인, 버튼", () => {
  assertOnly(errorsOf([banner({ title: "열 글자가 넘는 제목 줄", mark: "제목" })]), /제목 1번째 줄이\(가\) 13자/);
  assertOnly(errorsOf([banner({ title: "하나\n둘\n셋", mark: "둘" })]), /3줄/);
  assertOnly(errorsOf([banner({ title: "하나\n", mark: "하나" })]), /제목 2번째 줄이\(가\) 비었/);
  assertOnly(errorsOf([banner({ sub: "가".repeat(25) })]), /sub이\(가\) 25자/);
  assertOnly(errorsOf([banner({ tag: "아홉 글자 딱지임" })]), /tag이\(가\) 9자/);
  assertOnly(errorsOf([banner({ cta: "" })]), /cta이\(가\) 비었/);
  assertOnly(errorsOf([banner({ cta: "아홉 글자 버튼임" })]), /cta이\(가\) 9자/);
  assertOnly(errorsOf([banner({ sub: "좋아요 \u{1F525}" })]), /이모지/);
});

test("형광펜 자리는 제목의 한 줄 안에, 주제는 있는 것만", () => {
  assertOnly(errorsOf([banner({ mark: "순한맛" })]), /mark가 제목의 한 줄 안에 없습니다/);
  assertOnly(errorsOf([banner({ mark: "매운맛\n나왔다" })]), /mark가 제목의 한 줄 안에 없습니다/);
  assertOnly(errorsOf([banner({ mark: "" })]), /mark가 제목의 한 줄 안에 없습니다/);
  assertOnly(errorsOf([banner({ topic: "spicy" as Banner["topic"] })]), /없는 주제/);
});

test("날짜와 id", () => {
  assertOnly(errorsOf([banner({ to: "2027-02-30" })]), /to는 YYYY-MM-DD/);
  assertOnly(errorsOf([banner({ from: "2027-01-10", to: "2027-01-01" })]), /앞입니다/);
  assertOnly(errorsOf([banner({ id: "Big Sale" })]), /id 형식/);
  assertOnly(errorsOf([banner(), banner()]), /두 번/);
  assertOnly(errorsOf([banner({ id: NEW_CASE_ID })]), /새 사건 자리/);
  const old = checkBanners([banner({ to: "2026-12-01" })], ITEMS, ROUTES, NOW);
  assert.deepEqual(old.errors, []);
  assert.match(old.warnings.join("\n"), /기간\(2026-12-01까지\)이 지나/);
});

test("기간은 from의 0시부터 to의 자정까지(한국 날짜)", () => {
  const span = { from: "2026-12-25", to: "2027-01-10" };
  assert.equal(inWindow(span, at("2026-12-24T23:59:59+09:00")), false);
  assert.equal(inWindow(span, at("2026-12-25T00:00:00+09:00")), true);
  assert.equal(inWindow(span, at("2027-01-10T23:59:59+09:00")), true);
  assert.equal(inWindow(span, at("2027-01-11T00:00:00+09:00")), false);
  assert.equal(inWindow({}, NOW), true);
});

test("/t/<slug> 주소에서 slug", () => {
  assert.equal(itemSlugOf("/t/noonchi"), "noonchi");
  assert.equal(itemSlugOf("/t/noonchi/?vs=x#top"), "noonchi");
  assert.equal(itemSlugOf("/t/noonchi/play"), undefined);
  assert.equal(itemSlugOf("/feedback"), undefined);
});

test("고르기: 기간 밖, 보이지 않는 편, 열릴 편이 없는 공개 예정 자리는 빠진다", () => {
  const entries: BannerEntry[] = [
    banner({ id: "a" }),
    banner({ id: "late", from: "2026-12-25" }),
    banner({ id: "hidden", href: "/t/draft" }),
    { id: "upcoming", upcoming: true, tag: "곧 열려요", cta: "날짜 보기", href: "/#upcoming" },
    banner({ id: "say", href: "/feedback", title: "이런 테스트\n만들어 줘", mark: "이런 테스트" }),
  ];
  const visible = new Set(["noonchi"]);
  assert.deepEqual(
    pickSlides(entries, NOW, undefined, visible).map((slide) => slide.id),
    ["a", "say"],
  );
  const next = {
    item: { slug: "crime-record", title: "샀게 안 샀게", charge: "너 혹시 또 샀지?", chargeMark: "또 샀지", topic: "habit" as const },
    time: at("2026-12-30T18:00:00+09:00"),
  };
  const slides = pickSlides(entries, NOW, next, visible);
  assert.deepEqual(slides.map((slide) => slide.id), ["a", "upcoming", "say"]);
  assert.deepEqual(slides[1], {
    id: "upcoming",
    href: "/#upcoming",
    tag: "곧 열려요",
    title: "너 혹시 또 샀지?",
    mark: "또 샀지",
    sub: "샀게 안 샀게\n12월 30일(수) 저녁 6시 공개",
    cta: "날짜 보기",
    sealed: "crime-record",
    topic: "habit",
  });
  assert.equal(slides[2].title, "이런 테스트\n만들어 줘");
});

test("banner_click은 포스터 id를 slug 자리에 받는다", () => {
  const hit = { event: "banner_click", slug: "suggest", source: "direct" };
  assert.deepEqual(parseHit(hit), hit);
  assert.equal(parseHit({ ...hit, slug: "Suggest!" }), null);
});

test("알림판 표: 많이 누른 것부터, 홈 방문 대비, 끝에 합계", () => {
  const row = (slug: string, event: string, count: number) => ({ slug, event, count });
  assert.deepEqual(summarizeBanners([row("home", "pageview", 40)]), {});
  assert.deepEqual(
    summarizeBanners([
      row("home", "pageview", 30),
      row("home", "pageview", 10),
      row("noonchi", "pageview", 99),
      row("spicy", "banner_click", 2),
      row("suggest", "banner_click", 4),
      row("suggest", "banner_click", 2),
    ]),
    {
      suggest: { 누름: 6, "누름÷홈 방문": "15%" },
      spicy: { 누름: 2, "누름÷홈 방문": "5%" },
      합계: { 누름: 8, "누름÷홈 방문": "20%" },
    },
  );
});
