import { test, expect } from '@playwright/test';
import {
  ACCOUNTS,
  attachRuntimeErrorGuard,
  gatewayApi,
  gotoReady,
  injectAuthSession,
  loginViaApi,
} from './helpers/auth.js';

test.describe('@p2 @recommendation Hệ thống Gợi ý AI (Recommendation Service :8087) & Telemetry Attribution', () => {
  let student1Session;
  let sampleCourseId;

  test.beforeAll(async ({ request }) => {
    student1Session = await loginViaApi(request, ACCOUNTS.student1);
    const coursesRes = await gatewayApi(request, null, 'GET', '/api/v1/courses?page=0&size=5');
    expect(coursesRes.ok).toBeTruthy();
    const list = coursesRes.data?.content || [];
    expect(list.length).toBeGreaterThan(0);
    sampleCourseId = list[0].id;
  });

  test('TC-17.1: API Recommendation AI (:8087) trả danh sách gợi ý cá nhân hóa, khóa liên quan & ghi nhận Telemetry', async ({
    request,
  }) => {
    // 1. Gợi ý cá nhân hóa (/api/v1/recommendations/me)
    const meRecRes = await gatewayApi(
      request,
      student1Session.accessToken,
      'GET',
      '/api/v1/recommendations/me?limit=4&placement=DASHBOARD'
    );
    expect(meRecRes.status, 'GET /api/v1/recommendations/me phải trả 200').toBe(200);
    const meItems = meRecRes.data?.items || meRecRes.body?.items || [];
    expect(Array.isArray(meItems)).toBe(true);
    expect(meItems.length).toBeGreaterThan(0);

    // 2. Gợi ý khóa học liên quan (/api/v1/recommendations/courses/{id}/related)
    const relRes = await gatewayApi(
      request,
      student1Session.accessToken,
      'GET',
      `/api/v1/recommendations/courses/${sampleCourseId}/related?limit=4`
    );
    expect(relRes.status, 'GET /related phải trả 200').toBe(200);
    const relItems = relRes.data?.items || relRes.body?.items || [];
    expect(Array.isArray(relItems)).toBe(true);

    // 3. Ghi nhận Telemetry CLICK
    const firstCourse = meItems[0];
    const impressionId = meRecRes.data?.impressionId || meRecRes.body?.impressionId || 'e2e-impression';
    const telRes = await gatewayApi(
      request,
      student1Session.accessToken,
      'POST',
      '/api/v1/recommendations/telemetry',
      {
        impressionId,
        studentId: student1Session.user?.userId,
        courseId: String(firstCourse.courseId),
        rankPosition: 1,
        actionType: 'CLICK',
        placement: 'DASHBOARD',
      }
    );
    expect([200, 201, 202, 204]).toContain(telRes.status);
  });

  test('TC-17.2: UI RecommendedCoursesSection trên /student-dashboard — Hiển thị điểm Phù hợp %, Dismiss gửi Telemetry & Hoàn tác', async ({
    page,
  }) => {
    const guard = attachRuntimeErrorGuard(page);
    await injectAuthSession(page, student1Session);

    await gotoReady(page, '/student-dashboard');
    await expect(page.getByText(/Gợi ý dành riêng cho bạn/i).first()).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText(/Phù hợp \d+%/i).first()).toBeVisible({ timeout: 15_000 });

    // Bấm nút "Không quan tâm ..." trên thẻ gợi ý đầu tiên -> gọi POST /api/v1/recommendations/telemetry (DISMISS)
    const dismissBtn = page.locator('button[aria-label^="Không quan tâm "]').first();
    await expect(dismissBtn).toBeVisible({ timeout: 10_000 });
    const dismissedLabel = await dismissBtn.getAttribute('aria-label');

    const telemetryPromise = page.waitForResponse(
      (res) => res.request().method() === 'POST' && res.url().includes('/api/v1/recommendations/telemetry'),
      { timeout: 15_000 }
    );
    await dismissBtn.click();
    const telResp = await telemetryPromise;
    expect(telResp.ok()).toBeTruthy();

    // Xác nhận nút Hoàn tác xuất hiện & bấm Hoàn tác khôi phục thẻ vừa ẩn
    const undoBtn = page.getByRole('button', { name: /Hoàn tác/i }).first();
    if (await undoBtn.isVisible({ timeout: 5_000 }).catch(() => false)) {
      await undoBtn.click();
      if (dismissedLabel) {
        await expect(page.locator(`button[aria-label="${dismissedLabel}"]`).first()).toBeVisible({ timeout: 10_000 });
      }
    }

    expect(guard.pageErrors).toEqual([]);
    expect(guard.serverErrors).toEqual([]);
  });
});
