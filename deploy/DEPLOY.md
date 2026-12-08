# Nuhoxy 배포 가이드

M1 Mac을 운영 서버로 사용하며, Caddy가 도메인 프록시를 담당한다.

## 요구 사항
- Node 22.13 이상 (`node -v`로 확인. DB는 내장 `node:sqlite`)

## 포트
- `3013` — nuhoxy Next.js 서버
- `3012` — ai-company-chat (참고용)

## 도메인
- `nuhoxy.kro.kr`
- `너혹시.kro.kr` (punycode: `xn--ok0b94fmjf42c.kro.kr`)
- `nuhoxy.com`은 구매 후 Caddy 설정에 추가한다. 앱의 기본 주소(`NEXT_PUBLIC_SITE_URL`)도 이 값이므로,
  다른 주소로 열면 `.env.local`에 지정하고 다시 빌드한다.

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

## Caddy 설정 적용 (OCI 서버에서)

OCI는 Caddy reverse proxy만 담당한다. 앱은 M1(Tailscale: 100.68.188.49)에서 실행된다.

```bash
# OCI SSH 접속 후
sudo cp /path/to/nuhoxy.kro.kr.caddy /etc/caddy/sites/
# Caddyfile에 import 라인이 없으면 추가:
# import /etc/caddy/sites/*.caddy
sudo systemctl reload caddy
```

> `reverse_proxy 100.68.188.49:3013` — M1 Tailscale 주소:nuhoxy 포트

요청 제한은 Caddy가 덮어쓰는 `X-Real-IP`를 믿는다. 3013 포트에 Caddy를 거치지 않고
접근할 수 있으면 이 값을 위조할 수 있으므로, 외부에는 3013을 열지 않는다.

## 업데이트 배포

```bash
cd /Users/junzzang/BACKUP/workspace/nuhoxy
git pull --ff-only origin main
npm ci
npm run build
pm2 restart nuhoxy
```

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
