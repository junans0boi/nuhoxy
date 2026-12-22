# 개발 컨텍스트

가벼운 테스트, 시험, 친구 맞히기, 운세를 모아 둔 사이트. 로그인이 없고, 고른 답과 생년월일을 서버에 저장하지 않는다.

- 무엇을 만드는가: [docs/spec.md](docs/spec.md)
- 콘텐츠 파일의 형식과 글 규칙: [lib/content/types.ts](lib/content/types.ts)
- 인수인계: [docs/handoff.md](docs/handoff.md), 사람이 할 일: [docs/human-todo.md](docs/human-todo.md)
- 배포: [deploy/DEPLOY.md](deploy/DEPLOY.md)

## 용어

- **콘텐츠(item)**: 테스트 하나. `content/items/<slug>.ts` 파일 하나다.
- **형식(kind)**: 콘텐츠를 푸는 방식. `level`(단계), `type`(유형), `exam`(시험), `pick`(친구 맞히기), `fortune`(운세).
- **결과(result)**: 콘텐츠의 끝에 나오는 화면 하나. 주소는 `/t/<slug>/r/<key>`. 공개한 뒤에는 key를 바꾸지 않는다.
- **얼굴(face)**: 도형과 표정의 조합. 그림 파일 없이 `lib/face`가 그린다.
- **승인(review)**: 사람이 글을 읽고 적는 날짜. 없으면 운영 사이트에 나오지 않는다.
- **친구 링크**: 남의 결과, 맞히기 문제, 채점표의 주소로 밖에서 막 들어온 것. 친구 방문과 친구 시작으로 센다.
- **공개 시각(publishAt)**: 이때부터 보인다. 빌드할 때 판정하므로 시각이 지난 뒤 다시 빌드해야 열린다.

## 어디에 무엇이 있나

| 폴더 | 내용 |
|---|---|
| `content/items/` | 콘텐츠. 파일을 두면 등록된다. |
| `kinds/<kind>/` | 형식마다의 화면. `index.ts`를 두면 등록된다. |
| `lib/content/` | 등록, 공개 판정, 점수, 검사 |
| `lib/face/`, `lib/design/` | 얼굴 생성기, 색 |
| `lib/play/`, `components/play/` | 답 저장, 되돌아가기, 문항 화면 |
| `components/result/`, `lib/card/`, `lib/og/` | 결과 화면, 저장 이미지, 미리보기 이미지 |
| `lib/analytics/`, `lib/server/`, `app/api/track/` | 방문 측정. `visit.ts`에 친구 링크 규칙이 있다. |
| `lib/ads.ts`, `components/AdSlot.tsx` | 광고와 광고를 막는 화면 |
| `deploy/`, `scripts/` | 배포, 예약 공개, 콘텐츠 검사, 집계 |

## 콘텐츠를 더할 때

1. `content/items/<slug>.ts`를 만들고 `export default`로 내보낸다. 다른 파일은 고치지 않는다.
2. `npm run content:check -- <slug>`로 길이, 결과 분포, 정답 쏠림, 출처, 얼굴을 검사한다. 빌드 전에도 저절로 돈다.
3. `npm run dev`에서는 승인 전 콘텐츠도 보인다. 운영 빌드에서 보려면 `CONTENT_PREVIEW=1`.

## 형식을 더할 때

`kinds/<kind>/index.ts`에서 `defineKind`로 `facts`, `Play`, `Result`(필요하면 `Start`)를 내보낸다. 계약은 [kinds/contract.ts](kinds/contract.ts)에, 예는 `kinds/level/`에 있다. 폴더가 없는 형식의 콘텐츠는 목록과 주소에서 빠진다.

## 색

색 값은 `lib/content/types.ts`의 `COLORS`와 `lib/design/colors.ts`의 `BASE`에만 적는다. CSS는 `bg-ink`, `text-muted`처럼 이름으로 쓴다.

## 커밋

한국어 메시지, 본문에 이슈 번호, 한 커밋에 한 변경, 커밋 후 바로 푸시. 자동 생성 표기와 공동 작업자 표기를 넣지 않는다.
