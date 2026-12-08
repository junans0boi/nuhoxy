# 사람이 직접 할 일 (C6 포함)

- [ ] 도메인 구매(12/16 전후)와 DNS·HTTPS 연결
- [ ] 광고 수익의 소득 분류·사업자등록 상담(첫 수익 전)
- [ ] 겸업 조항 확인
- [ ] 애드센스 신청(1/11)과 지급 정보 입력
- [ ] 운영 서버 배포와 환경변수 설정
- [ ] 배포 때 PM2 앱을 다시 등록해 바인딩 주소 변경 적용, `lsof`로 확인(deploy/DEPLOY.md)
- [ ] nuhoxy.com DNS 연결 후 `deploy/nuhoxy.com.caddy` 적용, 카카오톡·인스타그램 링크 미리보기 확인
- [ ] 호스팅 요금 알림 설정, 필요하면 Tailscale ACL로 3013 접근을 OCI로 제한
- [ ] 인스타 인앱 브라우저(iOS·Android) 실기기 확인
- [ ] 애드센스에서 자동 광고 끄기(트리·진행 화면에 광고가 뜨지 않도록), 승인 후 public/ads.txt 추가

## 12/19 트리 오픈 순서

명령은 [deploy/DEPLOY.md](../deploy/DEPLOY.md)에 있다.

1. 로컬에서 화면·문구 확인: `/`, `/tree`, 트리 만들기 → 편지 쓰기 → 주인 화면, 정책 페이지 4개.
   공개 후 화면은 `.env.local`에 `TREE_REVEAL_AT`을 과거 시각으로 두고 개발 서버를 다시 켜서 본다.
2. 12/16 전후 `nuhoxy.com` 구매. 오픈 뒤 퍼진 트리 링크가 12/25까지 살아 있어야 하므로 오픈 전에 산다.
3. DNS: `nuhoxy.com`, `www` A 레코드 → OCI 공인 IP. OCI에서 80·443 열림 확인(3013은 열지 않는다).
4. M1 서버: `pm2 list`로 지금 떠 있는 것 확인 → `node -v`가 22.13 이상인지 확인.
5. M1 서버: `git pull` → `npm ci`(셸에 `NODE_ENV=production`을 두지 않는다. 빌드에 개발 의존성이 필요하다)
   → `.env.local` 작성(`IP_HASH_SECRET` 새로 생성, `NEXT_PUBLIC_SITE_URL`은 비우거나 실제 주소,
   `TREE_REVEAL_AT`·`TREE_DELETE_AT`·`LAUNCH_PREVIEW_AT`은 **비운다**) → `npm test` → `npm run build`.
6. M1 서버: `pm2 delete nuhoxy` → `pm2 start deploy/ecosystem.config.cjs` → `pm2 save` → `lsof`로 바인딩 확인.
   시간 자동 동기화가 켜져 있는지 확인(12/25 공개 판정이 서버 시계를 쓴다).
7. OCI: `deploy/*.caddy`를 `/etc/caddy/sites/`에 복사 → `caddy validate` → `systemctl reload caddy`.
8. 확인: `/`·`/tree` 200, `/t/dopamine`·`/fortune` 404, `robots.txt`·`sitemap.xml` 주소, `/tree/x`의
   Referrer·X-Robots 헤더. 휴대폰 LTE와 집 와이파이에서 트리를 하나씩 만들어 요청 제한이 따로 잡히는지 본다.
9. 실기기: 인스타·카카오톡 인앱 브라우저(iOS·Android)에서 트리 만들기, 링크 복사, 편지 쓰기, 링크 미리보기.
   만든 확인용 트리는 `npm run tree -- remove-tree <id>`로 지운다.
10. 데이터 백업 명령을 한 번 돌려 본다.
11. 12/19 오픈: 편지 링크 공유.

### 오픈 이후

- 12/25 00:00: 할 일 없음(서버 시각으로 열린다). 직후 주인 화면에서 편지가 보이는지 확인.
- 1/9, 1/16, 2/6 0시 이후: 서버에서 `npm run build && pm2 restart nuhoxy`(DEPLOY.md "콘텐츠 오픈").
- 1/11 애드센스 신청 시점에 열린 콘텐츠는 트리·신년운세·도파민 3개다.
- 1/31 이후: `npm run tree -- purge`, 편지가 담긴 백업 파일 삭제.
