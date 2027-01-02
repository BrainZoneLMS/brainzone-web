import { test, expect } from '@playwright/test';
import { E2E_CONFIG } from '../utils/env.js';
import { getCourseProgress, getMyEnrollments, loginViaApi } from '../utils/api.js';

test.describe('Flow 1 [Repeatable]: Student Dashboard & Course Progress Sync', () => {
  test('Hiển thị đúng danh sách ghi danh và tiến độ thật từ enrollment-service (không mock)', async ({ page, request }) => {
    const session = await loginViaApi(request, E2E_CONFIG.studentEmail, E2E_CONFIG.studentPassword);
    const enrollments = await getMyEnrollments(request, session.accessToken);
    const targetEnrollment = enrollments.find((e) => (e.courseId || e.id) === E2E_CONFIG.courseId);

    expect(
      targetEnrollment,
      `Tài khoản ${E2E_CONFIG.studentEmail} chưa ghi danh khóa học ${E2E_CONFIG.courseId}`
    ).toBeTruthy();

    await test.step('Mở /student-dashboard và chờ API /api/v1/me/enrollments trả 200', async () => {
      const enrollResponsePromise = page.waitForResponse(
        (res) => res.url().includes('/api/v1/me/enrollments') && res.status() === 200
      );
      await page.goto('/student-dashboard', { waitUntil: 'domcontentloaded' });
      await enrollResponsePromise;
    });

    await test.step('Xác minh UI hiển thị đúng tên khóa học thật và không còn text mock cứng', async () => {
      if (targetEnrollment.courseTitle) {
        await expect(page.getByText(targetEnrollment.courseTitle).first()).toBeVisible();
      }
      // Regression guard cho Bug #1 trong TEST_REPORT.md
      await expect(page.getByText('18/23 Bài (78%)')).toHaveCount(0);
    });

    await test.step('Mở /learn-player và đối chiếu chế độ học tuần tự (SEQUENTIAL)', async () => {
      const progressData = await getCourseProgress(request, session.accessToken, E2E_CONFIG.courseId);
      const progressPromise = page.waitForResponse(
        (res) => res.url().includes(`/api/v1/courses/${E2E_CONFIG.courseId}/progress`) && res.status() === 200
      );

      await page.goto(`/learn-player?courseId=${E2E_CONFIG.courseId}`, { waitUntil: 'domcontentloaded' });
      await progressPromise;

      if (progressData?.isSequential) {
        await expect(page.getByText('MỞ KHÓA TUẦN TỰ').first()).toBeVisible();
      }
    });
  });
});
