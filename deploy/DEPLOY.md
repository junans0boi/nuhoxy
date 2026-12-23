# 배포

M1 Mac에서 PM2로 앱을 돌리고, OCI 서버의 Caddy가 도메인을 받아 Tailscale로 넘긴다.

지금 주소는 `nuhoxy.kro.kr`이다. `nuhoxy.com`은 아직 사지 않은 도메인이다.

명령 옆의 표시: **[해 봄]** 은 개발용 맥에서 돌려 본 것(서버 켜기는 PM2 대신 시험용 스크립트로), **[안 해 봄]** 은 운영 서버에서 처음 돌리게 되는 것이다.

## 준비물

- M1: Node 22.13 이상, PM2, Tailscale(`100.68.188.49`). 저장소는 `/Users/junzzang/BACKUP/workspace/nuhoxy`
- OCI: Caddy. 80과 443만 열고 3013은 열지 않는다.
- 앱은 Tailscale 주소의 3013에만 열린다. 요청 제한이 Caddy가 적어 주는 `X-Real-IP`를 믿기 때문이다. 주소가 바뀌면 `ecosystem.config.cjs`, `release.sh`, `*.caddy`를 함께 고친다(테스트가 견준다).
- 앱 프로세스는 하나만 띄운다. 요청 제한을 프로세스 메모리에서 센다.

## 환경 변수

`.env.example`을 `.env.local`로 복사해 채운다. 꼭 필요한 것은 `NEXT_PUBLIC_SITE_URL=https://nuhoxy.kro.kr` 하나다. `CONTENT_PREVIEW`는 비운다. 모두 빌드할 때 정해지므로 바꾸면 다시 배포한다.

`IP_HASH_SECRET`, `LAUNCH_PREVIEW_AT`, `TREE_*`, `NOTION_*`은 이제 쓰지 않는다. 남아 있으면 지운다.

## 백업

방문 집계는 `data/metrics.db`에 쌓인다. `cp`로 복사하면 최근 내용이 빠질 수 있어 아래처럼 한다. [해 봄]

```bash
mkdir -p /Users/junzzang/BACKUP/nuhoxy-data
cd /Users/junzzang/BACKUP/workspace/nuhoxy
sqlite3 data/metrics.db ".backup '/Users/junzzang/BACKUP/nuhoxy-data/metrics-$(date +%F).db'"
```

## 처음 한 번: 이전 버전에서 넘어오기 [안 해 봄]

이전 버전을 끄고 바꾸므로 몇 분 멈춘다. 설치나 빌드가 실패하면 고치거나 아래 "실패하면"을 할 때까지 사이트가 꺼져 있으니, 사람이 적은 시간에 한다.

```bash
cd /Users/junzzang/BACKUP/workspace/nuhoxy
pm2 list; node -v; git status --short
git rev-parse HEAD                # 지금 도는 이전 버전. 적어 둔다
mkdir -p /Users/junzzang/BACKUP/nuhoxy-data
[ -f data/nuhoxy.db ] && sqlite3 data/nuhoxy.db ".backup '/Users/junzzang/BACKUP/nuhoxy-data/nuhoxy-v1.db'"
cp .env.local /Users/junzzang/BACKUP/nuhoxy-data/env-v1
pm2 delete nuhoxy                 # 켜는 방법이 바뀌어 다시 등록한다
git pull --ff-only origin main
npm ci
vim .env.local                    # 위의 "환경 변수"
deploy/release.sh
pm2 save
lsof -nP -iTCP:3013 -sTCP:LISTEN  # 100.68.188.49:3013이어야 한다. *:3013이면 안 된다
```

그다음 아래의 Caddy 설정을 적용한다.

실패하면 이전 버전으로 돌아간다. 이전 버전에는 `release.sh`가 없어 손으로 켠다.

```bash
pm2 delete nuhoxy                 # 등록된 것이 없다고 나와도 괜찮다
git checkout <적어 둔 커밋>
cp /Users/junzzang/BACKUP/nuhoxy-data/env-v1 .env.local
npm ci && npm run build && pm2 start deploy/ecosystem.config.cjs && pm2 save
```

다시 시도할 때는 이전 버전이 돌고 있고 `.env.local`도 옛것이므로 다시 바꾼다.

```bash
git checkout main
pm2 delete nuhoxy
git pull --ff-only origin main
npm ci
vim .env.local
deploy/release.sh && pm2 save
```

새 버전은 이전 버전의 데이터 파일을 건드리지 않으므로 편지는 그대로다.

### 이전 버전의 데이터 정리

`data/nuhoxy.db`에는 이용자가 쓴 편지와 IP 해시가 남아 있을 수 있다. 새 버전은 이 파일을 열지도 지우지도 않는다. 먼저 백업하고, 무엇이 있는지 본 뒤 사람이 정리한다. [해 봄: 이전 버전의 표를 만든 시험용 파일로]

```bash
sqlite3 data/nuhoxy.db .tables
sqlite3 data/nuhoxy.db "SELECT count(*), min(created_at), max(created_at) FROM tree_letters"
```

이전 안내서대로 만든 백업(`nuhoxy-날짜.db`)에도 같은 내용이 들어 있다. 어디에 몇 개 있는지 먼저 본다.

```bash
ls -l data/nuhoxy.db* /Users/junzzang/BACKUP/nuhoxy-data/nuhoxy-*.db
```

IP 해시만 먼저 지우려면(편지는 남는다) 원본과 위에 나온 백업마다 파일 이름을 바꿔 한 번씩 한다:

```bash
sqlite3 data/nuhoxy.db "DROP TABLE IF EXISTS rate_limits; UPDATE tree_letters SET ip_hash = ''; VACUUM;"
```

이전 버전은 편지를 2027-01-31에 지운다고 안내했는데, 이제 저절로 지워지지 않는다. 그날까지 파일과 백업을 함께 지운다. 되돌릴 수 없다. `-i`가 하나씩 물어보니 이름을 보고 답한다. 방문 집계 백업은 `metrics-`로 시작해 여기에 걸리지 않는다.

```bash
rm -i data/nuhoxy.db* /Users/junzzang/BACKUP/nuhoxy-data/nuhoxy-*.db
```

Time Machine이나 다른 곳에 복사한 것이 있으면 그것도 지운다.

## 배포

```bash
cd /Users/junzzang/BACKUP/workspace/nuhoxy
git pull --ff-only origin main
npm ci                 # package-lock.json이 바뀌었을 때만
deploy/release.sh      # [해 봄]
```

`release.sh`는 콘텐츠 검사와 빌드를 하고, 성공했을 때만 결과를 `.next-live`로 옮겨 서버를 다시 켠다. 새 버전이 30초 안에 열리지 않으면 돌던 버전을 다시 켠다. 빌드하는 동안에도 서버는 계속 돈다. 중간에 끊겼으면 같은 명령을 다시 돌린다. 앞의 일을 마저 끝내고 시작한다. 그대로 두면 다음 예약이 돌 때 마저 끝낸다.

`npm ci`는 도는 서버가 쓰는 `node_modules`를 지우고 새로 깐다. 실패한 채로 두면 서버가 다시 켜질 때 열리지 않을 수 있으니, 성공할 때까지 다시 하고 바로 배포한다.

## 확인

```bash
curl -s -o /dev/null -w '%{http_code}\n' http://100.68.188.49:3013/     # 200
curl -s https://nuhoxy.kro.kr/robots.txt                                # Sitemap 주소가 nuhoxy.kro.kr
npm run stats                                                           # 들어가 본 만큼 늘었는지
```

휴대폰으로 카카오톡에 링크를 보내 미리보기를 본다. 예전 그림이 남으면 카카오 개발자 도구의 공유 디버거에서 캐시를 지운다.

## 되돌리기

```bash
deploy/release.sh --back      # [해 봄] 바로 앞 빌드로. 다시 하면 돌아온다
```

되돌린 뒤에는 예약 공개가 멈춘다. 멈추지 않으면 공개일 18:05에 방금 되돌린 코드가 다시 나간다. `deploy/release.sh`로 새로 배포하거나 `--back`을 한 번 더 하면 풀린다. 새 버전이 열리지 않아 저절로 되돌아간 때도 멈추고, 이때는 새로 배포해야만 풀린다.

`--back`은 빌드만 바꾸고 `node_modules`는 그대로 둔다. `package-lock.json`이 바뀐 배포를 되돌릴 때는 아래처럼 커밋으로 간다.

앞 빌드가 없거나 더 예전으로 가려면 `git checkout <커밋> && npm ci && deploy/release.sh`. 고친 뒤에는 `git checkout main`으로 돌아온다. 집계 파일은 그대로 둔다.

## 예약 공개

공개 시각(`content/schedule.ts`와 콘텐츠 파일의 `publishAt`)은 빌드한 시각으로 판정한다. 그 시각이 지난 뒤 다시 빌드해야 열린다. `release.sh --if-due`는 지금 도는 빌드 뒤에 열 때가 된 콘텐츠가 있거나 홈 맨 위 고정이 바뀔 때만 빌드한다. 실패하면 돌던 버전이 계속 돈다. [해 봄]

콘텐츠의 공개 시각이 18시라 매일 18:05에 돌게 해 두었다. 맥의 시간대가 서울이어야 한다. 새 콘텐츠를 `git pull`로 받는 일은 하지 않으므로, 공개일 전에 한 번 배포해 둔다. 받기만 하고 배포하지 않은 변경이 있으면 이때 함께 나간다.

등록은 한 번만 한다. [파일 문법만 확인, 등록은 안 해 봄]

```bash
cp deploy/kr.nuhoxy.release.plist ~/Library/LaunchAgents/
launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/kr.nuhoxy.release.plist
launchctl kickstart gui/$(id -u)/kr.nuhoxy.release       # 바로 한 번 돌려 보기
tail /Users/junzzang/BACKUP/nuhoxy-data/release.log
launchctl bootout gui/$(id -u)/kr.nuhoxy.release         # 끄기
```

`node`와 `pm2`가 `/opt/homebrew/bin`이나 `/usr/local/bin`에 없으면 plist의 `PATH`를 고친다(`which node pm2`). 실패해도 알림은 오지 않으므로 공개일 저녁에 직접 열어 본다.

## Caddy (OCI에서) [안 해 봄. Caddy로 문법 검사를 하지 못했다]

먼저 M1에서 파일을 보낸다. `<OCI>`는 평소 접속하는 이름이다.

```bash
scp deploy/nuhoxy.kro.kr.caddy deploy/log-filter.caddy <OCI>:~/
```

OCI에서 지금 설정을 백업하고 바꾼다. `validate`가 실패하면 다시 읽히지 말고 백업을 되돌린다.

```bash
sudo cp -a /etc/caddy ~/caddy-$(date +%F)
sudo cp ~/nuhoxy.kro.kr.caddy /etc/caddy/sites/      # Caddyfile에 import /etc/caddy/sites/*.caddy가 있어야 한다
sudo vim /etc/caddy/Caddyfile                      # log-filter.caddy의 내용을 맨 위 전역 옵션 { } 안에 넣는다
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl reload caddy
```

`log-filter.caddy`는 `sites/`에 넣지 않는다. 이것을 빼먹으면 오류 기록에 맞히기 코드가 남아 개인정보처리방침과 어긋난다. 확인하려면 앱을 잠깐 끄고 `https://nuhoxy.kro.kr/?p=test`를 연 뒤 `journalctl -u caddy`에 `p=test`가 없는지 본다.

## nuhoxy.com을 산 뒤 [안 해 봄]

1. DNS에서 `nuhoxy.com`과 `www`의 A 레코드를 OCI 공인 IP로 둔다.
2. `nuhoxy.com.caddy`를 `/etc/caddy/sites/`에 넣고 위처럼 검사하고 다시 읽힌다.
3. `.env.local`의 `NEXT_PUBLIC_SITE_URL`을 `https://nuhoxy.com`으로 바꾸고 `deploy/release.sh`.
4. 카카오 앱 설정에 새 도메인을 더한다.

## 방문 집계

```bash
npm run stats      # [해 봄] 최근 14일 날짜별 접속자, 최근 7일과 전체를 콘텐츠별로
```
