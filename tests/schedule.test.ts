import assert from "node:assert/strict";
import { test } from "node:test";
import { SCHEDULE } from "../content/schedule.ts";
import { checkSchedule } from "../lib/content/check.ts";
import { itemFiles, readItem } from "../lib/content/files.ts";
import { homeTime, isListed, isPublished, publishTime, visibleItems, type Schedule } from "../lib/content/publish.ts";
import { homeOrder, newestCase, pinnedSlug, timeBadges } from "../lib/home/board.ts";

const at = (value: string) => Date.parse(value);

/** 견본 공개 순서. 운영 파일의 날짜를 고쳐도 이 테스트는 그대로다. */
const PLAN: Schedule = {
  firstDay: "2026-12-28",
  first: ["fortune", "meme", "chat", "pick"],
  weekly: ["kid", "order", null, "dopamine", null, null, "bought"],
  fixed: { godlife: "2027-01-01T00:00:00+09:00" },
  pins: [
    { slug: "fortune", from: "2026-12-28", to: "2027-01-10" },
    { slug: "fortune", from: "2027-02-05", to: "2027-02-09" },
  ],
};
/** 콘텐츠 파일에 날짜를 적은 편 둘과 어디에도 없는 편 하나를 더한 전체 */
const ITEMS = [
  ...[...PLAN.first, ...PLAN.weekly.filter((slug) => slug !== null), "godlife", "anytime"].map((slug) => ({ slug })),
  { slug: "first-day", publishAt: "2027-02-22T18:00:00+09:00" },
  { slug: "exam-week", publishAt: "2027-04-05T18:00:00+09:00" },
].reverse();
const time = (slug: string, schedule = PLAN) => publishTime({ slug }, schedule);

test("첫 묶음은 첫 공개일 0시, 그 뒤는 7일마다 18시에 열리고 빈 주는 건너뛴다", () => {
  for (const slug of PLAN.first) assert.equal(time(slug), at("2026-12-28T00:00:00+09:00"), slug);
  assert.equal(time("kid"), at("2027-01-04T18:00:00+09:00"));
  assert.equal(time("order"), at("2027-01-11T18:00:00+09:00"));
  assert.equal(time("dopamine"), at("2027-01-25T18:00:00+09:00"), "빈 주 하나 뒤");
  assert.equal(time("bought"), at("2027-02-15T18:00:00+09:00"), "빈 주 둘 뒤, 달이 바뀌어도");
});

test("첫 공개일만 고치면 주 순서가 따라오고, 못 박은 날짜는 그대로다", () => {
  const moved = { ...PLAN, firstDay: "2027-02-25" };
  assert.equal(time("fortune", moved), at("2027-02-25T00:00:00+09:00"));
  assert.equal(time("kid", moved), at("2027-03-04T18:00:00+09:00"));
  assert.equal(time("godlife", moved), at("2027-01-01T00:00:00+09:00"));
  assert.equal(time("order", { ...PLAN, weekly: [null, ...PLAN.weekly] }), at("2027-01-18T18:00:00+09:00"), "한 주 쉬면 밀린다");
});

test("서버의 시간대와 관계없이 한국 시간으로 연다", () => {
  const before = process.env.TZ;
  try {
    for (const zone of ["America/Los_Angeles", "Pacific/Kiritimati", "UTC"]) {
      process.env.TZ = zone;
      assert.equal(time("fortune"), Date.UTC(2026, 11, 27, 15), zone);
      assert.equal(time("kid"), Date.UTC(2027, 0, 4, 9), zone);
      assert.equal(pinnedSlug(Date.UTC(2027, 0, 10, 14, 59), PLAN.pins), "fortune", zone);
      assert.equal(pinnedSlug(Date.UTC(2027, 0, 10, 15), PLAN.pins), undefined, zone);
    }
  } finally {
    if (before === undefined) delete process.env.TZ;
    else process.env.TZ = before;
  }
});

test("우선순위: 콘텐츠 파일의 publishAt, 못 박은 날짜, 주 순서, 어디에도 없으면 바로", () => {
  const both = { ...PLAN, fixed: { ...PLAN.fixed, kid: "2027-03-01T09:00:00+09:00" } };
  assert.equal(publishTime({ slug: "kid", publishAt: "2027-05-05T18:00:00+09:00" }, both), at("2027-05-05T18:00:00+09:00"));
  assert.equal(time("kid", both), at("2027-03-01T09:00:00+09:00"));
  assert.equal(time("kid"), at("2027-01-04T18:00:00+09:00"));
  assert.equal(time("anytime"), -Infinity);
  assert.equal(isPublished({ slug: "anytime", review: "2026-12-20" }, 0, PLAN), true);
});

test("순서에 적힌 편은 그 시각이 지나야 목록에 나온다", () => {
  const kid = { slug: "kid", review: "2026-12-20" };
  assert.equal(isPublished(kid, at("2027-01-04T17:59:59+09:00"), PLAN), false);
  assert.equal(isPublished(kid, at("2027-01-04T18:00:00+09:00"), PLAN), true);

  const reviewed = ITEMS.map((item) => ({ ...item, review: "2026-12-20" }));
  const slugs = (when: string, preview = false) => visibleItems(reviewed, at(when), preview, PLAN).map((item) => item.slug);
  assert.deepEqual(slugs("2026-12-27T23:59:59+09:00"), ["anytime"]);
  assert.deepEqual(slugs("2027-01-05T00:00:00+09:00"), ["kid", "godlife", "chat", "fortune", "meme", "pick", "anytime"]);
  assert.equal(slugs("2026-12-27T23:59:59+09:00", true).length, ITEMS.length);
});

test("순서 파일의 날짜가 틀리면 조용히 넘어가지 않는다", () => {
  const broken = { ...PLAN, firstDay: "2026-12-32", fixed: { godlife: "2027-01-01T00:00:00" } };
  for (const slug of ["fortune", "kid", "godlife"]) {
    assert.equal(time(slug, broken), null, slug);
    assert.throws(() => isPublished({ slug, review: "2026-12-20" }, 0, broken), new RegExp(`${slug}: content/schedule.ts`));
  }
  assert.equal(time("anytime", broken), -Infinity, "순서에 없는 편은 상관없다");
});

test("맨 위 고정은 시작일 0시부터 끝나는 날 자정 직전까지다", () => {
  const pinned = (when: string) => pinnedSlug(at(when), PLAN.pins);
  assert.equal(pinned("2026-12-27T23:59:59.999+09:00"), undefined);
  assert.equal(pinned("2026-12-28T00:00:00+09:00"), "fortune");
  assert.equal(pinned("2027-01-10T23:59:59.999+09:00"), "fortune");
  assert.equal(pinned("2027-01-11T00:00:00+09:00"), undefined);
  assert.equal(pinned("2027-02-04T23:59:59.999+09:00"), undefined);
  assert.equal(pinned("2027-02-05T00:00:00+09:00"), "fortune");
  assert.equal(pinned("2027-02-09T23:59:59.999+09:00"), "fortune");
  assert.equal(pinned("2027-02-10T00:00:00+09:00"), undefined);
});

/** 그때 운영 홈에 보이는 순서 */
const home = (when: string, schedule = PLAN) =>
  homeOrder(ITEMS.filter((item) => publishTime(item, schedule)! <= at(when)), at(when), schedule).map((item) => item.slug);

test("홈: 고정 기간에는 새 편이 열려도 맨 위가 밀리지 않는다", () => {
  assert.deepEqual(home("2026-12-28T00:00:00+09:00"), ["fortune", "meme", "chat", "pick", "anytime"]);
  assert.deepEqual(home("2027-01-01T00:00:00+09:00"), ["fortune", "godlife", "meme", "chat", "pick", "anytime"]);
  assert.deepEqual(home("2027-01-04T18:00:00+09:00"), ["fortune", "kid", "godlife", "meme", "chat", "pick", "anytime"]);
  assert.deepEqual(home("2027-01-10T23:59:59+09:00"), ["fortune", "kid", "godlife", "meme", "chat", "pick", "anytime"]);
});

test("홈: 고정 기간이 아니면 최근에 열린 것부터, 같은 때 열린 것은 첫 묶음 순서", () => {
  assert.deepEqual(home("2027-01-11T00:00:00+09:00"), ["kid", "godlife", "fortune", "meme", "chat", "pick", "anytime"]);
  assert.deepEqual(home("2027-01-11T18:00:00+09:00"), ["order", "kid", "godlife", "fortune", "meme", "chat", "pick", "anytime"]);
  assert.deepEqual(home("2027-02-04T12:00:00+09:00").slice(0, 4), ["dopamine", "order", "kid", "godlife"]);
  // 설 연휴에 다시 맨 위로
  assert.deepEqual(home("2027-02-06T12:00:00+09:00"), ["fortune", "dopamine", "order", "kid", "godlife", "meme", "chat", "pick", "anytime"]);
  assert.deepEqual(home("2027-02-22T18:00:00+09:00").slice(0, 4), ["first-day", "bought", "dopamine", "order"]);
});

test("홈: 미리보기에서 아직 안 열린 편은 고정이어도 뒤에, 곧 열릴 순서로 있다", () => {
  const order = (when: string, schedule = PLAN) => homeOrder(ITEMS, at(when), schedule).map((item) => item.slug);
  assert.deepEqual(order("2026-12-29T12:00:00+09:00"), [
    ...["fortune", "meme", "chat", "pick", "anytime"],
    ...["godlife", "kid", "order", "dopamine", "bought", "first-day", "exam-week"],
  ]);
  const early = { ...PLAN, pins: [{ slug: "bought", from: "2026-12-28", to: "2027-01-10" }] };
  assert.equal(order("2026-12-29T12:00:00+09:00", early).indexOf("bought"), 9);
  assert.equal(order("2026-12-27T12:00:00+09:00")[0], "anytime", "첫 공개일 전에는 고정도 없다");
});

test("순서 검사: 없는 콘텐츠, 두 번 적은 slug, 틀린 날짜", () => {
  const errors = (change: Partial<Schedule>) => checkSchedule(ITEMS, { ...PLAN, ...change }).errors;
  const only = (change: Partial<Schedule>, pattern: RegExp) => {
    const found = errors(change);
    assert.equal(found.length, 1, found.join("\n") || "오류가 없다");
    assert.match(found[0], pattern);
  };
  assert.deepEqual(checkSchedule(ITEMS, PLAN), { errors: [], warnings: ["anytime: schedule에 없어 승인하면 바로 열립니다"] });

  only({ first: [...PLAN.first, "gone"] }, /FIRST_BATCH에 없는 콘텐츠.*"gone"/);
  only({ weekly: [...PLAN.weekly, null, "typo"] }, /WEEKLY에 없는 콘텐츠.*"typo"/);
  only({ fixed: { ...PLAN.fixed, nope: "2027-03-01T18:00:00+09:00" } }, /FIXED에 없는 콘텐츠.*"nope"/);
  only({ weekly: [...PLAN.weekly, "kid"] }, /"kid".*두 번/);
  only({ weekly: [...PLAN.weekly, "meme"] }, /"meme".*두 번/);
  only({ fixed: { ...PLAN.fixed, order: "2027-03-01T18:00:00+09:00" } }, /"order".*두 번/);
  only({ firstDay: "2026-02-30" }, /FIRST_DAY.*"2026-02-30"/);
  only({ firstDay: "2026-12-28T00:00:00+09:00" }, /FIRST_DAY/);
  only({ fixed: { godlife: "2027-01-01T00:00:00" } }, /FIXED의 godlife.*시간대/);
});

test("순서 검사: 고정 기간", () => {
  const errors = (...pins: Schedule["pins"]) => checkSchedule(ITEMS, { ...PLAN, pins }).errors;
  const [first, lunar] = PLAN.pins;
  assert.deepEqual(errors(first, lunar), []);
  assert.deepEqual(errors({ slug: "meme", from: "2027-01-11", to: "2027-01-11" }, first), [], "하루짜리, 바로 이어지는 기간");
  assert.match(errors({ ...first, slug: "gone" })[0], /PINS에 없는 콘텐츠.*"gone"/);
  assert.match(errors({ ...first, to: "2027-01-32" })[0], /YYYY-MM-DD/);
  assert.match(errors({ ...first, from: "2027-01-11" })[0], /끝나는 날이 시작하는 날보다 앞/);
  assert.match(errors(first, { slug: "meme", from: "2027-01-10", to: "2027-01-12" })[0], /기간이 겹칩니다/);
});

test("순서 검사: 쓰이지 않는 날짜는 경고로 알린다", () => {
  const items = [...ITEMS.filter((item) => item.slug !== "kid"), { slug: "kid", publishAt: "2027-03-01T18:00:00+09:00" }];
  const { errors, warnings } = checkSchedule(items, PLAN);
  assert.deepEqual(errors, []);
  assert.equal(warnings.length, 2);
  assert.match(warnings.join("\n"), /kid: 콘텐츠 파일의 publishAt이 우선/);
});

test("운영 순서 파일: 오류가 없고 모든 콘텐츠의 공개 시각이 정해진다", async () => {
  const items = await Promise.all(itemFiles().map(readItem));
  assert.deepEqual(checkSchedule(items).errors, []);
  for (const item of items) assert.notEqual(publishTime(item), null, item.slug);
  // 첫 묶음의 첫 편이 첫 공개일의 맨 위 카드다.
  const firstDay = publishTime({ slug: SCHEDULE.first[0] })!;
  assert.equal(homeOrder(items.filter((item) => publishTime(item)! <= firstDay), firstDay)[0].slug, pinnedSlug(firstDay) ?? SCHEDULE.first[0]);
});

test("홈에서 잠근 편: 주소는 열려 있고, 홈에는 적은 날 18시에 묶음으로 나온다", () => {
  const plan: Schedule = { ...PLAN, locked: [{ opens: "2027-01-04", slugs: ["pick", "chat"] }] };
  const pick = { slug: "pick", review: "2026-12-20" };
  const before = at("2027-01-04T17:59:59+09:00");
  const after = at("2027-01-04T18:00:00+09:00");
  assert.equal(isPublished(pick, before, plan), true, "받은 링크는 잠근 동안에도 열린다");
  assert.equal(isListed(pick, before, plan), false);
  assert.equal(isListed(pick, after, plan), true);
  assert.equal(isListed({ slug: "pick" }, after, plan), false, "승인 전에는 열리지 않는다");
  assert.equal(homeTime({ slug: "fortune" }, plan), publishTime({ slug: "fortune" }, plan), "잠그지 않은 편은 공개 시각 그대로");
  assert.equal(homeTime({ slug: "pick", publishAt: "2027-05-05T18:00:00+09:00" }, plan), at("2027-05-05T18:00:00+09:00"), "공개보다 먼저 나오지 않는다");
  assert.throws(() => isListed(pick, after, { ...plan, locked: [{ opens: "2027-01-32", slugs: ["pick"] }] }), /LOCKED/);

  // 같은 때 kid도 열린다. 묶음은 적은 순서대로 놓이고 "새로 나옴"이 붙는다.
  const listed = ITEMS.filter((item) => homeTime(item, plan)! <= after);
  assert.deepEqual(homeOrder(listed, after, plan).map((item) => item.slug), ["fortune", "pick", "chat", "kid", "godlife", "meme", "anytime"]);
  assert.equal(newestCase(ITEMS, after, plan)?.item.slug, "pick", "묶음의 첫 줄이 대표");
  assert.deepEqual(timeBadges({ slug: "chat" }, after, plan).map((badge) => badge.text), ["새로 나옴"]);
  assert.deepEqual(timeBadges({ slug: "chat" }, before, plan), []);
});

test("순서 검사: 홈에서 잠근 묶음", () => {
  const report = (...locked: { opens: string; slugs: string[] }[]) => checkSchedule(ITEMS, { ...PLAN, locked });
  assert.deepEqual(report({ opens: "2027-01-04", slugs: ["pick", "chat"] }).errors, []);
  assert.match(report({ opens: "2027-01-04", slugs: ["gone"] }).errors[0], /LOCKED에 없는 콘텐츠.*"gone"/);
  assert.match(report({ opens: "2027-01-32", slugs: ["pick"] }).errors[0], /LOCKED의 opens/);
  assert.match(report({ opens: "2027-01-04", slugs: ["pick"] }, { opens: "2027-01-11", slugs: ["pick"] }).errors[0], /"pick".*두 번/);
  assert.match(report({ opens: "2027-01-01", slugs: ["kid"] }).warnings.join("\n"), /kid: LOCKED의 날짜보다 늦게/);
});

/** 운영에서 홈에 열리는 순서. 2026-12-24에 열려 있던 15편 가운데 10편을 잠그고 매주 다시 연다. */
const NOW_OPEN = ["fortune-2027", "meme-2026", "read-ignore", "pick-me", "noonchi"];
const WAVES: [day: string, slugs: string[]][] = [
  ["2026-12-30", ["godlife", "dopamine", "groupchat", "homebody", "order-for-me"]],
  ["2027-01-06", ["kid-2000s", "bought-or-not", "procrastinate", "first-day", "exam-week"]],
  ["2027-01-13", ["crime-record"]],
  ["2027-01-20", ["phone-age"]],
  ["2027-01-27", ["crush-tell"]],
  ["2027-02-03", ["ex-files"]],
];

test("운영 순서 파일: 매주 수요일 18시에 홈에 열리고, 잠근 편의 주소는 지금도 열려 있다", async () => {
  const items = await Promise.all(itemFiles().map(readItem));
  const today = at("2026-12-24T12:00:00+09:00");
  const listed = (when: number) => homeOrder(items.filter((item) => isListed(item, when)), when).map((item) => item.slug);
  assert.deepEqual(listed(today), NOW_OPEN);
  assert.equal(items.filter((item) => isPublished(item, today)).length, 15, "잠근 10편도 링크로는 열린다");
  let open = NOW_OPEN.length;
  for (const [day, slugs] of WAVES) {
    const time = at(`${day}T18:00:00+09:00`);
    for (const slug of slugs) assert.equal(homeTime({ slug }), time, slug);
    assert.equal(listed(time - 1).length, open, `${day} 직전`);
    open += slugs.length;
    assert.equal(listed(time).length, open, day);
    assert.equal(newestCase(items, time)?.item.slug, slugs[0], `${day}의 대표`);
  }
  assert.equal(open, items.length);
  // 승인 전에는 날짜가 지나도 열리지 않는다.
  assert.equal(isPublished({ slug: "crime-record" }, at("2027-03-01T00:00:00+09:00")), false);
});

test("운영 홈: 고정은 1번째, 가장 최근 묶음은 그다음이고 나머지는 최근에 연 것부터다", async () => {
  const items = await Promise.all(itemFiles().map(readItem));
  /** 그날 예약 작업(18:05)이 빌드한 홈에 카드가 놓이는 순서 */
  const board = (day: string) => {
    const now = at(`${day}T18:05:00+09:00`);
    const open = items.filter((item) => isListed(item, now));
    return { now, open, slugs: homeOrder(open, now).map((item) => item.slug) };
  };
  assert.deepEqual(board("2026-12-30").slugs, ["fortune-2027", ...WAVES[0][1], "meme-2026", "read-ignore", "pick-me", "noonchi"]);
  // 고정이 풀리면 가장 최근 편부터.
  assert.deepEqual(board("2027-01-13").slugs.slice(0, 7), ["crime-record", ...WAVES[1][1], "godlife"]);

  for (const day of [...WAVES.map(([day]) => day), ...SCHEDULE.pins.flatMap(({ from, to }) => [from, to])]) {
    const { now, open, slugs: placed } = board(day);
    assert.deepEqual([...placed].sort(), open.map((item) => item.slug).sort(), `${day}: 빠지거나 겹치는 편이 없다`);
    const pinned = pinnedSlug(now);
    const rest = pinned === undefined ? placed : placed.slice(1);
    if (pinned !== undefined) assert.equal(placed[0], pinned, `${day}: 고정`);
    const times = rest.map((slug) => homeTime({ slug })!);
    assert.deepEqual(times, times.toSorted((a, b) => b - a), `${day}: 최근에 연 것부터`);
  }
});

test("홈 맨 앞 새 사건: 함께 열린 편끼리는 먼저 적은 것, 고정된 편은 양보한다", async () => {
  const items = await Promise.all(itemFiles().map(readItem));
  const newest = (day: string) => newestCase(items, at(`${day}T18:05:00+09:00`))?.item.slug;
  assert.equal(newest("2026-12-24"), "meme-2026");
  assert.equal(newest("2027-01-08"), "kid-2000s", "고정된 편이 있어도");
});

test("홈 딱지: 새로 나옴은 공개하고 7일 안, 첫 공개일에 함께 연 편과 아직 안 열린 편에는 없다", () => {
  const badges = (slug: string, when: string, item: { slug: string; publishAt?: string } = { slug }) =>
    timeBadges(item, at(when), PLAN).map((badge) => badge.text);
  // kid는 2027-01-04 18시에 연다.
  assert.deepEqual(badges("kid", "2027-01-04T17:59:59+09:00"), [], "열리기 전");
  assert.deepEqual(badges("kid", "2027-01-04T18:00:00+09:00"), ["새로 나옴"]);
  assert.deepEqual(badges("kid", "2027-01-11T17:59:59.999+09:00"), ["새로 나옴"], "7일 되기 직전");
  assert.deepEqual(badges("kid", "2027-01-11T18:00:00+09:00"), [], "꼭 7일");
  assert.deepEqual(badges("first-day", "2027-02-23T09:00:00+09:00", { slug: "first-day", publishAt: "2027-02-22T18:00:00+09:00" }), ["새로 나옴"]);
  assert.deepEqual(badges("meme", "2026-12-28T00:00:00+09:00"), [], "첫 묶음은 모두 같은 날 열려 새것이 아니다");
  assert.deepEqual(badges("anytime", "2026-12-28T00:00:00+09:00"), [], "공개 시각이 없는 편");
});

test("홈 딱지: 맨 위 고정 기간에는 고정이 끝나는 날을 적는다", () => {
  const badges = (slug: string, when: string) => timeBadges({ slug }, at(when), PLAN);
  assert.deepEqual(badges("fortune", "2026-12-28T00:00:00+09:00"), [{ kind: "season", text: "1월 10일까지" }]);
  assert.deepEqual(badges("fortune", "2027-01-10T23:59:59.999+09:00"), [{ kind: "season", text: "1월 10일까지" }]);
  assert.deepEqual(badges("fortune", "2027-01-11T00:00:00+09:00"), [], "고정이 끝나면");
  assert.deepEqual(badges("fortune", "2027-02-05T00:00:00+09:00"), [{ kind: "season", text: "2월 9일까지" }], "두 번째 기간");
  assert.deepEqual(badges("meme", "2027-01-01T00:00:00+09:00"), [], "고정이 아닌 편");
  // 고정 기간 안에 새로 연 편은 두 딱지를 같이 단다.
  const both = { ...PLAN, pins: [{ slug: "kid", from: "2027-01-04", to: "2027-01-31" }] };
  assert.deepEqual(
    timeBadges({ slug: "kid" }, at("2027-01-05T00:00:00+09:00"), both).map((badge) => badge.text),
    ["1월 31일까지", "새로 나옴"],
  );
  // 고정 기간이어도 아직 안 열렸으면 붙이지 않는다.
  assert.deepEqual(timeBadges({ slug: "kid" }, at("2027-01-04T09:00:00+09:00"), both), []);
});

test("운영 순서의 고정 딱지는 content/schedule.ts의 기간에서 나온다", () => {
  const [first] = SCHEDULE.pins;
  const [, month, day] = first.to.split("-").map(Number);
  assert.deepEqual(timeBadges({ slug: first.slug }, at(`${first.from}T12:00:00+09:00`))[0], { kind: "season", text: `${month}월 ${day}일까지` });
});
