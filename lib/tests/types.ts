/** 테스트 콘텐츠 모델 (A2). 콘텐츠 파일과 Notion 로더가 같은 모양을 만든다. */

export interface Choice {
  text: string;
  /** 결과 키 → 더할 점수 (D7) */
  weights: Record<string, number>;
}

export interface Question {
  text: string;
  /** 2~4개 */
  choices: Choice[];
}

export interface Result {
  /** 주소에 쓰는 키. 소문자·숫자·하이픈 */
  key: string;
  title: string;
  description: string;
  /** 한 줄 일침 */
  punchline: string;
  shareText: string;
  /** #RRGGBB */
  color: string;
  emoji: string;
}

export interface Test {
  /** /t/[slug]. 방문 측정에도 그대로 쓴다. */
  slug: string;
  title: string;
  subtitle: string;
  status: "published" | "draft";
  category: string;
  intro: string;
  shareText: string;
  /** 허브 목록 맨 앞에 둔다. */
  season: boolean;
  /** 대표색 #RRGGBB */
  color: string;
  emoji: string;
  questions: Question[];
  /** 순서가 동점 처리 순서다. */
  results: Result[];
}
