# 배포

우분투 서버 한 대에서 앱과 Caddy가 함께 돈다. 앱은 PM2로 `127.0.0.1:3013`에서 돌고, Caddy가 도메인을 받아 같은 서버의 그 주소로 넘긴다. 같은 서버에 다른 서비스가 여럿 있으므로 nuhoxy의 파일만 건드린다.

지금 주소는 `nuhoxy.kro.kr`이다. `nuhoxy.com`은 아직 사지 않은 도메인이다.

자리 표시: `<서버>`는 평소 SSH로 접속하는 이름, `~/nuhoxy`는 서버에 받은 저장소(`/home/ubuntu/nuhoxy`), `<계정>`은 GitHub 계정이다.

명령 옆의 표시: **[해 봄]** 은 개발용 맥에서 돌려 본 것, **[안 해 봄]** 은 돌려 보지 않은 것이다. **[서버에서 해 봄]** 은 2026-12-23 우분투 서버로 처음 옮길 때 실제로 돌린 것이다.

## 준비물

- Ubuntu 24.04, Node 22.13 이상, PM2, Caddy(systemd로 돌고 `/etc/caddy/Caddyfile`이 `import sites/*.caddy`를 한다), sudo 되는 사용자 `ubuntu`. 사용자나 저장소 위치가 다르면 `deploy/nuhoxy-release.service`의 `User`, `WorkingDirectory`, `ExecStart`, `HOME`을 고친다.
- git, curl, rsync, sqlite3, flock. 없는 것은 `sudo apt install`로 깐다(flock은 `util-linux`). [확인할 것]
- 바깥에는 80과 443만 연다. 3013은 열지 않는다.
- 앱은 `127.0.0.1:3013`에만 열린다. 요청 제한이 Caddy가 덮어써 주는 `X-Real-IP`를 이용자 IP로 믿기 때문이다. 다른 주소로 열면 누구나 이 값을 꾸며 보낼 수 있다. 주소를 바꾸면 `ecosystem.config.cjs`, `release.sh`, `*.caddy`를 함께 고친다(테스트가 견준다).
- 앱 프로세스는 하나만 띄운다. 요청 제한을 프로세스 메모리에서 센다.
- 빌드하는 몇 분 동안 CPU를 거의 다 쓴다. 같은 서버의 다른 서비스가 잠깐 느려질 수 있다.

## 환경 변수

`.env.example`을 `.env.local`로 복사해 채운다. 꼭 필요한 것은 `NEXT_PUBLIC_SITE_URL=https://nuhoxy.kro.kr` 하나다. `CONTENT_PREVIEW`는 비운다. 모두 빌드할 때 정해지므로 바꾸면 다시 배포한다.

`IP_HASH_SECRET`, `LAUNCH_PREVIEW_AT`, `TREE_*`, `NOTION_*`은 이제 쓰지 않는다. 옛 `.env.local`을 가져왔다면 지운다.

## 처음 설치 [서버에서 해 봄]

서버에 접속해(`ssh <서버>`) 먼저 지금 상태를 본다.

```bash
node -v; pm2 -v; caddy version
command -v git curl rsync sqlite3 flock     # 다섯 줄이 나와야 한다
pm2 list                                    # 지금 도는 앱들. nuhoxy가 없어야 한다
ss -ltn | grep ':3013 ' || echo "3013 비어 있음"
systemctl is-active pm2-ubuntu              # active면 pm2 startup이 이미 되어 있다
```

`pm2-ubuntu`가 active가 아니면 `pm2 startup`을 돌려 나오는 `sudo ...` 한 줄을 그대로 친다. 재부팅 뒤 PM2 앱들이 저절로 켜지게 하는 것이다.

저장소를 받고 켠다.

```bash
git clone https://github.com/<계정>/nuhoxy.git ~/nuhoxy
cd ~/nuhoxy
cp .env.example .env.local
vim .env.local                    # 위의 "환경 변수"
chmod 600 .env.local
deploy/release.sh                 # npm ci → 콘텐츠 검사와 빌드 → .next-live로 옮기고 pm2로 켠다
ss -ltn | grep ':3013 '           # 127.0.0.1:3013이어야 한다. 0.0.0.0:3013이나 *:3013이면 안 된다
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:3013/   # 200
pm2 list                          # 원래 있던 앱들이 모두 online이고 nuhoxy가 더해졌는지
pm2 save                          # 재부팅 뒤 되살릴 목록을 지금 목록으로 바꾼다
```

`pm2 save`는 저장해 둔 목록을 지금 목록으로 덮어쓴다. 원래 있던 앱 중 꺼져 있는 것이 있으면 목록에서 빠지니, `pm2 list`를 먼저 본다.

`npm run build`와 `pm2 start`를 손으로 하지 않는다. PM2는 `.next-live`로 서버를 켜는데, 그 폴더는 `release.sh`가 빌드를 마친 뒤에 만든다.

그다음 아래의 "Caddy 바꾸기"와 "예약 공개"를 한다.

## Caddy 바꾸기 [서버에서 해 봄]

nuhoxy 사이트 파일 하나만 바꾼다. 다시 읽히기 전에 반드시 `validate`를 거치고, 실패하면 백업을 되돌린다. Caddy가 다시 읽는 데 실패해도 돌던 설정이 그대로 돌지만, 같은 서버의 다른 사이트도 이 Caddy를 쓰므로 조심한다.

```bash
cd ~/nuhoxy
SITE=/etc/caddy/sites/nuhoxy.kro.kr.caddy
BACKUP=~/nuhoxy.kro.kr.caddy.$(date +%F-%H%M)
sudo cp -a "$SITE" "$BACKUP"
diff "$SITE" deploy/nuhoxy.kro.kr.caddy     # reverse_proxy 주소와 주석만 달라야 한다
sudo cp deploy/nuhoxy.kro.kr.caddy "$SITE"
sudo caddy validate --config /etc/caddy/Caddyfile
```

`validate`가 실패하면 다시 읽히지 않고 되돌린다.

```bash
sudo cp -a "$BACKUP" "$SITE"
sudo caddy validate --config /etc/caddy/Caddyfile   # 원래대로 통과하는지
```

통과했으면 다시 읽힌다.

```bash
sudo systemctl reload caddy
systemctl is-active caddy
curl -s -o /dev/null -w '%{http_code}\n' https://nuhoxy.kro.kr/          # 200
journalctl -u caddy --since "5 min ago" --no-pager | tail -20
```

### 오류 기록 거르기

Caddy는 사이트에 `log`가 없어도 502 같은 오류를 주소와 함께 기록한다. 주소의 물음표 뒤에는 맞히기 코드가 있어, 거르지 않으면 개인정보처리방침과 어긋난다. 앱이 같은 서버에 있어도 앱이 꺼졌거나 다시 켜지는 동안 이 기록이 남으므로 여전히 필요하다.

먼저 이미 들어가 있는지 본다.

```bash
sudo grep -n 'request>uri' /etc/caddy/Caddyfile || echo "없음"
```

없으면 `deploy/log-filter.caddy`의 내용을 `/etc/caddy/Caddyfile` 맨 위 전역 옵션 `{ }` 안에 넣는다(`sites/`에 넣지 않는다). 이것은 공용 파일이라 같은 서버의 다른 사이트 기록에도 적용된다. 위와 같이 `sudo cp -a /etc/caddy/Caddyfile ~/Caddyfile.$(date +%F-%H%M)`로 백업하고, 고친 뒤 `validate`가 실패하면 되돌리고, 통과하면 `reload`한다.

확인하려면 `pm2 stop nuhoxy`로 앱을 잠깐 끄고 `https://nuhoxy.kro.kr/?p=test`를 연 뒤 `journalctl -u caddy --since "5 min ago" | grep -c p=test`가 0인지 본다. 끝나면 `pm2 start nuhoxy`.

## 예약 공개

공개 시각(`content/schedule.ts`와 콘텐츠 파일의 `publishAt`)은 빌드한 시각으로 판정한다. 그 시각이 지난 뒤 다시 빌드해야 열린다. `release.sh --if-due`는 지금 도는 빌드 뒤에 열 때가 된 콘텐츠가 있거나 홈 맨 위 고정이 바뀔 때만 빌드한다. 실패하면 돌던 버전이 계속 돈다. [해 봄]

콘텐츠의 공개 시각이 18시라 systemd 타이머가 매일 한국 시간 18:05에 돌린다(`deploy/nuhoxy-release.timer`). 시각을 한국 시간으로 적어 두어 서버의 시간대와 상관없다. 그 시각에 서버가 꺼져 있었으면 켜진 뒤 한 번 돈다. 새 콘텐츠를 `git pull`로 받는 일은 하지 않으므로, 공개일 전에 한 번 배포해 둔다. 받기만 하고 배포하지 않은 변경이 있으면 이때 함께 나간다.

설치는 한 번만 한다. [서버에서 해 봄. 첫 실행은 아직 기다리는 중]

```bash
cd ~/nuhoxy
grep -E '^(User|WorkingDirectory|ExecStart)=' deploy/nuhoxy-release.service   # 이 서버의 사용자와 경로인지
sudo cp deploy/nuhoxy-release.service deploy/nuhoxy-release.timer /etc/systemd/system/
sudo systemd-analyze verify /etc/systemd/system/nuhoxy-release.timer         # 아무것도 안 나오면 통과
systemd-analyze calendar '*-*-* 18:05:00 Asia/Seoul'                         # 다음 실행이 한국 18:05인지
sudo systemctl daemon-reload
sudo systemctl enable --now nuhoxy-release.timer
systemctl list-timers nuhoxy-release.timer                                   # NEXT가 다음 18:05(한국)
sudo systemctl start nuhoxy-release.service    # 바로 한 번 돌려 보기. 빌드하면 몇 분 걸리고 끝날 때까지 기다린다
journalctl -u nuhoxy-release -n 30 --no-pager
```

끄려면 `sudo systemctl disable --now nuhoxy-release.timer`. 저장소의 두 파일이 바뀌면 다시 복사하고 `sudo systemctl daemon-reload`.

실패해도 알림은 오지 않으므로 공개일 저녁에 직접 열어 보고 `journalctl -u nuhoxy-release`를 본다.

## 배포

```bash
cd ~/nuhoxy
git pull --ff-only origin main
deploy/release.sh      # [해 봄: 흉내 낸 pm2와 npm으로]
```

`release.sh`는 `package-lock.json`이 마지막으로 깐 것과 다르면 `npm ci`를 하고, 콘텐츠 검사와 빌드를 하고, 성공했을 때만 결과를 `.next-live`로 옮겨 `pm2 reload`한다. 새 버전이 30초 안에 열리지 않으면 돌던 버전을 다시 켠다. 빌드하는 동안에도 서버는 계속 돈다. 중간에 끊겼으면 같은 명령을 다시 돌린다. 앞의 일을 마저 끝내고 시작한다. 그대로 두면 다음 예약이 돌 때 마저 끝낸다.

`npm ci`는 도는 서버가 쓰는 `node_modules`를 지우고 새로 깐다. 실패하면 서버가 다시 켜질 때 열리지 않을 수 있으니, 성공할 때까지 `deploy/release.sh`를 다시 돌린다.

예약 타이머가 돌고 있을 때 돌리면 "다른 배포가 돌고 있어 멈춥니다"가 나온다. 끝난 뒤 다시 돌린다.

## 확인

```bash
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:3013/     # 200
curl -s https://nuhoxy.kro.kr/robots.txt                            # Sitemap 주소가 nuhoxy.kro.kr
npm run stats                                                       # 들어가 본 만큼 늘었는지
```

휴대폰으로 카카오톡에 링크를 보내 미리보기를 본다. 예전 그림이 남으면 카카오 개발자 도구의 공유 디버거에서 캐시를 지운다.

## 되돌리기

```bash
deploy/release.sh --back      # [해 봄: 흉내 낸 pm2로] 바로 앞 빌드로. 다시 하면 돌아온다
```

되돌린 뒤에는 예약 공개가 멈춘다. 멈추지 않으면 공개일 18:05에 방금 되돌린 코드가 다시 나간다. `deploy/release.sh`로 새로 배포하거나 `--back`을 한 번 더 하면 풀린다. 새 버전이 열리지 않아 저절로 되돌아간 때도 멈추고, 이때는 새로 배포해야만 풀린다.

`--back`은 빌드만 바꾸고 `node_modules`는 그대로 둔다. `package-lock.json`이 바뀐 배포를 되돌릴 때는 아래처럼 커밋으로 간다.

앞 빌드가 없거나 더 예전으로 가려면 `git checkout <커밋> && deploy/release.sh`. 고친 뒤에는 `git checkout main`으로 돌아온다. 집계 파일은 그대로 둔다.

우분투로 옮기기 전의 커밋에 든 `release.sh`는 맥용이라 그대로는 돌지 않는다. 그런 커밋으로 갈 때는 `npm ci` 뒤에 `NUHOXY_LOCKED=1 NUHOXY_BIND=127.0.0.1 deploy/release.sh`로 돌린다(잠금을 건너뛰고 127.0.0.1에 연다). [안 해 봄]

## 백업

방문 집계와 의견은 `data/metrics.db`(`.env.local`의 `DATA_DIR`을 정했으면 그 폴더)에 쌓인다. `cp`로 복사하면 최근 내용이 빠질 수 있어 아래처럼 한다. [맥에서 해 봄, 서버에서는 안 해 봄]

```bash
command -v sqlite3 || sudo apt install sqlite3
mkdir -p ~/nuhoxy-backup
sqlite3 ~/nuhoxy/data/metrics.db ".backup '$HOME/nuhoxy-backup/metrics-$(date +%F).db'"
cp ~/nuhoxy/.env.local ~/nuhoxy-backup/env-$(date +%F)
```

서버가 통째로 사라질 때를 대비하려면 `~/nuhoxy-backup`을 서버 밖으로도 옮겨 둔다.

## 로그 보기

```bash
pm2 logs nuhoxy --lines 100                       # 앱
journalctl -u nuhoxy-release -n 50 --no-pager     # 예약 공개
journalctl -u caddy --since today --no-pager      # Caddy
```

PM2 기록은 `~/.pm2/logs`에 쌓이기만 한다. 같은 서버의 다른 앱이 `pm2-logrotate`를 쓰고 있으면 nuhoxy에도 함께 적용된다(`pm2 ls`의 모듈 목록). [확인할 것]

## 이전 서버(M1 맥) 정리 [안 해 봄]

전에는 집의 M1 맥에서 앱을 돌리고 이 서버의 Caddy가 Tailscale로 넘겼다. Caddy를 바꾼 뒤로는 맥에 아무것도 닿지 않는다. 맥을 다시 켜면 아래를 한다.

- 맥의 nuhoxy를 끈다: `pm2 delete nuhoxy && pm2 save`. 예약 작업을 등록했었다면 `launchctl bootout gui/$(id -u)/kr.nuhoxy.release`로 끄고 `~/Library/LaunchAgents/kr.nuhoxy.release.plist`를 지운다.
- 맥의 `data/metrics.db`(방문 집계)를 옮길지는 사람이 정한다. 옮기려면 맥에서 위의 "백업"처럼 `.backup`으로 뜬 파일을 서버로 보내고, 서버에서 `pm2 stop nuhoxy` 뒤 `~/nuhoxy/data/metrics.db`로 두고(`-wal`, `-shm`이 있으면 지운다) `pm2 start nuhoxy`.
- 맥의 `data/nuhoxy.db`는 이전 버전의 것으로, 이용자가 쓴 편지와 IP 해시가 남아 있을 수 있다. 서버로 옮기지 않는다. 무엇이 있는지는 `sqlite3 data/nuhoxy.db .tables`와 `sqlite3 data/nuhoxy.db "SELECT count(*), min(created_at), max(created_at) FROM tree_letters"`로 본다.

이전 버전은 편지를 2027-01-31에 지운다고 안내했는데, 이제 저절로 지워지지 않는다. 그날까지 맥의 `data/nuhoxy.db*`와 그 백업(`nuhoxy-날짜.db`, `nuhoxy-v1.db` 등)을 함께 지운다. 되돌릴 수 없다. `rm -i`로 하나씩 이름을 보고 지운다. 방문 집계 백업은 `metrics-`로 시작해 여기에 걸리지 않는다. Time Machine이나 다른 곳에 복사한 것이 있으면 그것도 지운다.

## nuhoxy.com을 산 뒤 [안 해 봄]

1. DNS에서 `nuhoxy.com`과 `www`의 A 레코드를 이 서버의 공인 IP로 둔다.
2. `sudo cp ~/nuhoxy/deploy/nuhoxy.com.caddy /etc/caddy/sites/`로 넣고 위의 "Caddy 바꾸기"처럼 `validate`를 거쳐 `reload`한다. 실패하면 그 파일을 지운다.
3. `.env.local`의 `NEXT_PUBLIC_SITE_URL`을 `https://nuhoxy.com`으로 바꾸고 `deploy/release.sh`.
4. 카카오 앱 설정에 새 도메인을 더한다.

## 방문 집계

```bash
npm run stats      # [해 봄] 최근 14일 날짜별 접속자, 최근 7일과 전체를 콘텐츠별로
```

## 의견 보기

방문자가 `/feedback`에서 남긴 의견은 같은 `data/metrics.db`의 `feedback` 표에 쌓인다(종류, 테스트, 글, 한국 시각만. IP와 이름은 없다).

```bash
cd ~/nuhoxy && npm run feedback                        # 최근 50개(최근 것부터)와 종류별 개수
cd ~/nuhoxy && npm run feedback -- --since 2026-12-20  # 그날(한국 날짜)부터만
```

지워 달라는 메일이 오면 날짜와 글의 일부로 찾아 지운다. 되돌릴 수 없으니 먼저 위 "백업"을 뜬다.

```bash
sqlite3 ~/nuhoxy/data/metrics.db "SELECT id, created_at, substr(body, 1, 40) FROM feedback WHERE created_at LIKE '2026-12-23%'"
sqlite3 ~/nuhoxy/data/metrics.db "DELETE FROM feedback WHERE id = <번호>"
```
