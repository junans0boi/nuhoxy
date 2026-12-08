/** 트리 편지 운영 도구 (D17, D21). 사용법은 인자 없이 실행하면 나온다. */
import { dbPath, openDb, transaction } from "../lib/server/db.ts";
import { treeTimes } from "../lib/server/tree-config.ts";
import {
  deleteLetter,
  deleteTree,
  ensureTreeSchema,
  listReportedLetters,
  purgeExpired,
  restoreLetter,
} from "../lib/server/tree-store.ts";

const USAGE = `사용: npm run tree -- <명령>
  reports                신고되어 숨긴 편지 목록(내용 포함)
  restore <편지 id>      신고를 처리하고 다시 보이게 한다
  remove <편지 id>       편지를 지운다(되돌릴 수 없음)
  remove-tree <트리 id>  트리와 편지를 모두 지운다(삭제 요청용, 되돌릴 수 없음)
  purge                  삭제 시각이 지났으면 모든 트리와 편지를 지운다`;

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

const [command, id] = process.argv.slice(2);
if (!command) fail(USAGE);
if (["restore", "remove", "remove-tree"].includes(command) && !id) fail(USAGE);

const db = openDb(dbPath());
ensureTreeSchema(db);
console.log(`DB: ${dbPath()}`);

switch (command) {
  case "reports": {
    const letters = listReportedLetters(db);
    if (letters.length === 0) console.log("처리할 신고가 없습니다.");
    for (const letter of letters) {
      console.log(`\n편지 ${letter.id} (트리 ${letter.treeId})`);
      console.log(`  신고 ${letter.reportedAt} / 작성 ${letter.createdAt}`);
      // 따옴표 형식으로 출력해 편지 속 제어 문자가 터미널에서 해석되지 않게 한다.
      console.log(`  닉네임 ${JSON.stringify(letter.nickname)}`);
      console.log(`  내용   ${JSON.stringify(letter.body)}`);
    }
    break;
  }
  case "restore":
    if (!restoreLetter(db, id)) fail("처리를 기다리는 신고가 없습니다.");
    console.log("다시 보이게 했습니다.");
    break;
  case "remove":
    if (!transaction(db, () => deleteLetter(db, id))) fail("그런 편지가 없습니다.");
    console.log("편지를 삭제했습니다.");
    break;
  case "remove-tree": {
    const removed = deleteTree(db, id);
    if (!removed) fail("그런 트리가 없습니다.");
    console.log(`트리와 편지 ${removed.letters}통을 삭제했습니다.`);
    break;
  }
  case "purge": {
    const times = treeTimes();
    const purged = purgeExpired(db, new Date(), times);
    if (!purged) {
      console.log(`아직 삭제 시각(${times.deleteAt.toISOString()}) 전입니다.`);
    } else {
      console.log(`트리 ${purged.trees}개, 편지 ${purged.letters}통을 삭제했습니다.`);
      console.log("편지가 담긴 백업 파일도 지워 주세요.");
    }
    break;
  }
  default:
    fail(USAGE);
}
