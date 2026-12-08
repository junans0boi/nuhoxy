/** tree-concurrency 테스트의 자식 프로세스: 편지를 25번 시도하고 성공한 수를 출력한다. */
import { openDb } from "../lib/server/db.ts";
import { setup } from "./tree-helpers.ts";

const [file, treeId, writer, startAt, sharedIp] = process.argv.slice(2);
const t = setup(openDb(file));
await new Promise((resolve) => setTimeout(resolve, Number(startAt) - Date.now()));

let saved = 0;
for (let i = 0; i < 25; i++) {
  const result = await t.writeLetter(treeId, {}, { ip: sharedIp || `10.0.${writer}.${i}` });
  if (result.status === 201) saved++;
  else if (result.status !== 409 && result.status !== 429) throw new Error(result.text);
}
process.stdout.write(String(saved));
