/**
 * 콘텐츠 하나 = content/items/<slug>.ts 파일 하나 (docs/spec.md 2·5절).
 * 파일은 `export default { ... } satisfies Item;` 으로 끝난다.
 */

import type { TopicKey } from "./topics.ts";

/** 화면을 채우는 색. 색 위 글자는 항상 ink다. 값은 globals.css 토큰과 같다. */
export const COLORS = {
  red: "#FF7A70",
  blue: "#74AAFF",
  yellow: "#FFDC3D",
  green: "#5FCF80",
  pink: "#FFA3D1",
  purple: "#B79BFF",
  orange: "#FFA94A",
  sky: "#8FE1F5",
} as const;
export type ColorKey = keyof typeof COLORS;

export type FaceShape = "egg" | "bread" | "blob" | "drop" | "cloud" | "block" | "ghost" | "star";
export type FaceEyes = "dot" | "wide" | "side" | "sleepy" | "happy" | "shut" | "cross" | "glare";
export type FaceMouth = "flat" | "smile" | "smirk" | "oh" | "wavy" | "frown" | "laugh" | "teeth";
export type FaceExtra =
  | "blush" | "sweat" | "zzz" | "phone" | "coffee" | "crown"
  | "tear" | "brow" | "band" | "glasses" | "sprout";

export interface Face {
  shape: FaceShape;
  /** 몸 색. 놓이는 바탕과 다른 색을 고른다. */
  color: ColorKey | "white";
  eyes: FaceEyes;
  mouth: FaceMouth;
  /** 최대 2개 */
  extras?: FaceExtra[];
}

/**
 * 매운맛. 한 번 더 누른 사람에게만 보이고, 고르면 저장 그림에도 찍힌다(docs/spec.md 5절).
 * 자기 행동만 구체적인 장면과 장난 숫자로 때리고, 변호 한 줄로 감싼다.
 */
export interface Spicy {
  /**
   * 들키는 줄 셋. 줄마다 32자 안쪽(저장 그림의 말풍선 딱지에서 두 줄).
   * 1인칭이거나 주어 없이 쓴다. "너 혹시"는 화면 머리말에만 두고 줄 안에는 넣지 않는다.
   */
  lines: [string, string, string];
  /** 바로 뒤에 붙는 변호 한 줄. 40자 안쪽 */
  defense: string;
}

export interface Result {
  /** 주소에 쓴다. 소문자·숫자·하이픈. 공개한 뒤에는 바꾸지 않는다. */
  key: string;
  /** 결과 이름. 12자 안쪽. "나 이거 나옴"으로 말할 수 있어야 한다. */
  title: string;
  /** 저장 이미지에도 들어가는 한 줄. 45자 안쪽 */
  say: string;
  /** 자랑할 만한 한 줄. 45자 안쪽 */
  brag: string;
  /** 결과 아래 읽을거리. 문단 배열, 합쳐서 200자 이상 */
  body: string[];
  /** 결과 화면 바탕 */
  color: ColorKey;
  face: Face;
  /** 매운맛. 한 편 안에서 모든 결과에 있거나 모두 없어야 한다. 보이는 때는 Base.spicyReview가 정한다. */
  spicy?: Spicy;
}

interface Base {
  /** /t/[slug]. 공개한 뒤에는 바꾸지 않는다. */
  slug: string;
  /** 홈 칸에 들어간다. 16자 안쪽 */
  title: string;
  /**
   * 혐의 한 줄. "너 혹시 …지?"로 쓴다. 32자 안쪽. 홈 카드, 소개, 판정서에서 제목보다 크게 보인다.
   * 누구나 한 번은 해 본 구체적인 행동으로 묻는다. 사람을 판정하지 않는다.
   */
  charge: string;
  /** 혐의에서 형광펜을 칠할 부분. charge에 그대로 들어 있는 말 */
  chargeMark: string;
  /** 주제. 홈의 색인 탭과 폴더 색이 된다(lib/content/topics.ts). */
  topic: TopicKey;
  /** 소개 화면의 한 줄. 40자 안쪽 */
  tagline: string;
  /** 소개 화면 아래 읽을거리. 문단 배열, 합쳐서 200자 이상. 결과 body와 겹치지 않는다. */
  about: string[];
  /** 링크 미리보기와 공유 글에 쓰는 한 줄 */
  shareText: string;
  color: ColorKey;
  face: Face;
  /** 공개 시각(KST, 시간대 포함 ISO). 비우면 바로 공개 */
  publishAt?: string;
  /** 사람이 읽고 승인한 날짜(YYYY-MM-DD). 없으면 운영 목록에 나오지 않는다. 초안은 비워 둔다. */
  review?: string;
  /**
   * 사람이 매운맛을 읽고 승인한 날짜(YYYY-MM-DD). review와 따로 받는다. 이미 승인된 편에 새로 쓴 매운맛이
   * 승인 없이 나가지 않게 하려는 것이다. 없으면 운영 빌드에서 매운맛이 보이지 않는다. 초안은 비워 둔다.
   */
  spicyReview?: string;
}

export interface LevelItem extends Base {
  kind: "level";
  questions: { text: string; choices: { text: string; points: number }[] }[];
  /** 낮은 점수부터 5단계. min은 그 단계가 시작하는 점수이고 첫 단계는 0이다. */
  results: (Result & { min: number })[];
}

export interface TypeItem extends Base {
  kind: "type";
  questions: { text: string; choices: { text: string; weights: Record<string, number> }[] }[];
  /** 순서가 동점 처리 순서다. */
  results: Result[];
}

export interface ExamItem extends Base {
  kind: "exam";
  questions: {
    text: string;
    choices: string[];
    /** 정답 번호(0부터) */
    answer: number;
    /** 해설 한두 문장 */
    note: string;
    /** 사실을 확인한 주소. 화면에는 나오지 않는다. */
    source: string;
  }[];
  /** 낮은 점수부터 5등급. min은 맞힌 개수 */
  results: (Result & { min: number })[];
}

export interface PickItem extends Base {
  kind: "pick";
  /**
   * 둘 중 하나 5문항. 공개한 뒤에는 순서와 뜻을 바꾸지 않는다(링크 코드가 순서에 기댄다).
   * 바꿔야 하면 version을 올린다.
   */
  version: number;
  questions: { text: string; a: string; b: string }[];
  /** 맞힌 개수 0~5에 하나씩, 6개 */
  results: (Result & { min: number })[];
}

export interface FortuneItem extends Base {
  kind: "fortune";
  year: number;
  /**
   * 총운. 12개.
   * 총운과 아래 돈, 일, 연애는 공개한 뒤 개수와 순서를 바꾸지 않는다. 생일로 몇 번째 글인지 정하므로
   * 바꾸면 같은 생일의 운세가 달라진다.
   */
  results: Result[];
  money: string[];
  work: string[];
  love: string[];
}

export type Item = LevelItem | TypeItem | ExamItem | PickItem | FortuneItem;
export type ItemKind = Item["kind"];
