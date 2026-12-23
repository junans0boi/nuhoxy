/**
 * 콘텐츠 검사. 사용: npm run content:check [-- <slug> ...]
 * 이름을 주면 그 콘텐츠만 본다. 공개 순서(content/schedule.ts)와 홈 알림판(content/banners.ts)은 늘 본다. 오류가 있으면 종료 코드 1이라 빌드(prebuild)도 멈춘다.
 */
import { BANNERS } from "../content/banners.ts";
import { checkBanners, checkItem, checkSchedule, type Report } from "../lib/content/check.ts";
import { appRoutes, itemFiles, readItem } from "../lib/content/files.ts";
import { isPreview } from "../lib/content/publish.ts";

const wanted = process.argv.slice(2);
const files = itemFiles().filter((file) => wanted.length === 0 || wanted.includes(file.replace(/\.ts$/, "")));
const missing = wanted.filter((slug) => !files.includes(`${slug}.ts`));

let failed = missing.length;
for (const slug of missing) console.error(`오류 ${slug}: content/items/${slug}.ts가 없습니다`);

for (const file of files) {
  const slug = file.replace(/\.ts$/, "");
  let report: Report;
  try {
    report = checkItem(await readItem(file));
  } catch (error) {
    // 칸이 통째로 빠지면 검사 도중에도 예외가 난다.
    report = { errors: [`읽지 못했습니다: ${error instanceof Error ? error.message : error}`], warnings: [] };
  }
  const { errors, warnings, shares } = report;
  console.log(`${errors.length > 0 ? "실패" : "통과"} ${slug}`);
  if (shares) {
    const rows = Object.entries(shares).map(([key, share]) => `${key} ${(share * 100).toFixed(1)}%`);
    console.log(`  무작위 응답 분포: ${rows.join(", ")}`);
  }
  for (const message of warnings) console.warn(`  경고 ${slug}: ${message}`);
  for (const message of errors) console.error(`  오류 ${slug}: ${message}`);
  if (errors.length > 0) failed++;
}

// 읽지 못한 파일은 위에서 이미 오류로 알렸다. 여기서는 이름만 있으면 된다.
const all = await Promise.all(
  itemFiles().map((file) => readItem(file).catch(() => ({ slug: file.replace(/\.ts$/, ""), publishAt: undefined }))),
);
const schedule = checkSchedule(all);
console.log(`${schedule.errors.length > 0 ? "실패" : "통과"} 공개 순서(content/schedule.ts)`);
for (const message of schedule.warnings) console.warn(`  경고 ${message}`);
for (const message of schedule.errors) console.error(`  오류 ${message}`);
if (schedule.errors.length > 0) failed++;

const banners = checkBanners(BANNERS, all, appRoutes());
console.log(`${banners.errors.length > 0 ? "실패" : "통과"} 홈 알림판(content/banners.ts)`);
for (const message of banners.warnings) console.warn(`  경고 ${message}`);
for (const message of banners.errors) console.error(`  오류 ${message}`);
if (banners.errors.length > 0) failed++;

if (process.env.CONTENT_PREVIEW && isPreview()) {
  console.warn("경고 CONTENT_PREVIEW가 켜져 있어 승인 전인 콘텐츠까지 보입니다. 운영에서는 비워 두세요.");
}
console.log(`콘텐츠 ${files.length}개와 공개 순서, 알림판 중 ${failed}개 실패`);
if (failed > 0) process.exitCode = 1;
