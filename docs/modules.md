# 공통 모듈 사용법

기능 작업은 아래 모듈을 가져다 쓴다. 규칙의 근거는 [decisions.md](decisions.md).

## 작업 규칙

- 앱·컴포넌트에서는 `@/...`로 가져온다. **`lib/`와 `scripts/` 안에서는 상대 경로에 `.ts`를 붙인다**
  (`../time.ts`). `node --test`가 `@/` 별칭과 확장자 생략을 풀지 못한다. 타입은 `import type`.
- `enum`, 생성자 매개변수 속성 같은 타입 제거로 안 되는 TypeScript 문법은 쓰지 않는다.
- 테스트는 `tests/*.test.ts`. 확인: `npm run lint && npm run typecheck && npm test && npm run build`
- 푸터와 pageview 측정은 루트 레이아웃에 있으므로 페이지에서 다시 넣지 않는다.
- 페이지 `metadata.title`은 이름만 쓴다(`| 너혹시`가 자동으로 붙는다).
- 글꼴은 자체 호스팅이다(Pretendard 하나). 외부 CDN을 추가하지 않는다.
- 색·버튼·입력 칸·움직임은 [design.md](design.md)의 토큰과 공통 부품을 쓴다. 강조색은 없다.

## 디자인 부품

자세한 쓰는 법은 [design.md](design.md).

| 모듈 | 공개 인터페이스 |
| --- | --- |
| `components/ui.ts` | `PRIMARY_BUTTON`, `SECONDARY_BUTTON`, `KAKAO_BUTTON`, `buttonClass(종류, { size?, block? })`, `FIELD` |
| `components/EmojiTile.tsx` | `<EmojiTile emoji color size? className? />` — 콘텐츠 색 16% 둥근 칸 |
| `lib/color.ts` | `mixWithWhite(hex, ratio)`, `EMOJI_TILE_MIX`(0.16), `RESULT_CARD_MIX`(0.22), `isHexColor`, `luminance`, `contrastRatio` |
| `app/globals.css` | 색 토큰, `animate-fade`·`animate-fade-fast`·`animate-lift` |

## 사이트 상수·시간

- `lib/site.ts` — `SITE_NAME`, `SITE_URL`, `SITE_HOST`, `OPERATOR`
- `lib/time.ts` — `kstDate(now?)` → `"YYYY-MM-DD"`

## 서버 (`lib/server/`, 라우트 핸들러 전용)

```ts
// app/api/example/route.ts
import { getDb, ensureSchema, transaction } from "@/lib/server/db";
import { ApiError, apiHandler, json, readJsonObject } from "@/lib/server/http";
import { assertClean } from "@/lib/server/profanity";
import { enforceIpLimit } from "@/lib/server/rate-limit";

const DDL = `CREATE TABLE IF NOT EXISTS example (id INTEGER PRIMARY KEY, body TEXT NOT NULL);`;

export const POST = apiHandler(async (request) => {
  const { body } = await readJsonObject(request, 2048);            // 415 / 413 / 400 (Content-Type: application/json 필수)
  if (typeof body !== "string" || !body.trim()) throw new ApiError(400, "invalid_body", "내용을 적어 주세요.");
  assertClean(body);                                               // 400 profanity

  const db = getDb();
  ensureSchema(db, "example", DDL);
  transaction(db, () => {                                          // 동기 함수만
    enforceIpLimit(request, "example:create", 20, { db });         // 429, 실패하면 몫도 되돌아감
    db.prepare("INSERT INTO example (body) VALUES (?)").run(body);
  });
  return json({ ok: true }, 201);
});
```

| 모듈 | 공개 인터페이스 |
| --- | --- |
| `db` | `getDb()`, `openDb(":memory:")`(테스트), `ensureSchema(db, name, ddl)`, `transaction(db, fn)`, `Db` |
| `http` | `apiHandler(handler)`, `json(data, status?)`, `jsonError(status, code, message)`, `ApiError`, `readJson`, `readJsonObject(request, maxBytes=4096)` |
| `identity` | `clientIpHash(request)`, `clientIp`, `hashIp`, `newToken(bytes=32)`, `sha256`, `tokenMatches(token, storedHash)` |
| `rate-limit` | `enforceIpLimit(request, scope, limit, { db?, now? })`, `consumeDaily(db, { scope, key, limit, now? })` → boolean |
| `profanity` | `containsProfanity(text)`, `assertClean(...texts)` |
| `reports` | `recordReport(db, type, id)`, `listOpenReports(db, type?)`, `resolveReport(db, type, id, "restored" \| "removed")`, `deleteReports(db, type, ids)` |

- 오류 응답 형식: `{ "error": { "code", "message" } }`. `message`는 화면에 그대로 보여줄 수 있다.
- DB 파일은 `DATA_DIR/nuhoxy.db` 하나다. 테이블 이름에 기능 접두어를 붙인다(예: `tree_letters`).
- `ensureSchema`는 생성만 한다. 배포된 테이블의 열 변경은 따로 처리한다.
- 글자 수 제한은 각 기능이 검사한다.
- 신고의 권한 확인(주인만, 공개 후)과 숨김·복구·삭제, 운영자 CLI는 대상을 가진 기능이 만든다.
- IP 원문, 편지 내용, 키를 로그에 남기지 않는다.

## 측정

```ts
import { track } from "@/lib/analytics/track"; // 클라이언트에서만 의미가 있다
track("start", "dopamine");    // 시작
track("complete", "dopamine"); // 완료
```

- `pageview`는 자동이다. `save`·`share`는 `ShareActions`가 보낸다.
- slug는 콘텐츠 이름(`dopamine`, `fortune`, `tree`)만. 트리 id·키·결과 키·생년월일을 넣지 않는다.
- 새 최상위 경로를 만들면 `lib/analytics/events.ts`의 `slugFromPath`에 추가한다(없으면 `other`).
- 조회: `npm run stats -- [일수]`

## 결과 카드·공유

```tsx
"use client";
import { ShareActions } from "@/components/ShareActions";

<ShareActions
  slug="love"
  shareUrl="/t/love"
  shareText="나는 칼답형 나왔어. 너는?"
  fileName="nuhoxy-love"
  card={{ eyebrow: "당신의 유형", emoji: "💘", title: "칼답형", score: "92점",
          description: "설명", punchline: "한 줄 일침", color: "#FF7AC6" }}
/>
```

- 카드 항목(`CardSpec`, `lib/card/layout.ts`): `title`만 필수. `color`는 `#RRGGBB`.
  카드는 아직 어두운 바탕이다. 흰 바탕으로 바꿀 때 바탕색은 `mixWithWhite(color, RESULT_CARD_MIX)`.
- 트리 카드: `card={{ eyebrow: "내 트리 카드", title: "편지 12통 도착", ornaments: ["⭐", "🔔", …] }}`
  (최대 60개, 이모지 문자만. 편지 내용은 넣지 않는다).
- 긴 글은 글자를 줄이고, 그래도 넘치면 말줄임한다.
- `shareUrl`에 `#k=`가 든 비공개 주소를 넣지 않는다.
- 카드 그림만 필요하면 `renderCard(spec)`(`lib/card/render.ts`, 브라우저) → `HTMLCanvasElement`.
- 링크만 복사: `<CopyButton text="/tree/abc" label="편지 링크 복사" />`(`components/CopyButton.tsx`, 기본 모양 `SECONDARY_BUTTON`),
  함수는 `copyText(text)`(`lib/share/clipboard.ts`).

## 메타데이터·OG 이미지

- 페이지 메타데이터는 `pageMetadata({ title, description, path })`(`lib/share/metadata.ts`)로 만든다.
- 미리보기 이미지는 세그먼트의 `opengraph-image.tsx`(`lib/og/cards.ts`의 글 + `renderOg`)로 빌드 때 만든다.
  파일이 없는 페이지는 `image: "/opengraph-image"`처럼 지정한다. 둘을 함께 쓰면 image가 파일을 가린다(테스트가 검사).
- OG 이미지에는 이모지를 그리지 않는다. 글꼴에 없는 글자는 `ogText`가 뺀다(빌드 중 외부 요청 방지).
- 새 색인 대상 경로는 `lib/share/sitemap.ts`에 넣는다. 개인 주소는 넣지 않고 `robots: { index: false }`를 둔다.

## 광고

```tsx
import { AdSlot } from "@/components/AdSlot";
<AdSlot />   // 결과 카드 아래, 목록 사이. 화면당 하나
```

- `NEXT_PUBLIC_ADSENSE_CLIENT`와 `NEXT_PUBLIC_ADSENSE_SLOT`이 모두 있을 때만 그린다.
- `/tree…`와 `…/play`에서는 넣어도 그리지 않는다.
- **`/tree`로 가는 링크는 `next/link`가 아니라 `<a href="/tree">`를 쓴다.** 클라이언트 이동을 하면 이전
  화면에서 불러온 광고 스크립트가 트리 화면에 남는다(D14). ESLint가 막으면 그 줄만 예외 처리한다.

## 테스트 엔진·허브

**테스트 추가:** `content/tests/<slug>.ts`에 `Test`(`lib/tests/types.ts`)를 만들고 `content/tests/index.ts`의
`LOCAL_TESTS`에 넣는다. 또는 Notion에 행을 추가한다([notion.md](notion.md)). `/t/[slug]`, `/t/[slug]/play`,
`/r/[slug]/[result]`, 허브 목록, 카테고리 필터, 측정이 자동으로 따라온다.

- 보기는 `c(글, 주 결과 키, 보조 결과 키?)`(2점·1점), 문항은 `q(글, 보기…)`(`lib/tests/define.ts`).
- `npm test`가 모든 로컬 테스트의 형식, 결과 도달 가능성, 무작위 응답 분포(균등 몫의 0.5~1.5배)를 검사한다.
  분포가 벗어나면 결과별 주 보기 수를 같게 맞추고, 뒤 순서 결과에 보조 점수를 더 준다(동점은 앞 순서가 이긴다).
- 결과 키는 공유 주소에 쓰이므로 게시 후 바꾸지 않는다.

**밈 테스트(`/t/meme`):** 새 화면이 필요 없다. `slug: "meme"` 콘텐츠 파일을 위 방법으로 추가한다.

**엔진이 아닌 콘텐츠(`/t/minority`, `/fortune`):**

- `app/t/minority/page.tsx`처럼 고정 경로를 만든다(`[slug]`보다 우선한다). `minority`라는 테스트 콘텐츠는 만들지 않는다.
- 허브에는 `lib/tests/hub.ts`의 `EXTRA_ITEMS`에 항목을 넣어 노출한다.
- 오픈일이 있으면 `lib/launch.ts`에 키를 넣고, 페이지·OG 이미지에서 `if (!isLaunched(키)) notFound();`,
  sitemap은 `lib/share/sitemap.ts`의 `SCHEDULED`에 넣는다. 테스트 콘텐츠는 slug를 키로 넣기만 하면 된다.
- 진행 화면 부품이 필요하면 `lib/tests/progress.ts`(연타 방지 상태)를 쓸 수 있다.

| 모듈 | 공개 인터페이스 |
| --- | --- |
| `lib/tests/catalog` (서버 전용) | `getTests()`, `getTest(slug)` — 로컬 + Notion, 게시 상태이고 오픈일이 지난 것만 |
| `lib/launch` | `LAUNCH_SCHEDULE`, `isLaunched(key, now?)`, `launchClock(env?)` — 오픈 일정(D27) |
| `lib/tests/engine` | `pickResult(test, answers)`, `matchScore`, `findAnswers`, `validateTest` |
| `lib/tests/progress` | `START`, `answer(state, 문항 번호, 보기 번호)`, `back(state)` |

## 트리 화면

- `/tree` 아래에는 `Referrer-Policy: no-referrer` 헤더가 이미 설정되어 있다(`next.config.ts`).
- 소개·정책 페이지 틀: `components/PolicyPage.tsx`.
