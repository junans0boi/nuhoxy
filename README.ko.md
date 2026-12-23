# 너혹시 (nuhoxy)

[English](README.md) · **한국어**

가볍게 해 보고 친구에게 보내는 테스트 모음이다. 단계 테스트, 유형 테스트, 모의고사, 신년운세, 친구 답 맞히기가 있다. 로그인 없이 1~3분이면 끝나고, 휴대폰과 대화방 링크에 맞춰 만들었다.

## 어떻게 돌아가나

- 콘텐츠 하나가 `content/items/`의 파일 하나다. 파일을 두면 등록되고, 검사되고, 목록에 나온다.
- 형식(`level`, `type`, `exam`, `pick`, `fortune`)마다의 화면은 `kinds/<kind>/`에 있다.
- 고른 답과 생년월일은 기기를 떠나지 않고 결과도 기기에서 계산한다. 친구 맞히기만 고른 답 다섯 개를 짧은 코드로 링크에 담는다.
- 캐릭터는 코드(`lib/face`)가 그린다. 화면, 저장 이미지, 링크 미리보기가 같은 그림을 쓴다.
- 방문은 SQLite 파일 하나에 하루 합계로만 센다. 쿠키와 방문자 식별값이 없고 IP를 저장하지 않는다.

Next.js 16, React 19, Tailwind CSS 4, Node에 들어 있는 `node:sqlite`를 쓴다.

## 실행

Node 22.13 이상이 필요하다.

```bash
npm ci
npm run dev
```

개발할 때 꼭 필요한 환경 변수는 없다. 쓸 수 있는 것은 [.env.example](.env.example)에 있다.

| 명령 | 하는 일 |
| --- | --- |
| `npm run content:check` | 글 길이, 결과 분포, 출처 검사. 빌드 전에도 저절로 돈다 |
| `npm run lint`, `npm run typecheck`, `npm test` | 코드 검사 |
| `CONTENT_PREVIEW=1 npm run build` | 승인 전 콘텐츠까지 넣어 빌드 |
| `npm run stats` | 하루 접속자와 방문 집계 보기 |

운영 빌드에는 사람이 읽고 승인했고(`review`) 공개 시각(`publishAt`)이 지난 콘텐츠만 나온다.

## 문서

- [docs/spec.md](docs/spec.md): 무엇을 만들고 무엇을 지키는가
- [docs/handoff.md](docs/handoff.md): 새 콘텐츠 올리는 순서
- [CONTEXT.md](CONTEXT.md): 폴더와 용어
- [deploy/DEPLOY.md](deploy/DEPLOY.md): 배포(우분투 서버 한 대에 PM2, Caddy, systemd 타이머)
- [docs/human-todo.md](docs/human-todo.md): 사람이 할 일

결과는 재미로 보는 것이며 진단이 아니다. 라이선스 파일이 없으므로 글과 그림을 가져다 쓰려면 먼저 물어봐 주세요.
