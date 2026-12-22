#!/bin/bash
# 빌드하고 바꿔 끼운다. 어느 단계에서 실패해도 지금 도는 버전이 계속 돈다.
#
#   deploy/release.sh            빌드하고 바꾼다
#   deploy/release.sh --if-due   공개 시각이 지난 콘텐츠가 있을 때만 (매일 도는 예약용)
#   deploy/release.sh --back     바로 앞 버전으로 되돌린다. 다시 하면 돌아온다.
#
# 서버는 .next-live로 돈다. 바로 앞 버전은 .next-previous에 있다. git pull과 npm ci는 하지 않는다.
# 되돌린 뒤에는 .next-hold가 생겨 예약(--if-due)이 멈춘다. 되돌린 이유가 된 코드를 다시 내보내지 않기 위해서다.
# 사람이 deploy/release.sh로 새로 배포하면 풀린다.
set -euo pipefail
cd "$(dirname "$0")/.."

LIVE=.next-live
PREVIOUS=.next-previous
NEW=.next-new
OLD=.next-old
HOLD=.next-hold
URL="http://${NUHOXY_BIND:-100.68.188.49}:${NUHOXY_PORT:-3013}/"

say() { echo "$(date '+%F %T') $*"; }

# 두 개가 함께 돌지 않게 한다.
if [ -z "${NUHOXY_LOCKED:-}" ]; then
  NUHOXY_LOCKED=1 exec lockf -t 0 "${TMPDIR:-/tmp}/nuhoxy-release.lock" "$PWD/deploy/release.sh" "$@"
fi

# 다시 켜고 첫 화면이 열릴 때까지 최대 30초 기다린다.
restart() {
  pm2 startOrRestart deploy/ecosystem.config.cjs --update-env >/dev/null || return 1
  for _ in $(seq 30); do
    sleep 1
    if curl -fsS -m 5 -o /dev/null "$URL" 2>/dev/null; then return 0; fi
  done
  return 1
}

# 지금 버전과 앞 버전을 맞바꾼다.
exchange() {
  mv "$LIVE" "$OLD" && mv "$PREVIOUS" "$LIVE" && mv "$OLD" "$PREVIOUS"
}

# 새 버전이 열리기를 기다리다 끊긴 적이 있으면 OLD가 마지막으로 잘 돌던 버전이다.
recover() {
  if [ -d "$LIVE" ]; then
    if [ -d "$PREVIOUS" ]; then rm -rf "$LIVE"; else mv "$LIVE" "$PREVIOUS"; fi
  fi
  mv "$OLD" "$LIVE"
  echo failed >"$HOLD"
}

case "${1:-}" in
  "" | --back | --if-due) ;;
  *)
    sed -n '4,6s/^# *//p' "$0"
    exit 2
    ;;
esac

if [ -d "$OLD" ]; then
  say "앞의 배포가 중간에 끊겼습니다. 마지막으로 잘 돌던 버전을 다시 켭니다."
  recover
  restart || say "그 버전도 열리지 않습니다. pm2 logs nuhoxy를 보세요."
  if [ -n "${1:-}" ]; then say "그 밖에는 아무것도 하지 않았습니다. 필요하면 다시 실행하세요."; exit 1; fi
fi

case "${1:-}" in
  --back)
    if [ ! -d "$PREVIOUS" ]; then say "되돌릴 앞 버전이 없습니다."; exit 1; fi
    exchange
    if restart; then
      # 새 버전이 열리지 않아 멈춘 것(failed)은 되돌리기를 거듭해도 풀지 않는다.
      if [ "$(cat "$HOLD" 2>/dev/null)" = back ]; then
        rm "$HOLD"
        say "되돌리기 전 버전으로 돌아왔습니다. 예약 공개도 다시 돕니다."
      else
        [ -f "$HOLD" ] || echo back >"$HOLD"
        say "앞 버전으로 되돌렸습니다. deploy/release.sh로 새로 배포할 때까지 예약 공개를 멈춥니다."
      fi
      exit 0
    fi
    say "앞 버전이 열리지 않아 원래 버전을 다시 켭니다."
    exchange
    restart || say "원래 버전도 열리지 않습니다. pm2 logs nuhoxy를 보세요."
    exit 1
    ;;
  --if-due)
    if [ -f "$HOLD" ]; then say "되돌린 상태라 예약 공개를 건너뜁니다."; exit 0; fi
    if [ -f "$LIVE/BUILD_ID" ]; then
      code=0
      node --experimental-strip-types --no-warnings scripts/due.ts "$LIVE/BUILD_ID" || code=$?
      if [ "$code" -eq 3 ]; then exit 0; fi
      if [ "$code" -ne 0 ]; then say "콘텐츠를 읽지 못했습니다. 지금 버전이 계속 돕니다."; exit 1; fi
    fi
    ;;
esac

if ! grep -Eq '^NEXT_PUBLIC_SITE_URL=.+' .env.local; then
  say ".env.local에 NEXT_PUBLIC_SITE_URL이 없습니다. 공유 미리보기가 깨지므로 멈춥니다."
  exit 1
fi
if grep -Eq '^CONTENT_PREVIEW=.*1' .env.local; then
  say ".env.local의 CONTENT_PREVIEW가 켜져 있습니다. 승인 전 콘텐츠가 나가므로 멈춥니다."
  exit 1
fi

say "빌드를 시작합니다."
if ! npm run build; then
  say "빌드에 실패했습니다. 지금 버전이 계속 돕니다."
  exit 1
fi
rm -rf "$NEW"
rsync -a --exclude /cache --exclude /dev .next/ "$NEW/"

# 앞 버전은 새 버전이 열린 것을 확인한 뒤에 지운다.
if [ -d "$LIVE" ]; then mv "$LIVE" "$OLD"; fi
mv "$NEW" "$LIVE"
if restart; then
  if [ -d "$OLD" ]; then
    rm -rf "$PREVIOUS"
    mv "$OLD" "$PREVIOUS"
  fi
  rm -f "$HOLD"
  say "새 버전이 돕니다."
  exit 0
fi

if [ ! -d "$OLD" ]; then
  say "새 버전이 열리지 않습니다. 되돌릴 버전이 없습니다. pm2 logs nuhoxy를 보세요."
  exit 1
fi
say "새 버전이 열리지 않아 지금까지 돌던 버전을 다시 켭니다."
rm -rf "$LIVE"
mv "$OLD" "$LIVE"
echo failed >"$HOLD"
restart || say "돌던 버전도 열리지 않습니다. pm2 logs nuhoxy를 보세요."
exit 1
