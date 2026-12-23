#!/bin/bash
# 빌드하고 바꿔 끼운다. 어느 단계에서 실패해도 지금 도는 버전이 계속 돈다.
#
#   deploy/release.sh            빌드하고 바꾼다
#   deploy/release.sh --if-due   공개 시각이 지난 콘텐츠가 있거나 홈 맨 위 고정이 바뀌었을 때만 (매일 도는 예약용)
#   deploy/release.sh --back     바로 앞 버전으로 되돌린다. 다시 하면 돌아온다.
#
# 서버는 .next-live로 돈다. 바로 앞 버전은 .next-previous에 있다. git pull과 npm ci는 하지 않는다.
# 되돌렸거나 새 버전이 열리지 않았으면 .next-hold에 그 문제의 빌드 번호를 적고 예약(--if-due)을 멈춘다.
# 받아 둔 코드가 그 빌드의 것이라, 예약이 돌면 다시 나가기 때문이다. 사람이 새로 배포하면 풀린다.
#
# 언제 끊겨도 다음 실행이 마저 끝낸다: .next-old가 있으면 배포가, .next-swap이 있으면 되돌리기가 끊긴 것이다.
set -euo pipefail
cd "$(dirname "$0")/.."

LIVE=.next-live
PREVIOUS=.next-previous
NEW=.next-new
OLD=.next-old
SWAP=.next-swap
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

build_id() { cat "$1/BUILD_ID" 2>/dev/null || true; }

# 문제의 버전을 다시 쓰기로 했으면(되돌리기를 되돌렸으면) 예약을 푼다.
release_hold() {
  if [ -f "$HOLD" ] && [ -n "$(build_id "$LIVE")" ] && [ "$(cat "$HOLD")" = "$(build_id "$LIVE")" ]; then rm "$HOLD"; fi
}

# LIVE로 옮겨 둔 앞 버전을 켠다. SWAP은 되돌리기 전까지 돌던 버전이다.
finish_back() {
  if restart; then
    mv "$SWAP" "$PREVIOUS"
    release_hold
    if [ -f "$HOLD" ]; then
      say "앞 버전으로 바꿨습니다. deploy/release.sh로 새로 배포할 때까지 예약 공개를 멈춥니다."
    else
      say "되돌리기 전 버전으로 돌아왔습니다. 예약 공개도 다시 돕니다."
    fi
    return 0
  fi
  say "앞 버전이 열리지 않아 원래 버전을 다시 켭니다."
  mv "$LIVE" "$PREVIOUS"
  mv "$SWAP" "$LIVE"
  release_hold
  restart || say "원래 버전도 열리지 않습니다. pm2 logs nuhoxy를 보세요."
  return 1
}

# LIVE로 옮겨 둔 새 버전을 켠다. OLD는 지금까지 돌던 버전이고, 처음 배포면 없다.
finish_release() {
  if restart; then
    rm -f "$HOLD"
    if [ -d "$OLD" ]; then
      rm -rf "$PREVIOUS"
      mv "$OLD" "$PREVIOUS"
    fi
    say "새 버전이 돕니다."
    return 0
  fi
  if [ ! -d "$OLD" ]; then
    say "새 버전이 열리지 않습니다. 되돌릴 버전이 없습니다. pm2 logs nuhoxy를 보세요."
    return 1
  fi
  say "새 버전이 열리지 않아 지금까지 돌던 버전을 다시 켭니다. 새로 배포할 때까지 예약 공개를 멈춥니다."
  build_id "$LIVE" >"$HOLD"
  rm -rf "$LIVE"
  mv "$OLD" "$LIVE"
  restart || say "돌던 버전도 열리지 않습니다. pm2 logs nuhoxy를 보세요."
  return 1
}

case "${1:-}" in
  "" | --back | --if-due) ;;
  *)
    sed -n '4,6s/^# *//p' "$0"
    exit 2
    ;;
esac

# 앞의 실행이 끊겼으면 먼저 마저 끝낸다.
if [ -d "$SWAP" ] && [ ! -d "$LIVE" ]; then mv "$PREVIOUS" "$LIVE"; fi
if [ -d "$OLD" ] && [ ! -d "$LIVE" ]; then
  say "앞의 배포가 중간에 끊겨 돌던 버전을 제자리에 둡니다."
  mv "$OLD" "$LIVE"
  restart || say "돌던 버전이 열리지 않습니다. pm2 logs nuhoxy를 보세요."
fi
if [ -d "$SWAP" ]; then
  say "앞의 되돌리기가 중간에 끊겨 마저 합니다."
  code=0
  finish_back || code=$?
  if [ "${1:-}" = --back ]; then exit "$code"; fi
elif [ -d "$OLD" ]; then
  say "앞의 배포가 중간에 끊겨 마저 합니다."
  if ! finish_release && [ -n "${1:-}" ]; then exit 1; fi
fi
release_hold

case "${1:-}" in
  --back)
    if [ ! -d "$PREVIOUS" ]; then say "되돌릴 앞 버전이 없습니다."; exit 1; fi
    # 폴더를 옮기기 전에 적어야 바로 끊겨도 예약이 멈춰 있다.
    [ -f "$HOLD" ] || build_id "$LIVE" >"$HOLD"
    mv "$LIVE" "$SWAP"
    mv "$PREVIOUS" "$LIVE"
    code=0
    finish_back || code=$?
    exit "$code"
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
code=0
finish_release || code=$?
exit "$code"
