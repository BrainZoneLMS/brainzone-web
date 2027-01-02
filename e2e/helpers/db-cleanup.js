import { execFileSync } from 'node:child_process';

const AUTH_DB_USER = process.env.AUTH_DB_USER || 'auth_user';
const AUTH_DB_NAME = process.env.AUTH_DB_NAME || 'auth_db';
const COURSE_DB_USER = process.env.COURSE_DB_USER || 'course_user';
const COURSE_DB_NAME = process.env.COURSE_DB_NAME || 'course_db';
const ENROLL_DB_USER = process.env.ENROLL_DB_USER || 'enroll_user';
const ENROLL_DB_NAME = process.env.ENROLL_DB_NAME || 'enrollment_db';
const COMM_DB_USER = process.env.COMM_DB_USER || 'comm_user';
const COMM_DB_NAME = process.env.COMM_DB_NAME || 'community_db';

function runPsql(container, user, db, sql) {
  try {
    return execFileSync(
      'docker',
      ['exec', '-i', container, 'psql', '-U', user, '-d', db, '-v', 'ON_ERROR_STOP=1', '-t', '-A'],
      { input: sql, encoding: 'utf-8', stdio: ['pipe', 'pipe', 'pipe'] }
    ).trim();
  } catch (err) {
    console.warn(`[db-cleanup] psql warning on ${container}/${db}:`, err?.message);
    return '';
  }
}

/**
 * Xóa sạch ghi chú E2E theo tiền tố nội dung trong enrollment_db.lesson_notes.
 */
export function cleanupNotesByPrefix(prefix = '[E2E') {
  const safe = String(prefix).replace(/'/g, "''");
  runPsql(
    'postgres_enrollment',
    ENROLL_DB_USER,
    ENROLL_DB_NAME,
    `DELETE FROM lesson_notes WHERE content LIKE '${safe}%';`
  );
}

/**
 * Xóa đồng bộ 1 khóa học E2E (nếu tạo tạm) trên cả course_db, enrollment_db và community_db
 * để tuyệt đối không sinh bản ghi mồ côi ("Mock Course").
 */
export function cleanupCourseAcrossAllDbs(courseId) {
  if (!courseId || !/^[0-9a-f-]{36}$/i.test(String(courseId))) return;
  const safeId = String(courseId).replace(/'/g, "''");
  runPsql(
    'postgres_enrollment',
    ENROLL_DB_USER,
    ENROLL_DB_NAME,
    `DELETE FROM lesson_notes WHERE course_id = '${safeId}';
     DELETE FROM certificates WHERE course_id = '${safeId}';
     DELETE FROM course_completions WHERE course_id = '${safeId}';
     DELETE FROM enrollments WHERE course_id = '${safeId}';`
  );
  runPsql(
    'postgres_community',
    COMM_DB_USER,
    COMM_DB_NAME,
    `DELETE FROM qa_threads WHERE course_id = '${safeId}'; DELETE FROM reviews WHERE course_id = '${safeId}'; DELETE FROM announcements WHERE course_id = '${safeId}';`
  );
  runPsql(
    'postgres_course',
    COURSE_DB_USER,
    COURSE_DB_NAME,
    `DELETE FROM course_drafts WHERE course_id = '${safeId}'; DELETE FROM courses WHERE course_id = '${safeId}';`
  );
}

/**
 * Dọn sạch toàn bộ dữ liệu E2E còn sót & bản ghi mồ côi đồng bộ trên đa-DB (dùng trong global-teardown.js).
 * Luôn bảo toàn 6 khóa học PUBLISHED seed và 4 tài khoản chuẩn.
 */
export function cleanupAllE2eArtifacts() {
  // 1. Xóa ghi chú test [E2E...
  cleanupNotesByPrefix('[E2E');

  // 2. Lấy danh sách các khóa học E2E tạm trong course_db và xóa đồng bộ trên enrollment_db, community_db, course_db
  const e2eCourseIdsRaw = runPsql(
    'postgres_course',
    COURSE_DB_USER,
    COURSE_DB_NAME,
    "SELECT course_id FROM courses WHERE title LIKE 'E2E %' OR title LIKE 'Unauthorized %';"
  );
  const e2eCourseIds = e2eCourseIdsRaw
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter((s) => /^[0-9a-f-]{36}$/i.test(s));

  for (const cid of e2eCourseIds) {
    cleanupCourseAcrossAllDbs(cid);
  }

  // 3. Xóa danh mục E2E tạm
  runPsql(
    'postgres_course',
    COURSE_DB_USER,
    COURSE_DB_NAME,
    "DELETE FROM categories WHERE name LIKE 'E2E %';"
  );

  // 4. Quét & xóa mọi enrollment / community mồ côi không còn tồn tại trong course_db
  const validCourseIdsRaw = runPsql(
    'postgres_course',
    COURSE_DB_USER,
    COURSE_DB_NAME,
    'SELECT course_id FROM courses WHERE deleted_at IS NULL;'
  );
  const validCourseIds = validCourseIdsRaw
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter((s) => /^[0-9a-f-]{36}$/i.test(s));

  if (validCourseIds.length > 0) {
    const inClause = validCourseIds.map((id) => `'${id}'`).join(',');
    runPsql(
      'postgres_enrollment',
      ENROLL_DB_USER,
      ENROLL_DB_NAME,
      `DELETE FROM lesson_notes WHERE course_id NOT IN (${inClause});
       DELETE FROM certificates WHERE course_id NOT IN (${inClause});
       DELETE FROM course_completions WHERE course_id NOT IN (${inClause});
       DELETE FROM enrollments WHERE course_id NOT IN (${inClause});`
    );
    runPsql(
      'postgres_community',
      COMM_DB_USER,
      COMM_DB_NAME,
      `DELETE FROM qa_threads WHERE course_id NOT IN (${inClause}); DELETE FROM reviews WHERE course_id NOT IN (${inClause}); DELETE FROM announcements WHERE course_id NOT IN (${inClause});`
    );
  }

  // 5. Dọn các user E2E tạm (e2e-%@brainzone.vn) trong auth_db
  runPsql(
    'postgres_auth',
    AUTH_DB_USER,
    AUTH_DB_NAME,
    "DELETE FROM users WHERE email LIKE 'e2e-%@brainzone.vn';"
  );

  return { removedE2eCourses: e2eCourseIds.length, validCoursesCount: validCourseIds.length };
}
