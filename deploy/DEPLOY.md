# Nuhoxy 배포 가이드

M1 Mac을 운영 서버로 사용하며, Caddy가 도메인 프록시를 담당한다.

## 요구 사항
- Node 22.13 이상 (`node -v`로 확인. DB는 내장 `node:sqlite`)

## 포트
- `3013` — nuhoxy Next.js 서버
- `3012` — ai-company-chat (참고용)

## 도메인
- `nuhoxy.com` — 대표 주소(구매 전). 앱의 기본 `NEXT_PUBLIC_SITE_URL`이다.
- `nuhoxy.kro.kr`, `너혹시.kro.kr` (punycode: `xn--ok0b94fmjf42c.kro.kr`)
- canonical·sitemap·공유 미리보기 이미지 주소는 `NEXT_PUBLIC_SITE_URL`로 만들어진다. **`nuhoxy.com`을 연결하기 전에
  kro.kr로 먼저 열면** `.env.local`에 그 주소를 지정하고 빌드해야 미리보기 이미지가 보인다.

---

## 최초 배포

```bash
cd /Users/junzzang/BACKUP/workspace
git clone https://github.com/junans0boi/nuhoxy.git
cd nuhoxy

# .env.local 생성 (비밀값 — 절대 커밋하지 않음)
cp .env.example .env.local
openssl rand -hex 32               # IP_HASH_SECRET 값
vim .env.local

npm ci
npm run build
pm2 start deploy/ecosystem.config.cjs
pm2 save
```

## 환경변수

목록과 설명은 [`.env.example`](../.env.example)에 있다.

- `IP_HASH_SECRET`은 운영에서 필수다. 없으면 서버 API가 500을 돌려준다.
- `NEXT_PUBLIC_`으로 시작하는 값은 바꾼 뒤 다시 빌드해야 반영된다.

## 데이터

- SQLite 파일은 `DATA_DIR/nuhoxy.db`(기본 저장소의 `data/`). 처음 요청 때 만들어진다.
- `data/`는 git에 올리지 않는다. 저장소를 지우거나 다시 clone하기 전에 백업한다.

### 백업

백업 위치: `/Users/junzzang/BACKUP/nuhoxy-data/` (저장소 바깥)

```bash
mkdir -p /Users/junzzang/BACKUP/nuhoxy-data
cd /Users/junzzang/BACKUP/workspace/nuhoxy
sqlite3 data/nuhoxy.db ".backup '/Users/junzzang/BACKUP/nuhoxy-data/nuhoxy-$(date +%F).db'"
```

파일을 `cp`로 복사하지 않는다(WAL 파일의 내용이 빠질 수 있다).
트리 편지는 2027-01-31에 삭제하기로 안내했으므로, 그 시점에 편지가 담긴 백업 파일도 함께 지운다.

## 접속 경로와 바인딩 주소

OCI는 Caddy reverse proxy만 담당하고, 앱은 M1(Tailscale: 100.68.188.49)에서 실행된다.

- 요청 제한은 Caddy가 덮어쓰는 `X-Real-IP`를 믿는다. Caddy를 거치지 않고 3013에 접속할 수 있으면 이 값을
  위조해 제한을 피할 수 있다.
- 그래서 `ecosystem.config.cjs`는 `next start -H 100.68.188.49`로 **Tailscale 주소에만** 연다
  (`next start`는 `HOST` 환경변수를 읽지 않으며, 지정하지 않으면 모든 인터페이스에 열린다).
  Tailscale 주소가 바뀌면 `NUHOXY_BIND`와 `deploy/*.caddy`를 함께 바꾼다.
- 같은 tailnet의 다른 기기는 여전히 접속할 수 있다. 신뢰하지 않는 기기가 있으면 Tailscale ACL로
  OCI → M1:3013만 허용한다.
- M1에서 직접 확인할 때는 `curl http://100.68.188.49:3013/`을 쓴다(127.0.0.1은 열리지 않는다).

바인딩 설정을 처음 적용할 때는 `pm2 restart`로는 반영되지 않으므로 다시 등록한다.

```bash
pm2 delete nuhoxy
pm2 start deploy/ecosystem.config.cjs
pm2 save
lsof -nP -iTCP:3013 -sTCP:LISTEN   # *:3013이 아니라 100.68.188.49:3013이어야 한다
```

## Caddy 설정 적용 (OCI 서버에서)

```bash
# OCI SSH 접속 후
sudo cp /path/to/nuhoxy.kro.kr.caddy /etc/caddy/sites/
# Caddyfile에 import 라인이 없으면 추가:
# import /etc/caddy/sites/*.caddy
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl reload caddy
```

## nuhoxy.com 연결 (도메인 구매 후)

1. DNS에 `nuhoxy.com`과 `www.nuhoxy.com`의 A 레코드를 OCI 공인 IP로 만든다.
2. OCI 보안 목록과 방화벽에서 80·443이 열려 있는지 확인한다(인증서 발급에 필요). 3013은 열지 않는다.
3. `deploy/nuhoxy.com.caddy`를 `/etc/caddy/sites/`에 복사하고 위와 같이 검증 후 reload 한다.
4. M1의 `.env.local`에서 `NEXT_PUBLIC_SITE_URL`을 비우거나 `https://nuhoxy.com`으로 두고 다시 빌드한다.
5. 확인:

```bash
curl -sI https://nuhoxy.com/ | head -1                      # 200
curl -s https://nuhoxy.com/robots.txt                       # Sitemap이 nuhoxy.com
curl -s https://nuhoxy.com/r/love/quick | grep -o 'og:image" content="[^"]*'
curl -sI https://nuhoxy.com/tree/x | grep -i -e referrer -e x-robots
```

카카오톡·인스타그램에서 링크를 보내 미리보기를 확인한다. 카카오톡에 예전 미리보기가 남으면 카카오 개발자
도구의 URL 디버거에서 캐시를 지운다.

호스팅 쪽의 요금 알림(OCI 예산 알림 등)은 콘솔에서 직접 설정한다.

## 업데이트 배포

```bash
cd /Users/junzzang/BACKUP/workspace/nuhoxy
git pull --ff-only origin main
npm ci
npm run build
pm2 restart nuhoxy
```

바인딩 주소(`-H`)가 들어간 뒤 처음 하는 배포라면 `pm2 restart` 대신 위 "접속 경로와 바인딩 주소"의
`pm2 delete` → `pm2 start` 순서로 다시 등록한다.

## 콘텐츠 오픈 (일정)

일정은 `lib/launch.ts`에 있다(트리 12/19, 신년운세·도파민 1/9, 사이코패스·퇴사·연애 1/16, 밈·밸런스게임 2/6).
페이지는 빌드한 시각으로 열림을 판정하므로, **오픈일 0시(KST)가 지난 뒤** 다시 빌드하고 재시작한다.

```bash
cd /Users/junzzang/BACKUP/workspace/nuhoxy
npm run build && pm2 restart nuhoxy
curl -s -o /dev/null -w '%{http_code}\n' http://100.68.188.49:3013/t/dopamine   # 200이면 열림
```

- `.env.local`에 `LAUNCH_PREVIEW_AT`이 있으면 그 시각으로 판정한다. 운영에서는 반드시 비운다.
- 트리는 일정이 없어 배포하는 순간 열린다. 12/25 편지 공개는 서버 시각으로 판정하므로 재빌드가 필요 없다.
- 일정을 바꾸려면 `lib/launch.ts`의 날짜를 고쳐 커밋한다.

## 트리 편지 운영

- `TREE_REVEAL_AT`·`TREE_DELETE_AT`은 설정하지 않는다(검증용). 공개 판정은 서버 시계를 쓰므로
  운영 서버의 시간 자동 동기화를 켜 둔다.
- 명령은 저장소 폴더에서 실행한다(`.env.local`의 `DATA_DIR`을 읽는다).

```bash
npm run tree -- reports                # 신고되어 숨긴 편지 확인
npm run tree -- restore <편지 id>      # 문제없으면 다시 보이게
npm run tree -- remove <편지 id>       # 삭제
npm run tree -- remove-tree <트리 id>  # 삭제 요청을 받은 트리
npm run tree -- purge                  # 2027-01-31 이후 전체 삭제
```

2027-01-31 이후 첫 트리 요청에서도 자동 삭제되지만, 요청이 없을 수 있으므로 `purge`를 직접 실행하고
백업 파일(`/Users/junzzang/BACKUP/nuhoxy-data/`)도 지운다.

## 방문 집계 조회

```bash
npm run stats          # 최근 14일
npm run stats -- 30    # 최근 30일
```
