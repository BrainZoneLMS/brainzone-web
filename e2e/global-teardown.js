import { cleanupAllE2eArtifacts } from './helpers/db-cleanup.js';

export default async function globalTeardown() {
  if (process.env.E2E_SKIP_DB_CLEANUP === '1') {
    console.log('[global-teardown] Bỏ qua dọn DB vì E2E_SKIP_DB_CLEANUP=1.');
    return;
  }
  const summary = cleanupAllE2eArtifacts();
  console.log(
    `[global-teardown] Đã dọn đồng bộ đa-DB: xóa ${summary.removedE2eCourses} khóa E2E tạm, bảo toàn ${summary.validCoursesCount} khóa học thật.`
  );
}
