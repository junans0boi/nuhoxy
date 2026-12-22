/**
 * 다시 빌드할 때가 됐는지 본다. 사용: node scripts/due.ts <지금 도는 빌드의 BUILD_ID 파일>
 * 그 빌드 뒤에 공개 시각(publishAt)이 지난 콘텐츠가 있으면 이름을 적고 종료 코드 0, 없으면 3
 */
import { statSync } from "node:fs";
import { itemFiles, readItem } from "../lib/content/files.ts";
import { isPublished } from "../lib/content/publish.ts";

const built = statSync(process.argv[2]).mtimeMs;
const items = await Promise.all(itemFiles().map(readItem));
const due = items.filter((item) => isPublished(item, Date.now()) && !isPublished(item, built)).map(({ slug }) => slug);

console.log(due.length > 0 ? `새로 열 콘텐츠: ${due.join(", ")}` : "새로 열 콘텐츠가 없습니다.");
if (due.length === 0) process.exitCode = 3;
