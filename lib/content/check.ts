/**
 * 콘텐츠 자동 검사(docs/spec.md 5절과 types.ts 주석의 규칙). `npm run content:check`가 쓴다.
 * errors가 하나라도 있으면 빌드가 멈춘다. warnings는 사람이 문맥을 보고 판단할 것이다.
 */
import { FACE_PARTS } from "../face/index.ts";
import { BANNER_LIMIT, type BannerEntry, inWindow, isUpcoming, itemSlugOf, NEW_CASE_ID } from "../home/banners.ts";
import { SCHEDULE } from "../../content/schedule.ts";
import { DAY, dayStart, homeTime, isDate, parseTime, publishTime, type Schedule } from "./publish.ts";
import { stageFor, typeResult } from "./score.ts";
import { TOPICS } from "./topics.ts";
import { COLORS, type Face, type Item, type LevelItem, type Result, type TypeItem } from "./types.ts";

export interface Report {
  errors: string[];
  warnings: string[];
  /** 무작위로 답했을 때 결과 key → 나올 확률(0~1). level과 type만 있다. */
  shares?: Record<string, number>;
}

/** 무작위 응답에서 결과 하나가 나와야 하는 범위 */
export const SHARE_RANGE = { level: [0.05, 0.45], type: [0.03, 0.25] } as const;

const LIMIT = { title: 16, charge: 32, tagline: 40, resultTitle: 12, say: 45, brag: 45 };
const MIN_READING = 200;

/** 어떤 문맥에서도 쓰지 않는 말 */
const BANNED: [RegExp, string][] = [
  [/MBTI|엠비티아이/i, "MBTI"],
  [/수능|평가원|토익|토플|오픽|텝스/, "실제 시험이나 시험 기관 이름"],
  [/우울증|조울증|공황|ADHD|자폐|정신병|정신 ?질환/i, "정신 건강 소재"],
  [/\p{Extended_Pictographic}|\p{Regional_Indicator}|\uFE0F/u, "이모지"],
];
/** 문맥에 따라 괜찮을 수도 있는 말 */
const SUSPECT: [RegExp, string][] = [
  [/중독|진단|증상|증후군|치료|환자|장애(?!물)/, "진단처럼 읽힐 수 있는 말"],
  [/상위 ?\d|\d+(\.\d+)? ?%/, "근거 없는 비율로 읽힐 수 있는 숫자"],
  [/·/, "가운뎃점"],
];

/**
 * 매운맛 길이. 저장 그림의 "추가 증거" 칸(lib/card/layout.ts)에서 줄과 변호가 저마다
 * 두 줄 안에 들어가는 길이다(tests/card.test.ts가 꽉 채워 확인한다).
 * brag가 45자인데, 매운맛은 줄 셋과 변호가 한 장에 함께 들어가야 해서 더 짧게 잡았다.
 */
export const SPICY_LIMIT = { line: 32, defense: 40 } as const;

/**
 * 매운맛에 쓰지 않는 말. 비하어, 진단처럼 읽히는 말, 외모와 몸, 술과 연애 수위.
 * 매운맛은 자기 행동만 때리므로 사람을 판정하는 말이 들어갈 자리가 없다. 띄어쓰기를 빼고 찾는다.
 * 매운맛의 줄과 변호에만 적용한다(다른 글에는 BANNED와 SUSPECT가 있다).
 */
export const SPICY_BANNED: readonly string[] = [
  // 비하어
  "찐따", "병신", "븅신", "등신", "또라이", "돌아이", "저능", "멍청", "한심", "노답", "루저", "패배자",
  "쓰레기", "왕따", "은따", "아싸", "관종", "애자", "금쪽이", "고자", "호구", "찌질",
  // 진단처럼 읽히는 말
  "발달", "장애", "정신병", "정신과", "정신연령", "우울증", "조울", "공황", "강박", "분노조절", "조현",
  "자폐", "ADHD", "사이코", "소시오", "멘헤라", "번아웃", "중독", "증후군", "진단", "치료", "환자",
  "미친", "미쳤",
  // 외모와 몸
  "못생", "잘생", "뚱뚱", "살찐", "살쪘", "뱃살", "몸무게", "다이어트", "키작", "대머리", "탈모",
  "여드름", "얼평", "외모",
  // 술, 연애 수위
  "술자리", "소주", "맥주", "취해", "취했", "숙취", "만취", "키스", "스킨십", "섹시", "야한",
];

/**
 * 매운맛은 1인칭이거나 주어 없이 쓴다. 저장 그림이 퍼지면 2인칭은 받는 사람을 겨누는 말로 읽힌다.
 * "너 혹시"는 화면의 머리말에만 쓰고 줄 안에는 넣지 않는다.
 */
const SECOND_PERSON = /너 ?혹시|(^|[\s“‘])(너|넌|너는|너도|너랑|너한테|네가|니가)(?=[\s,.?!”’]|$)/;

/** 매운맛 글에 들어간 SPICY_BANNED 낱말 */
export function spicyBannedIn(text: string): string[] {
  const compact = text.normalize("NFC").replace(/\s+/g, "").toLowerCase();
  return SPICY_BANNED.filter((word) => compact.includes(word.toLowerCase()));
}

/** 얼굴과 그 바탕색의 오류. 콘텐츠와 알림판이 함께 쓴다. */
function lookErrors(face: Face, background: string, name: string): string[] {
  const errors: string[] = [];
  const need = (ok: boolean, message: string) => {
    if (!ok) errors.push(message);
  };
  need(background in COLORS, `${name}: 없는 바탕색 "${background}"`);
  need(face.color === "white" || face.color in COLORS, `${name}: 없는 얼굴 몸 색 "${face.color}"`);
  need(face.color !== background, `${name}: 얼굴 몸 색과 바탕색이 같습니다(${background})`);
  const extras = face.extras ?? [];
  need(FACE_PARTS.shape.includes(face.shape), `${name}: 없는 얼굴 모양 "${face.shape}"`);
  need(FACE_PARTS.eyes.includes(face.eyes), `${name}: 없는 눈 "${face.eyes}"`);
  need(FACE_PARTS.mouth.includes(face.mouth), `${name}: 없는 입 "${face.mouth}"`);
  for (const extra of extras) need(FACE_PARTS.extras.includes(extra), `${name}: 없는 소품 "${extra}"`);
  need(extras.length <= 2, `${name}: 소품이 ${extras.length}개입니다(최대 2개)`);
  need(new Set(extras).size === extras.length, `${name}: 같은 소품이 두 번 있습니다`);
  return errors;
}

// analytics의 slug 규칙과 같다.
const SLUG = /^[a-z][a-z0-9-]{0,31}$/;
const KEY = /^[a-z0-9][a-z0-9-]{0,31}$/;

const segmenter = new Intl.Segmenter("ko", { granularity: "grapheme" });
/** 눈에 보이는 글자 수(띄어쓰기 포함) */
export const textLength = (text: string): number => [...segmenter.segment(text.normalize("NFC"))].length;

const percent = (share: number) => `${(share * 100).toFixed(1)}%`;

export function checkItem(item: Item): Report {
  const errors: string[] = [];
  const warnings: string[] = [];
  const need = (ok: boolean, message: string) => {
    if (!ok) errors.push(message);
  };
  const filled = (text: string, name: string) => need(typeof text === "string" && text.trim() !== "", `${name}이(가) 비었습니다`);
  const short = (text: string, name: string, max: number) => {
    filled(text, name);
    const length = textLength(text ?? "");
    need(length <= max, `${name}이(가) ${length}자입니다(${max}자 안쪽): "${text}"`);
  };
  const reading = (paragraphs: string[], name: string) => {
    paragraphs.forEach((paragraph, i) => filled(paragraph, `${name} ${i + 1}번째 문단`));
    const length = paragraphs.reduce((sum, paragraph) => sum + textLength(paragraph), 0);
    need(length >= MIN_READING, `${name}이(가) 모두 ${length}자입니다(${MIN_READING}자 이상)`);
  };
  const look = (face: Face, background: string, name: string) => errors.push(...lookErrors(face, background, name));

  // 공통
  need(SLUG.test(item.slug), `slug 형식이 틀렸습니다: "${item.slug}"`);
  short(item.title, "title", LIMIT.title);
  short(item.charge, "charge", LIMIT.charge);
  need(/^너 혹시 .+지\?$/.test(item.charge ?? ""), `charge는 "너 혹시 …지?"로 씁니다: "${item.charge}"`);
  need(Boolean(item.chargeMark) && (item.charge ?? "").includes(item.chargeMark), `chargeMark가 charge에 없습니다: "${item.chargeMark}"`);
  need(Object.hasOwn(TOPICS, item.topic), `없는 주제 "${item.topic}"`);
  short(item.tagline, "tagline", LIMIT.tagline);
  filled(item.shareText, "shareText");
  reading(item.about, "about");
  look(item.face, item.color, "대표 얼굴");
  need(item.publishAt === undefined || publishTime(item) !== null, `publishAt은 시간대가 붙은 시각이어야 합니다: "${item.publishAt}"`);
  if (item.review === undefined) warnings.push("review가 없어 운영 목록에 나오지 않습니다");
  else need(isDate(item.review), `review는 YYYY-MM-DD 날짜여야 합니다: "${item.review}"`);

  // 결과
  const results: readonly Result[] = item.results;
  for (const result of results) {
    const name = `결과 ${result.key}`;
    need(KEY.test(result.key), `결과 key 형식이 틀렸습니다: "${result.key}"`);
    short(result.title, `${name}의 title`, LIMIT.resultTitle);
    short(result.say, `${name}의 say`, LIMIT.say);
    short(result.brag, `${name}의 brag`, LIMIT.brag);
    reading(result.body, `${name}의 body`);
    look(result.face, result.color, name);
  }
  const same = (values: string[], what: string) => {
    for (const [i, value] of values.entries()) {
      const first = values.indexOf(value);
      if (first !== i) errors.push(`${results[first].key}와 ${results[i].key}의 ${what}이(가) 같습니다`);
    }
  };
  same(results.map((result) => result.key), "key");
  same(results.map((result) => result.title), "title");
  same(
    results.map(({ face }) => JSON.stringify([face.shape, face.color, face.eyes, face.mouth, [...(face.extras ?? [])].sort()])),
    "얼굴",
  );
  const paragraphs = [item.about, ...results.map((result) => result.body)].flat();
  for (const [i, text] of paragraphs.entries()) {
    if (paragraphs.indexOf(text) !== i) errors.push(`읽을거리에 같은 문단이 두 번 있습니다: "${text.slice(0, 20)}…"`);
  }

  // 매운맛. 편 안에서 모두 있거나 모두 없고, 승인은 spicyReview로 따로 받는다.
  const spicy = results.filter((result) => result.spicy !== undefined);
  if (spicy.length > 0 && spicy.length < results.length) {
    const without = results.filter((result) => result.spicy === undefined).map((result) => result.key);
    errors.push(`매운맛이 결과 일부에만 있습니다(없는 결과: ${without.join(", ")})`);
  }
  if (item.spicyReview !== undefined) {
    need(isDate(item.spicyReview), `spicyReview는 YYYY-MM-DD 날짜여야 합니다: "${item.spicyReview}"`);
    need(spicy.length > 0, "매운맛이 없는데 spicyReview가 있습니다");
  } else if (spicy.length > 0) {
    warnings.push("spicyReview가 없어 운영에서 매운맛이 보이지 않습니다");
  }
  const spicyTexts: string[] = [];
  for (const result of results) {
    if (!result.spicy) continue;
    const name = `결과 ${result.key}의 매운맛`;
    const { lines, defense } = result.spicy;
    need(Array.isArray(lines) && lines.length === 3, `${name} 줄이 ${lines?.length ?? 0}개입니다(3개여야 합니다)`);
    (lines ?? []).forEach((line, i) => short(line, `${name} ${i + 1}번째 줄`, SPICY_LIMIT.line));
    short(defense, `${name} 변호`, SPICY_LIMIT.defense);
    for (const text of [...(lines ?? []), defense]) {
      if (typeof text !== "string") continue;
      for (const word of spicyBannedIn(text)) errors.push(`${name}에 쓰지 않는 말("${word}"): "${text}"`);
      if (SECOND_PERSON.test(text)) errors.push(`${name}은 1인칭이나 주어 없이 씁니다("너"로 겨누지 않기): "${text}"`);
      if (text === result.say || text === result.brag) errors.push(`${name}이 say나 brag와 같습니다: "${text}"`);
      spicyTexts.push(text);
    }
  }
  for (const [i, text] of spicyTexts.entries()) {
    if (spicyTexts.indexOf(text) !== i) errors.push(`매운맛에 같은 줄이 두 번 있습니다: "${text}"`);
  }

  // 금칙어. source는 화면에 나오지 않는 주소라 뺀다.
  for (const text of texts({ ...item, slug: "", publishAt: "", review: "", spicyReview: "" })) {
    for (const [pattern, reason] of BANNED) need(!pattern.test(text), `쓰지 않는 말(${reason}): "${text}"`);
    for (const [pattern, reason] of SUSPECT) if (pattern.test(text)) warnings.push(`${reason}: "${text}"`);
  }

  // 형식별
  const count = (actual: number, min: number, max: number, what: string) =>
    need(
      actual >= min && actual <= max,
      `${what}이(가) ${actual}개입니다(${min === max ? `${min}개` : `${min}~${max}개`}여야 합니다)`,
    );
  const stages = (list: readonly { min: number }[], top: number) => {
    need(list[0]?.min === 0, "첫 단계의 min은 0이어야 합니다");
    need(list.every(({ min }, i) => i === 0 || min > list[i - 1].min), "min은 뒤로 갈수록 커야 합니다");
    need(list.every(({ min }) => min <= top), `min이 나올 수 있는 최고 점수(${top})보다 큰 단계가 있습니다`);
  };
  const choices = (list: readonly string[], i: number) => {
    count(list.length, 2, 5, `${i + 1}번 문항의 보기`);
    list.forEach((text, n) => filled(text, `${i + 1}번 문항의 ${n + 1}번 보기`));
    need(new Set(list).size === list.length, `${i + 1}번 문항에 같은 보기가 있습니다`);
  };
  if (item.kind !== "fortune") item.questions.forEach((question, i) => filled(question.text, `${i + 1}번 문항`));

  let shares: Report["shares"];
  const spread = (kind: keyof typeof SHARE_RANGE, compute: () => Record<string, number>) => {
    // 점수 칸이 틀렸으면 확률도 뜻이 없다.
    if (errors.length > 0) return;
    shares = compute();
    const [min, max] = SHARE_RANGE[kind];
    for (const [key, share] of Object.entries(shares)) {
      need(
        share >= min && share <= max,
        `결과 ${key}이(가) 무작위 응답에서 ${percent(share)} 나옵니다(${min * 100}~${max * 100}%여야 합니다)`,
      );
    }
  };

  switch (item.kind) {
    case "level": {
      count(item.questions.length, 10, 10, "문항");
      count(results.length, 5, 5, "결과");
      let top = 0;
      item.questions.forEach((question, i) => {
        choices(question.choices.map((choice) => choice.text), i);
        const points = question.choices.map((choice) => choice.points);
        need(points.every((value) => Number.isInteger(value) && value >= 0), `${i + 1}번 문항의 점수는 0 이상의 정수여야 합니다`);
        need(new Set(points).size > 1, `${i + 1}번 문항은 어떤 보기를 골라도 점수가 같습니다`);
        top += Math.max(...points);
      });
      stages(item.results, top);
      spread("level", () => levelShares(item));
      break;
    }
    case "type": {
      count(item.questions.length, 8, 12, "문항");
      count(results.length, 8, 12, "결과");
      const keys = new Set(results.map((result) => result.key));
      item.questions.forEach((question, i) => {
        choices(question.choices.map((choice) => choice.text), i);
        for (const { text, weights } of question.choices) {
          const entries = Object.entries(weights);
          need(entries.length > 0, `${i + 1}번 문항의 "${text}"에 가중치가 없습니다`);
          for (const [key, weight] of entries) {
            need(keys.has(key), `${i + 1}번 문항의 "${text}"에 없는 결과 key가 있습니다: ${key}`);
            need(Number.isFinite(weight) && weight > 0, `${i + 1}번 문항의 "${text}" 가중치는 0보다 커야 합니다`);
          }
        }
      });
      spread("type", () => typeShares(item));
      break;
    }
    case "exam": {
      const total = item.questions.length;
      count(total, 12, 16, "문항");
      count(results.length, 5, 5, "결과");
      stages(item.results, total);
      item.questions.forEach((question, i) => {
        choices(question.choices, i);
        need(question.answer in question.choices, `${i + 1}번 문항의 정답 번호가 보기에 없습니다: ${question.answer}`);
        filled(question.note, `${i + 1}번 문항의 해설`);
        need(isWebAddress(question.source), `${i + 1}번 문항의 출처가 웹 주소가 아닙니다: "${question.source}"`);
      });
      errors.push(...answerSkew(item.questions));
      break;
    }
    case "pick": {
      count(item.questions.length, 5, 5, "문항");
      need(Number.isInteger(item.version) && item.version >= 1, `version은 1 이상의 정수여야 합니다: ${item.version}`);
      item.questions.forEach((question, i) => choices([question.a, question.b], i));
      need(item.results.map((result) => result.min).join() === "0,1,2,3,4,5", "결과는 맞힌 개수 0~5에 하나씩, 순서대로 6개여야 합니다");
      break;
    }
    case "fortune": {
      need(Number.isInteger(item.year), `year가 정수가 아닙니다: ${item.year}`);
      count(results.length, 12, 12, "총운");
      for (const field of ["money", "work", "love"] as const) {
        need(item[field].length > 0, `${field} 문장이 없습니다`);
        item[field].forEach((text, i) => filled(text, `${field} ${i + 1}번째 문장`));
        need(new Set(item[field]).size === item[field].length, `${field}에 같은 문장이 두 번 있습니다`);
      }
      break;
    }
  }

  return { errors, warnings, ...(shares && { shares }) };
}

/** 화면에 나오는 모든 글. 색과 얼굴 이름, 출처 주소는 뺀다. */
function texts(value: unknown, key = ""): string[] {
  if (["source", "face", "color", "kind", "key", "topic", "weights"].includes(key)) return [];
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap((entry) => texts(entry));
  if (value && typeof value === "object") return Object.entries(value).flatMap(([name, entry]) => texts(entry, name));
  return [];
}

function isWebAddress(value: string): boolean {
  try {
    return /^https?:$/.test(new URL(value).protocol);
  } catch {
    return false;
  }
}

/** 정답 위치가 몰렸는지. 보기 수가 문항마다 다를 수 있어 위치마다 기대값과 견준다. */
function answerSkew(questions: readonly { answer: number; choices: readonly string[] }[]): string[] {
  const problems: string[] = [];
  const positions = Math.max(0, ...questions.map((question) => question.choices.length));
  for (let position = 0; position < positions; position++) {
    const actual = questions.filter((question) => question.answer === position).length;
    const expected = questions.reduce((sum, { choices }) => sum + (position < choices.length ? 1 / choices.length : 0), 0);
    if (actual > Math.ceil(expected) + 2) {
      problems.push(`정답이 ${position + 1}번에 몰렸습니다(${questions.length}문항 중 ${actual}개)`);
    }
    if (actual === 0 && expected >= 2) problems.push(`정답이 ${position + 1}번인 문항이 없습니다`);
  }
  for (let i = 3; i < questions.length; i++) {
    const run = questions.slice(i - 3, i + 1);
    if (run.every((question) => question.answer === run[0].answer)) {
      problems.push(`${i - 2}~${i + 1}번 문항의 정답이 모두 ${run[0].answer + 1}번입니다`);
    }
  }
  return problems;
}

/**
 * 공개 순서(content/schedule.ts) 검사. 없는 콘텐츠, 두 번 적은 slug, 틀린 날짜는 오류다.
 * 적어 둔 날짜가 쓰이지 않거나 어디에도 없어 바로 열리는 편은 경고로 알린다.
 * @param items 지금 있는 콘텐츠 전부
 */
export function checkSchedule(items: readonly Pick<Item, "slug" | "publishAt">[], schedule: Schedule = SCHEDULE): Report {
  const errors: string[] = [];
  const warnings: string[] = [];
  const slugs = new Set(items.map((item) => item.slug));
  const exists = (slug: string, where: string) => {
    if (!slugs.has(slug)) errors.push(`${where}에 없는 콘텐츠가 있습니다: "${slug}"`);
  };

  if (!isDate(schedule.firstDay)) errors.push(`FIRST_DAY는 YYYY-MM-DD 날짜여야 합니다: "${schedule.firstDay}"`);

  const weekly = schedule.weekly.filter((slug) => slug !== null);
  const dated = [...schedule.first, ...weekly, ...Object.keys(schedule.fixed)];
  for (const slug of schedule.first) exists(slug, "FIRST_BATCH");
  for (const slug of weekly) exists(slug, "WEEKLY");
  for (const [slug, time] of Object.entries(schedule.fixed)) {
    exists(slug, "FIXED");
    if (parseTime(time) === null) errors.push(`FIXED의 ${slug}는 시간대가 붙은 시각이어야 합니다: "${time}"`);
  }
  for (const slug of new Set(dated.filter((slug, i) => dated.indexOf(slug) !== i))) {
    errors.push(`"${slug}"이(가) 두 번 적혀 있습니다(FIRST_BATCH, WEEKLY, FIXED를 통틀어 한 번만)`);
  }

  const locked = schedule.locked?.flatMap(({ slugs }) => slugs) ?? [];
  for (const slug of locked) exists(slug, "LOCKED");
  for (const slug of new Set(locked.filter((slug, i) => locked.indexOf(slug) !== i))) errors.push(`"${slug}"이(가) LOCKED에 두 번 적혀 있습니다`);
  for (const { opens } of schedule.locked ?? []) if (!isDate(opens)) errors.push(`LOCKED의 opens는 YYYY-MM-DD 날짜여야 합니다: "${opens}"`);
  for (const item of items) {
    const [time, home] = [publishTime(item, schedule), homeTime(item, schedule)];
    if (locked.includes(item.slug) && time !== null && time === home) warnings.push(`${item.slug}: LOCKED의 날짜보다 늦게 공개되어 잠금이 쓰이지 않습니다`);
  }

  const spans = schedule.pins.map(({ slug, from, to }) => {
    exists(slug, "PINS");
    const [start, end] = [dayStart(from), dayStart(to)];
    const name = `PINS의 ${slug}(${from}~${to})`;
    if (start === null || end === null) errors.push(`${name}: 날짜는 YYYY-MM-DD여야 합니다`);
    else if (start > end) errors.push(`${name}: 끝나는 날이 시작하는 날보다 앞입니다`);
    return { name, start, end };
  });
  spans.forEach((a, i) => {
    for (const b of spans.slice(i + 1)) {
      if (a.start === null || a.end === null || b.start === null || b.end === null) continue;
      if (a.start <= b.end && b.start <= a.end) errors.push(`${a.name}와 ${b.name}의 기간이 겹칩니다`);
    }
  });

  for (const item of items) {
    const listed = dated.includes(item.slug);
    if (listed && item.publishAt !== undefined) {
      warnings.push(`${item.slug}: 콘텐츠 파일의 publishAt이 우선하므로 schedule의 날짜는 쓰이지 않습니다`);
    }
    if (!listed && item.publishAt === undefined) warnings.push(`${item.slug}: schedule에 없어 승인하면 바로 열립니다`);
  }
  return { errors, warnings };
}

/**
 * 홈 알림판(content/banners.ts) 검사. 주소, 길이, 날짜, 주제, 금칙어가 틀리면 오류다.
 * @param items 지금 있는 콘텐츠 전부. /t/<slug>는 승인된 편을 가리켜야 한다.
 * @param routes 사이트에 있는 화면 주소(예: "/", "/feedback")
 */
export function checkBanners(
  banners: readonly BannerEntry[],
  items: readonly Pick<Item, "slug" | "review">[],
  routes: readonly string[],
  now = Date.now(),
): Report {
  const errors: string[] = [];
  const warnings: string[] = [];
  const need = (ok: boolean, message: string) => {
    if (!ok) errors.push(message);
  };
  const short = (text: string | undefined, name: string, max: number) => {
    const length = textLength(text ?? "");
    need(typeof text === "string" && text.trim() !== "", `${name}이(가) 비었습니다`);
    need(length <= max, `${name}이(가) ${length}자입니다(${max}자 안쪽): "${text}"`);
    if (typeof text !== "string") return;
    for (const [pattern, reason] of BANNED) need(!pattern.test(text), `${name}에 쓰지 않는 말(${reason}): "${text}"`);
    for (const [pattern, reason] of SUSPECT) if (pattern.test(text)) warnings.push(`${name}: ${reason}: "${text}"`);
  };
  const ids = banners.map((banner) => banner.id);
  for (const id of new Set(ids.filter((id, i) => ids.indexOf(id) !== i))) errors.push(`알림판 id "${id}"가 두 번 있습니다`);
  need(banners.filter(isUpcoming).length <= 1, "공개 예정 자리는 하나만 둡니다");

  for (const banner of banners) {
    const name = `알림판 ${banner.id}`;
    need(SLUG.test(banner.id), `${name}: id 형식이 틀렸습니다(소문자, 숫자, 하이픈, 32자 안쪽)`);
    need(banner.id !== NEW_CASE_ID, `${name}: 맨 앞의 새 사건 자리가 쓰는 id입니다`);

    const { href } = banner;
    const path = href.replace(/[?#].*$/, "");
    const slug = itemSlugOf(href);
    if (!href.startsWith("/") || href.startsWith("//")) errors.push(`${name}: 사이트 안 주소(/로 시작)만 씁니다: "${href}"`);
    else if (slug !== undefined) {
      const item = items.find((entry) => entry.slug === slug);
      need(item !== undefined, `${name}: 없는 콘텐츠를 가리킵니다: "${href}"`);
      need(!item || Boolean(item.review), `${name}: 승인 전인 콘텐츠를 가리킵니다: "${href}"`);
    } else need(routes.includes(path), `${name}: 없는 화면을 가리킵니다: "${href}"`);

    for (const [field, day] of [["from", banner.from], ["to", banner.to]] as const) {
      need(day === undefined || isDate(day), `${name}: ${field}는 YYYY-MM-DD 날짜여야 합니다: "${day}"`);
    }
    if (banner.from && banner.to && isDate(banner.from) && isDate(banner.to)) {
      need(banner.from <= banner.to, `${name}: to(${banner.to})가 from(${banner.from})보다 앞입니다`);
    }
    const end = banner.to === undefined ? null : dayStart(banner.to);
    if (end !== null && now >= end + DAY) warnings.push(`${name}: 기간(${banner.to}까지)이 지나 보이지 않습니다. 지워도 됩니다`);
    else if (!inWindow(banner, now) && banner.from && isDate(banner.from)) warnings.push(`${name}: ${banner.from}부터 보입니다`);

    short(banner.tag, `${name}의 tag`, BANNER_LIMIT.tag);
    short(banner.cta, `${name}의 cta`, BANNER_LIMIT.cta);
    if (isUpcoming(banner)) continue;
    const lines = typeof banner.title === "string" ? banner.title.split("\n") : [];
    need(lines.length >= 1 && lines.length <= BANNER_LIMIT.titleLines, `${name}: 제목이 ${lines.length}줄입니다(${BANNER_LIMIT.titleLines}줄까지)`);
    lines.forEach((line, i) => short(line, `${name}의 제목 ${i + 1}번째 줄`, BANNER_LIMIT.titleLine));
    short(banner.sub, `${name}의 sub`, BANNER_LIMIT.sub);
    need(Boolean(banner.mark) && lines.some((line) => line.includes(banner.mark)), `${name}: mark가 제목의 한 줄 안에 없습니다: "${banner.mark}"`);
    need(Object.hasOwn(TOPICS, banner.topic), `${name}: 없는 주제입니다: "${banner.topic}"`);
  }
  return { errors, warnings };
}

/** 보기를 고르게 고를 때 단계별 확률. 점수 분포를 문항마다 더해 가며 정확히 구한다. */
export function levelShares(item: LevelItem): Record<string, number> {
  let byPoints = new Map([[0, 1]]);
  for (const { choices } of item.questions) {
    const next = new Map<number, number>();
    for (const [sum, share] of byPoints) {
      for (const { points } of choices) next.set(sum + points, (next.get(sum + points) ?? 0) + share / choices.length);
    }
    byPoints = next;
  }
  const shares = Object.fromEntries(item.results.map((result) => [result.key, 0]));
  for (const [points, share] of byPoints) shares[stageFor(item.results, points).key] += share;
  return shares;
}

const SAMPLES = 40_000;

/** 무작위 응답 4만 번. 씨앗이 고정돼 있어 같은 콘텐츠면 늘 같은 값이 나온다. */
export function typeShares(item: TypeItem): Record<string, number> {
  const shares = Object.fromEntries(item.results.map((result) => [result.key, 0]));
  const random = mulberry32(20261222);
  for (let i = 0; i < SAMPLES; i++) {
    const answers = item.questions.map((question) => Math.floor(random() * question.choices.length));
    shares[typeResult(item, answers)] += 1 / SAMPLES;
  }
  return shares;
}

function mulberry32(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
