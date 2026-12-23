const path = require("node:path");

// next start는 HOST 환경변수를 읽지 않고 기본이 0.0.0.0(모든 인터페이스)이다. 반드시 -H로 지정한다.
// 요청 제한이 Caddy가 덮어쓰는 X-Real-IP를 믿으므로, 같은 서버의 Caddy만 들어올 수 있게 127.0.0.1에만 연다.
// 값은 deploy/*.caddy의 reverse_proxy 주소, deploy/release.sh의 URL과 같아야 한다(tests/deploy.test.ts가 견준다).
const BIND = "127.0.0.1";
const PORT = "3013";

module.exports = {
  apps: [{
    name: "nuhoxy",
    cwd: path.resolve(__dirname, ".."),
    script: "node_modules/.bin/next",
    args: ["start", "-H", BIND],
    interpreter: "node",
    // 요청 제한을 프로세스 메모리에서 세므로 하나만 띄운다.
    exec_mode: "fork",
    instances: 1,
    // 켜자마자 죽으면 간격을 늘려 가며 다시 시도한다.
    exp_backoff_restart_delay: 1000,
    env: {
      NODE_ENV: "production",
      PORT,
      // deploy/release.sh가 빌드를 마친 뒤 여기로 옮긴다.
      NEXT_DIST_DIR: ".next-live",
      // 방문 집계 파일(metrics.db)의 폴더는 .env.local의 DATA_DIR(비우면 저장소의 data/)를 따른다.
    },
  }],
};
