import { test, expect } from '@playwright/test';
import {
  ACCOUNTS,
  attachRuntimeErrorGuard,
  gatewayApi,
  gotoReady,
  injectAuthSession,
  loginViaApi,
} from './helpers/auth.js';

const KA_IGNORE_OPTIONAL_503 = [
  /\/api\/v1\/recommendations/i,
  /\/api\/v1\/notifications/i,
  /\/api\/v1\/quizzes/i,
  /\/api\/v1\/assessments/i,
];

async function waitForStableVisuals(page) {
  await page.evaluate(async () => {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
  });
}

test.describe('@visual @ka Visual Regression — 5 Màn hình Trọng yếu của Ka', () => {
  let student1Session;
  let sampleCourseId;
  let sampleReadingLessonId;

  test.beforeAll(async ({ request }) => {
    student1Session = await loginViaApi(request, ACCOUNTS.student1);

    // Chọn khóa seed ổn định (ưu tiên Java Core 21) có bài READING để chụp visual nhất quán
    const coursesRes = await gatewayApi(request, null, 'GET', '/api/v1/courses?page=0&size=20');
    expect(coursesRes.ok).toBeTruthy();
    const courses = coursesRes.data?.content || [];
    const sorted = [...courses].sort((a, b) =>
      /Java Core 21/i.test(a.title || '') ? -1 : /Java Core 21/i.test(b.title || '') ? 1 : 0
    );

    for (const c of sorted) {
      const detail = (await gatewayApi(request, null, 'GET', `/api/v1/courses/${c.id}`)).data;
      const lessons = (detail?.chapters || []).flatMap((ch) => ch.lessons || []);
      const r = lessons.find((l) => String(l.lessonType || '').toUpperCase() === 'READING');
      if (r) {
        sampleCourseId = c.id;
        sampleReadingLessonId = r.id;
        break;
      }
    }
    expect(sampleCourseId && sampleReadingLessonId).toBeTruthy();
  });

  test('TC-23.1: Visual Snapshot — HomePage (Hero & Public Stats thật)', async ({ page }) => {
    const guard = attachRuntimeErrorGuard(page, { ignoreUrlPatterns: KA_IGNORE_OPTIONAL_503 });
    await gotoReady(page, '/');
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible({ timeout: 20_000 });
    await waitForStableVisuals(page);

    await expect(page).toHaveScreenshot('ka-home-page.png', {
      maxDiffPixelRatio: 0.03,
      animations: 'disabled',
    });

    expect(guard.pageErrors).toEqual([]);
    expect(guard.serverErrors).toEqual([]);
  });

  test('TC-23.2: Visual Snapshot — CoursesPage (Bộ lọc & Grid khóa học PUBLISHED)', async ({ page }) => {
    const guard = attachRuntimeErrorGuard(page, { ignoreUrlPatterns: KA_IGNORE_OPTIONAL_503 });
    await gotoReady(page, '/courses');
    await expect(page.locator('a[href*="/course-detail"]').first()).toBeVisible({ timeout: 20_000 });
    await waitForStableVisuals(page);

    await expect(page).toHaveScreenshot('ka-courses-page.png', {
      maxDiffPixelRatio: 0.03,
      animations: 'disabled',
    });

    expect(guard.pageErrors).toEqual([]);
    expect(guard.serverErrors).toEqual([]);
  });

  test('TC-23.3: Visual Snapshot — CourseDetailPage (Chi tiết khóa học & Đề cương)', async ({ page }) => {
    const guard = attachRuntimeErrorGuard(page, { ignoreUrlPatterns: KA_IGNORE_OPTIONAL_503 });
    await gotoReady(page, `/course-detail?id=${sampleCourseId}`);
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible({ timeout: 20_000 });
    await waitForStableVisuals(page);

    await expect(page).toHaveScreenshot('ka-course-detail-page.png', {
      maxDiffPixelRatio: 0.03,
      animations: 'disabled',
    });

    expect(guard.pageErrors).toEqual([]);
    expect(guard.serverErrors).toEqual([]);
  });

  test('TC-23.4: Visual Snapshot — LearnPlayerPage (Bài đọc READING & Tab Ghi chú)', async ({ page }) => {
    const guard = attachRuntimeErrorGuard(page, { ignoreUrlPatterns: KA_IGNORE_OPTIONAL_503 });
    await injectAuthSession(page, student1Session);

    await gotoReady(page, `/learn-player?courseId=${sampleCourseId}&lessonId=${sampleReadingLessonId}`);
    await expect(page.getByTestId('learn-tab-notes')).toBeVisible({ timeout: 20_000 });
    await page.getByTestId('learn-tab-notes').click();
    await expect(page.getByTestId('note-input')).toHaveAttribute('placeholder', /bài đọc/i, { timeout: 15_000 });
    await waitForStableVisuals(page);

    await expect(page).toHaveScreenshot('ka-learn-player-reading.png', {
      maxDiffPixelRatio: 0.03,
      animations: 'disabled',
      mask: [page.locator('#notifBellBtn')],
    });

    expect(guard.pageErrors).toEqual([]);
    expect(guard.serverErrors).toEqual([]);
  });

  test('TC-23.5: Visual Snapshot — StudentDashboardPage (Sổ tay Ghi chú 2 cột)', async ({ page }) => {
    const guard = attachRuntimeErrorGuard(page, { ignoreUrlPatterns: KA_IGNORE_OPTIONAL_503 });
    await injectAuthSession(page, student1Session);

    await gotoReady(page, '/student-dashboard?tab=notes');
    await expect(page.getByTestId('notebook-panel')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId('notebook-rail-all')).toBeVisible({ timeout: 15_000 });
    await waitForStableVisuals(page);

    await expect(page).toHaveScreenshot('ka-dashboard-notebook.png', {
      maxDiffPixelRatio: 0.03,
      animations: 'disabled',
      mask: [page.locator('#notifBellBtn')],
    });

    expect(guard.pageErrors).toEqual([]);
    expect(guard.serverErrors).toEqual([]);
  });
});
