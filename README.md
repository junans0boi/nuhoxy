# 너혹시 (Nuhoxy)

"너 혹시 ○○ 아니야?"로 시작하는 테스트와 시즌 콘텐츠를 모은 모바일 웹. 로그인 없이 이용한다.

## 콘텐츠

| 경로 | 내용 | 서버 저장 |
| --- | --- | --- |
| `/` | 허브: 시즌 배너, 카테고리 필터, 검색 | 없음 |
| `/tree` | 크리스마스 트리 편지. 12/25 00:00(KST)에 주인만 열람, 2027-01-31 삭제 | 닉네임·편지·해시 |
| `/t/dopamine`, `psycho`, `quit`, `love`, `meme` | 유형 테스트. 결과는 `/r/[slug]/[result]` | 없음(브라우저에서 계산) |
| `/t/minority` | 소수파 밸런스게임 | 투표 |
| `/fortune` | 2027 신년운세. 생년월일은 브라우저 밖으로 나가지 않는다 | 없음 |

결과는 1080×1920 카드로 저장·공유하고, 링크 미리보기(OG) 이미지는 빌드 때 만든다.
방문 통계는 날짜별 합계만 SQLite에 남긴다.

## 기술

Next.js(App Router), React, Tailwind CSS, Node 내장 `node:sqlite`. Node 22.13 이상.

## 개발

```bash
npm ci
cp .env.example .env.local   # 개발에는 비워 둬도 된다
npm run dev                  # http://localhost:3000
```

변경 후 확인:

```bash
npm run lint && npm run typecheck && npm test && npm run build
```

운영 명령:

```bash
npm run stats -- 14          # 방문 집계
npm run tree -- reports      # 신고된 편지(다른 명령은 인자 없이 실행)
```

- 환경변수는 [`.env.example`](.env.example). 운영에는 `IP_HASH_SECRET`이 필수다.
- `NEXT_PUBLIC_` 값(사이트 주소, 광고)은 빌드 때 고정된다.
- 테스트 추가는 콘텐츠 파일 또는 Notion 행으로 한다([docs/modules.md](docs/modules.md), [docs/notion.md](docs/notion.md)).

## 구조

| 폴더 | 내용 |
| --- | --- |
| `app/` | 화면, API 라우트, sitemap·robots·OG 이미지 |
| `components/` | 화면 부품 |
| `content/` | 테스트·운세·밸런스게임 문구 |
| `lib/` | 계산과 서버 공통(DB, 요청 제한, 욕설 필터, 트리) |
| `scripts/` | 콘텐츠 동기화, 운영 CLI |
| `tests/` | `node --test` |
| `deploy/` | PM2·Caddy 설정과 [배포 가이드](deploy/DEPLOY.md) |

## 문서

- [CONTEXT.md](CONTEXT.md) — 개발 컨텍스트
- [docs/decisions.md](docs/decisions.md) — 결정 기록
- [docs/specs/](docs/specs/) — 기능 명세
- [docs/modules.md](docs/modules.md) — 공통 모듈 사용법
- [docs/human-todo.md](docs/human-todo.md) — 사람이 직접 할 일

## 운영

개인이 운영한다. STEADY TO VIVID STUDIO는 운영 브랜드이며 등록된 법인이 아니다.
