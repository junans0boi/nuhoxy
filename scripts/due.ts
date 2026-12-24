/**
 * 다시 빌드할 때가 됐는지 본다. 사용: node scripts/due.ts <지금 도는 빌드의 BUILD_ID 파일>
 * 그 빌드 뒤에 공개 시각이 지났거나 홈의 잠금이 풀린 콘텐츠가 있거나 홈 맨 위 고정(content/schedule.ts)이 바뀌었으면 종료 코드 0, 없으면 3
 */
import { statSync } from "node:fs";
import { itemFiles, readItem } from "../lib/content/files.ts";
import { isListed, isPublished } from "../lib/content/publish.ts";
import { pinnedSlug } from "../lib/home/board.ts";

const built = statSync(process.argv[2]).mtimeMs;
const items = await Promise.all(itemFiles().map(readItem));
const now = Date.now();
const due = items.filter((item) => [isPublished, isListed].some((open) => open(item, now) && !open(item, built))).map(({ slug }) => slug);

// 홈은 빌드할 때 그려지므로 고정 기간의 시작과 끝에도 다시 빌드해야 맨 위 칸이 바뀐다.
const [pin, pinBefore] = [pinnedSlug(Date.now()), pinnedSlug(built)];

console.log(due.length > 0 ? `새로 열 콘텐츠: ${due.join(", ")}` : "새로 열 콘텐츠가 없습니다.");
if (pin !== pinBefore) console.log(`홈 맨 위 고정이 바뀝니다: ${pinBefore ?? "없음"} → ${pin ?? "없음"}`);
if (due.length === 0 && pin === pinBefore) process.exitCode = 3;
