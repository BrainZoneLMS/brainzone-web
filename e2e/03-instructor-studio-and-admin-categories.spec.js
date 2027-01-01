import { test, expect } from '@playwright/test';
import {
  ACCOUNTS,
  attachRuntimeErrorGuard,
  gatewayApi,
  injectAuthSession,
  loginViaApi,
} from './helpers/auth.js';

test.describe('@instructor @admin Instructor Studio & Admin Categories bằng DB thật', () => {
  test('Instructor Studio tải các tab chính không lỗi 5xx và đăng Bản tin khóa học thật', async ({ page, request }) => {
    // Bỏ qua endpoint của Assessment (:8084 không bật ở chế độ Ka) và Notifications polling (sẽ báo riêng nếu timeout)
    const guard = attachRuntimeErrorGuard(page, {
      ignoreUrlPatterns: [/\/api\/v1\/instructor\/question-banks/i, /\/api\/v1\/notifications\//i],
    });
    const instructorSession = await loginViaApi(request, ACCOUNTS.instructor);
    await injectAuthSession(page, instructorSession);

    let createdAnnouncement = null;
    page.on('response', async (res) => {
      if (
        res.request().method() === 'POST' &&
        /\/api\/v1\/instructor\/courses\/([0-9a-f-]+)\/announcements$/i.test(res.url()) &&
        res.ok()
      ) {
        const match = res.url().match(/\/api\/v1\/instructor\/courses\/([0-9a-f-]+)\/announcements$/i);
        try {
          const json = await res.json();
          const data = json?.data !== undefined ? json.data : json;
          const id = data?.id || data?.announcementId;
          if (match && id) {
            createdAnnouncement = { courseId: match[1], id };
          }
        } catch {
          // ignore
        }
      }
    });

    try {
      await page.goto('/instructor-studio');
      await expect(page.getByRole('tab', { name: /Quản lý khóa học/i })).toBeVisible({ timeout: 20_000 });
      await expect(page.getByRole('tablist', { name: /Điều hướng Studio/i })).toBeVisible({ timeout: 15_000 });
      // Chờ dữ liệu khởi tạo khóa học tải xong tránh re-render làm kẹt actionability của Playwright
      await page.waitForTimeout(1200);

      const tabs = [
        /Quản lý khóa học/i,
        /Đề cương & bài học/i,
        /Video & tài liệu/i,
        /Hỏi đáp học viên/i,
        /Bản tin khóa học/i,
      ];
      for (const tabName of tabs) {
        const tabBtn = page.getByRole('tab', { name: tabName });
        await tabBtn.scrollIntoViewIfNeeded();
        await expect(tabBtn).toBeEnabled({ timeout: 10_000 });
        await tabBtn.click();
        await expect(page.getByText(/Đã xảy ra sự cố hiển thị/i)).toHaveCount(0);
      }

      const uniqueTitle = `Bản tin E2E ${Date.now().toString().slice(-6)}`;
      const createAncBtn = page.getByRole('button', { name: /Tạo bản tin|Phát bản tin|Đăng bản tin/i }).first();
      if (await createAncBtn.isVisible()) {
        await createAncBtn.click();
        await page.getByPlaceholder(/Ví dụ: Đã cập nhật tài liệu/i).fill(uniqueTitle);
        await page.getByPlaceholder(/Soạn nội dung thông báo/i).fill('Thông báo kiểm thử E2E tự động.');
        await page.getByRole('button', { name: /Phát Đi Thông Báo/i }).click();

        await expect(page.getByText(uniqueTitle).first()).toBeVisible({ timeout: 15_000 });

        await page.reload();
        await page.getByRole('tab', { name: /Bản tin khóa học/i }).click();
        await expect(page.getByText(uniqueTitle).first()).toBeVisible({ timeout: 15_000 });
      }

      expect(guard.pageErrors, 'InstructorStudio không có pageerror').toEqual([]);
      expect(guard.serverErrors, 'InstructorStudio không có lỗi 5xx').toEqual([]);
    } finally {
      if (createdAnnouncement) {
        await gatewayApi(
          request,
          instructorSession.accessToken,
          'DELETE',
          `/api/v1/instructor/courses/${createdAnnouncement.courseId}/announcements/${createdAnnouncement.id}`
        ).catch(() => {});
      }
    }
  });

  test('Admin Console tab Danh mục & Chủ đề dùng DB thật (thêm → kiểm tra hiển thị → xóa dọn sạch)', async ({
    page,
    request,
  }) => {
    const guard = attachRuntimeErrorGuard(page);
    const adminSession = await loginViaApi(request, ACCOUNTS.admin);
    const suffix = Date.now().toString().slice(-6);
    const testCatName = `E2E Category ${suffix}`;
    const testCatSlug = `e2e-category-${suffix}`;
    let createdCatId = null;

    try {
      const createRes = await gatewayApi(request, adminSession.accessToken, 'POST', '/api/v1/admin/categories', {
        name: testCatName,
        slug: testCatSlug,
        description: 'Danh mục kiểm thử E2E tự động',
        icon: 'code',
        displayOrder: 99,
      });
      expect(createRes.ok, `Tạo category thất bại: ${JSON.stringify(createRes.body)}`).toBeTruthy();
      createdCatId = createRes.data?.id || createRes.data?.categoryId;
      expect(createdCatId).toBeTruthy();

      await injectAuthSession(page, adminSession);
      await page.goto('/admin-console');
      await page.getByRole('tab', { name: /Danh mục & Chủ đề/i }).click();

      await expect(page.getByText(testCatName).first()).toBeVisible({ timeout: 15_000 });

      const renamed = `${testCatName} Updated`;
      const updateRes = await gatewayApi(
        request,
        adminSession.accessToken,
        'PUT',
        `/api/v1/admin/categories/${createdCatId}`,
        {
          name: renamed,
          slug: testCatSlug,
          description: 'Danh mục đã cập nhật E2E',
          icon: 'code',
          displayOrder: 99,
          isActive: true,
        }
      );
      expect(updateRes.ok, `Cập nhật category thất bại: ${JSON.stringify(updateRes.body)}`).toBeTruthy();

      await page.reload();
      await page.getByRole('tab', { name: /Danh mục & Chủ đề/i }).click();
      await expect(page.getByText(renamed).first()).toBeVisible({ timeout: 15_000 });

      expect(guard.pageErrors, 'AdminConsole Categories không có pageerror').toEqual([]);
      expect(guard.serverErrors, 'AdminConsole Categories không có lỗi 5xx').toEqual([]);
    } finally {
      if (createdCatId) {
        await gatewayApi(request, adminSession.accessToken, 'DELETE', `/api/v1/admin/categories/${createdCatId}`).catch(
          () => {}
        );
      }
    }
  });
});
