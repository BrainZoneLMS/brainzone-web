import { test, expect } from '@playwright/test';
import {
  ACCOUNTS,
  attachRuntimeErrorGuard,
  gatewayApi,
  gotoReady,
  injectAuthSession,
  loginViaApi,
} from './helpers/auth.js';
import { uniqueTag } from './helpers/api-factory.js';

const KA_IGNORE_OPTIONAL_503 = [
  /\/api\/v1\/recommendations/i,
  /\/api\/v1\/notifications/i,
  /\/api\/v1\/quizzes/i,
  /\/api\/v1\/assessments/i,
];

async function assertNoHorizontalOverflow(page, label) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(
    metrics.scrollWidth,
    `${label} bị tràn ngang trên Mobile (scrollWidth=${metrics.scrollWidth} > clientWidth=${metrics.clientWidth})`
  ).toBeLessThanOrEqual(metrics.clientWidth + 4);
}

test.describe('@mobile @ka Mobile Web Emulation (Pixel 7 — Responsive Layout, Discovery, LearnPlayer & Notebook Chips)', () => {
  let student1Session;
  let sampleCourseId;
  let sampleVideoLessonId;
  let sampleReadingLessonId;
  const createdNoteIds = [];

  test.beforeAll(async ({ request }) => {
    student1Session = await loginViaApi(request, ACCOUNTS.student1);

    // Chọn khóa Java Core 21 (hoặc khóa đầu tiên có cả bài VIDEO và bài READING)
    const coursesRes = await gatewayApi(request, null, 'GET', '/api/v1/courses?page=0&size=20');
    expect(coursesRes.ok).toBeTruthy();
    const courses = coursesRes.data?.content || [];
    expect(courses.length).toBeGreaterThan(0);

    for (const c of courses) {
      const detail = (await gatewayApi(request, null, 'GET', `/api/v1/courses/${c.id}`)).data;
      const lessons = (detail?.chapters || []).flatMap((ch) => ch.lessons || []);
      const v = lessons.find((l) => String(l.lessonType || '').toUpperCase() === 'VIDEO');
      const r = lessons.find((l) => String(l.lessonType || '').toUpperCase() === 'READING');
      if (v && r) {
        sampleCourseId = c.id;
        sampleVideoLessonId = v.id;
        sampleReadingLessonId = r.id;
        break;
      }
    }
    expect(sampleCourseId && sampleVideoLessonId && sampleReadingLessonId).toBeTruthy();
  });

  test.afterAll(async ({ request }) => {
    for (const id of createdNoteIds) {
      await gatewayApi(request, student1Session.accessToken, 'DELETE', `/api/v1/me/notes/${id}`).catch(() => {});
    }
  });

  test('TC-22.1: HomePage & CoursesPage trên Mobile Pixel 7 không tràn ngang, tải dữ liệu thật sạch lỗi', async ({
    page,
  }) => {
    const guard = attachRuntimeErrorGuard(page, { ignoreUrlPatterns: KA_IGNORE_OPTIONAL_503 });

    await gotoReady(page, '/');
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible({ timeout: 20_000 });
    await assertNoHorizontalOverflow(page, 'HomePage');

    await gotoReady(page, '/courses');
    await expect(page.locator('a[href*="/course-detail"]').first()).toBeVisible({ timeout: 20_000 });
    await assertNoHorizontalOverflow(page, 'CoursesPage');

    expect(guard.pageErrors).toEqual([]);
    expect(guard.serverErrors).toEqual([]);
  });

  test('TC-22.2: CourseDetailPage & LearnPlayerPage (Reading + Tab Ghi chú/Q&A) hiển thị mượt trên Mobile Pixel 7', async ({
    page,
  }) => {
    const guard = attachRuntimeErrorGuard(page, { ignoreUrlPatterns: KA_IGNORE_OPTIONAL_503 });
    await injectAuthSession(page, student1Session);

    await gotoReady(page, `/course-detail?id=${sampleCourseId}`);
    await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 20_000 });
    await assertNoHorizontalOverflow(page, 'CourseDetailPage');

    // Mở bài READING trên LearnPlayerPage -> kiểm tra tab Ghi chú & Q&A không tràn ngang và không có mốc 00:00
    await gotoReady(page, `/learn-player?courseId=${sampleCourseId}&lessonId=${sampleReadingLessonId}`);
    await expect(page.getByTestId('learn-tab-notes')).toBeVisible({ timeout: 20_000 });
    await assertNoHorizontalOverflow(page, 'LearnPlayerPage (Reading)');

    await page.getByTestId('learn-tab-notes').click();
    const noteInput = page.getByTestId('note-input');
    await expect(noteInput).toBeVisible({ timeout: 10_000 });
    await expect(noteInput).toHaveAttribute('placeholder', /bài đọc/i, { timeout: 15_000 });
    await expect(noteInput).not.toHaveAttribute('placeholder', /00:00/);

    await page.getByTestId('learn-tab-qa').click();
    await expect(page.getByTestId('qa-title-input')).toBeVisible({ timeout: 10_000 });

    expect(guard.pageErrors).toEqual([]);
    expect(guard.serverErrors).toEqual([]);
  });

  test('TC-22.3: Sổ tay Ghi chú trên Mobile Pixel 7 tự chuyển sang dải Chip Khóa học cuộn ngang & lọc đúng khóa', async ({
    page,
    request,
  }) => {
    const guard = attachRuntimeErrorGuard(page, { ignoreUrlPatterns: KA_IGNORE_OPTIONAL_503 });
    const tag = uniqueTag('MOBN');

    // Tạo 1 ghi chú tạm để đảm bảo Sổ tay có dữ liệu thật hiển thị trên Mobile
    const createRes = await gatewayApi(request, student1Session.accessToken, 'POST', '/api/v1/me/notes', {
      courseId: sampleCourseId,
      lessonId: sampleVideoLessonId,
      lessonType: 'VIDEO',
      timestampSeconds: 25,
      content: `[${tag}] Ghi chú kiểm chứng Mobile Chip Rail`,
    });
    expect([200, 201]).toContain(createRes.status);
    if (createRes.data?.id) createdNoteIds.push(createRes.data.id);

    await injectAuthSession(page, student1Session);
    await gotoReady(page, '/student-dashboard?tab=notes');
    await expect(page.getByTestId('notebook-panel')).toBeVisible({ timeout: 20_000 });

    // Trên Mobile (<1024px): Desktop rail phải ẩn, Mobile horizontal chips phải hiện
    await expect(page.getByTestId('notebook-rail-all')).toBeHidden();
    const chipAll = page.getByTestId('notebook-course-chip-all');
    const chipCourse = page.getByTestId(`notebook-course-chip-${sampleCourseId}`);
    await expect(chipAll).toBeVisible({ timeout: 15_000 });
    await expect(chipCourse).toBeVisible({ timeout: 15_000 });

    // Bấm chip khóa học -> lọc đúng ghi chú khóa đó & URL đồng bộ
    await chipCourse.click();
    await expect(page).toHaveURL(new RegExp(`course=${sampleCourseId}`));
    await expect(page.getByText(`[${tag}] Ghi chú kiểm chứng Mobile Chip Rail`)).toBeVisible({ timeout: 10_000 });
    await assertNoHorizontalOverflow(page, 'StudentDashboardPage Notebook Mobile');

    expect(guard.pageErrors).toEqual([]);
    expect(guard.serverErrors).toEqual([]);
  });
});
