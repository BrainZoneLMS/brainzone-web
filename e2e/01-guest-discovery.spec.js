import { test, expect } from '@playwright/test';
import { attachRuntimeErrorGuard, gatewayApi } from './helpers/auth.js';

test.describe('@smoke @guest Khám phá khóa học, Chi tiết & Học thử Free Preview', () => {
  test('Trang chủ và /courses tải dữ liệu PUBLISHED thật, hỗ trợ lọc & tìm kiếm', async ({ page, request }) => {
    const guard = attachRuntimeErrorGuard(page);

    const apiRes = await gatewayApi(request, null, 'GET', '/api/v1/courses?page=0&size=20');
    expect(apiRes.ok, 'GET /api/v1/courses phải thành công').toBeTruthy();
    const publishedCourses = apiRes.data?.content || [];
    expect(publishedCourses.length, 'DB cần có ít nhất 1 khóa học PUBLISHED').toBeGreaterThan(0);

    const sampleCourse = publishedCourses[0];

    await page.goto('/');
    await expect(page.getByRole('img', { name: /BrainZone/i }).first()).toBeVisible();
    await expect(page.getByRole('heading', { name: /BrainZone LMS/i }).first()).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole('link', { name: /Khám phá kho khóa học/i }).first()).toBeVisible();

    await page.goto('/courses');
    await expect(page.getByText(sampleCourse.title).first()).toBeVisible({ timeout: 15_000 });

    const searchInput = page.getByPlaceholder(/Tìm kiếm khóa học|Nhập tên khóa học|Tìm khóa học/i).first();
    if (await searchInput.isVisible()) {
      const keyword = sampleCourse.title.split(' ').slice(0, 2).join(' ');
      await searchInput.fill(keyword);
      await searchInput.press('Enter');
      await expect(page.getByText(sampleCourse.title).first()).toBeVisible({ timeout: 10_000 });
    }

    expect(guard.pageErrors, 'Không có uncaught pageerror').toEqual([]);
    expect(guard.serverErrors, 'Không có lỗi HTTP 5xx từ API').toEqual([]);
  });

  test('Khách chưa đăng nhập xem Chi tiết khóa học & mở video Học thử (Free Preview)', async ({ page, request }) => {
    const guard = attachRuntimeErrorGuard(page);

    const listRes = await gatewayApi(request, null, 'GET', '/api/v1/courses?page=0&size=20');
    expect(listRes.ok).toBeTruthy();
    const courses = listRes.data?.content || [];
    expect(courses.length).toBeGreaterThan(0);

    let chosenCourse = null;
    let previewLesson = null;
    for (const c of courses) {
      const detailRes = await gatewayApi(request, null, 'GET', `/api/v1/courses/${c.id}`);
      if (!detailRes.ok) continue;
      const chapters = detailRes.data?.chapters || detailRes.data?.curriculum || [];
      for (const ch of chapters) {
        const found = (ch.lessons || []).find(
          (l) => Boolean(l.isFreePreview || l.freePreview || l.isPreview)
        );
        if (found) {
          chosenCourse = detailRes.data;
          previewLesson = found;
          break;
        }
      }
      if (chosenCourse) break;
    }

    expect(chosenCourse, 'Cần có ít nhất 1 khóa học PUBLISHED có bài Free Preview').toBeTruthy();

    await page.goto(`/course-detail?id=${chosenCourse.id}`);
    await expect(page.getByRole('heading', { name: chosenCourse.title })).toBeVisible({ timeout: 15_000 });

    await expect(page.getByText('[object Object]')).toHaveCount(0);
    await expect(page.getByText(previewLesson.title).first()).toBeVisible();

    const previewBtn = page.getByRole('link', { name: /Học Thử Video Mẫu/i }).first();
    await expect(previewBtn).toBeVisible();
    await previewBtn.click();

    await expect(page).toHaveURL(/\/learn-player\?.*preview=1/, { timeout: 15_000 });
    await expect(page.getByText(/chế độ Học thử miễn phí/i)).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/đồng bộ luồng video từ CSDL/i)).toHaveCount(0);

    const playerLocator = page.locator('video, iframe[src*="youtube"]').first();
    await expect(playerLocator).toBeVisible({ timeout: 20_000 });

    expect(guard.pageErrors, 'Không có uncaught pageerror').toEqual([]);
    expect(guard.serverErrors, 'Không có lỗi HTTP 5xx từ API').toEqual([]);
  });
});
