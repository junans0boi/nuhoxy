/**
 * 콘텐츠 자동 검사(docs/spec.md 5절과 types.ts 주석의 규칙). `npm run content:check`가 쓴다.
 * errors가 하나라도 있으면 빌드가 멈춘다. warnings는 사람이 문맥을 보고 판단할 것이다.
 */
import { FACE_PARTS } from "../face/index.ts";
import { SCHEDULE } from "../../content/schedule.ts";
import { dayStart, isDate, parseTime, publishTime, type Schedule } from "./publish.ts";
import { stageFor, typeResult } from "./score.ts";
import { COLORS, type Face, type Item, type LevelItem, type Result, type TypeItem } from "./types.ts";

export interface Report {
  errors: string[];
  warnings: string[];
  /** 무작위로 답했을 때 결과 key → 나올 확률(0~1). level과 type만 있다. */
  shares?: Record<string, number>;
}

/** 무작위 응답에서 결과 하나가 나와야 하는 범위 */
export const SHARE_RANGE = { level: [0.05, 0.45], type: [0.03, 0.25] } as const;

const LIMIT = { title: 16, tagline: 40, resultTitle: 12, say: 45, brag: 45 };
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
  const look = (face: Face, background: string, name: string) => {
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
  };

  // 공통
  need(SLUG.test(item.slug), `slug 형식이 틀렸습니다: "${item.slug}"`);
  short(item.title, "title", LIMIT.title);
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

  // 금칙어. source는 화면에 나오지 않는 주소라 뺀다.
  for (const text of texts({ ...item, slug: "", publishAt: "", review: "" })) {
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
  if (["source", "face", "color", "kind", "key", "weights"].includes(key)) return [];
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
