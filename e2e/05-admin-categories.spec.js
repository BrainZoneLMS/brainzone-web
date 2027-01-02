import { test, expect } from '@playwright/test';
import {
  ACCOUNTS,
  attachRuntimeErrorGuard,
  gatewayApi,
  injectAuthSession,
  loginViaApi,
} from './helpers/auth.js';
import { uniqueTag } from './helpers/api-factory.js';
import { AdminConsolePage } from './pages/AdminConsolePage.po.js';

const ADMIN_ERROR_IGNORE = [
  /\/api\/v1\/recommendations\//i,
  /\/api\/v1\/notifications(\/|\?|$)/i,
  /\/api\/v1\/assessments\//i,
  /\/api\/v1\/instructor\/question-banks/i,
];

test.describe('@admin @categories Quản trị Danh mục & Chủ đề bằng DB thật (Full UI CRUD + Hide/Show + 409 Conflict)', () => {
  test('TC-05.1..05.4: Full UI thêm, sửa, ẩn/hiện, kiểm tra 409 danh mục có khóa học và xóa danh mục rỗng', async ({
    page,
    request,
  }) => {
    const guard = attachRuntimeErrorGuard(page, { ignoreUrlPatterns: ADMIN_ERROR_IGNORE });
    const adminSession = await loginViaApi(request, ACCOUNTS.admin);
    const tag = uniqueTag('CAT');
    const catName = `E2E Category ${tag}`;
    const catSlug = `e2e-category-${tag.toLowerCase()}`;
    const catRenamed = `${catName} Updated`;
    let createdCatId = null;
    let deletedViaUi = false;

    await injectAuthSession(page, adminSession);
    const adminConsole = new AdminConsolePage(page);

    try {
      // TC-05.4: Xác nhận danh mục công khai từ DB thật
      const publicCatsBefore = await gatewayApi(request, null, 'GET', '/api/v1/categories');
      expect(publicCatsBefore.ok).toBeTruthy();
      const dbCategories = Array.isArray(publicCatsBefore.data) ? publicCatsBefore.data : [];
      expect(dbCategories.length, 'course_db cần có sẵn danh mục thật').toBeGreaterThan(0);

      await adminConsole.goto();
      await adminConsole.openTab(/Danh mục & Chủ đề/i);
      await expect(adminConsole.getCategoryCard(dbCategories[0].name)).toBeVisible({ timeout: 15_000 });

      // TC-05.1: Thêm danh mục mới trực tiếp qua UI AddCategoryModal
      createdCatId = await adminConsole.addCategory({
        name: catName,
        slug: catSlug,
        icon: 'code',
        desc: `Mô tả danh mục E2E ${tag}`,
      });
      expect(createdCatId, 'POST admin/categories phải trả về categoryId').toBeTruthy();

      await page.reload({ waitUntil: 'domcontentloaded' });
      await adminConsole.openTab(/Danh mục & Chủ đề/i);
      await expect(adminConsole.getCategoryCard(catName)).toBeVisible({ timeout: 15_000 });

      // TC-05.2: Sửa tên & mô tả qua UI EditCategoryModal
      await adminConsole.editCategory(catName, {
        name: catRenamed,
        desc: `Mô tả đã cập nhật E2E ${tag}`,
      });

      await page.reload({ waitUntil: 'domcontentloaded' });
      await adminConsole.openTab(/Danh mục & Chủ đề/i);
      await expect(adminConsole.getCategoryCard(catRenamed)).toBeVisible({ timeout: 15_000 });

      // Ẩn danh mục -> xác nhận badge "Tạm ẩn" & không còn xuất hiện ở GET /api/v1/categories công khai
      await adminConsole.toggleCategoryVisibility(catRenamed);
      await expect(adminConsole.getCategoryCard(catRenamed).getByText('Tạm ẩn')).toBeVisible({ timeout: 10_000 });

      await expect
        .poll(
          async () => {
            const res = await gatewayApi(request, null, 'GET', '/api/v1/categories');
            const flat = JSON.stringify(res.data || []);
            return flat.includes(catRenamed);
          },
          { timeout: 10_000, message: 'Danh mục đang Tạm ẩn không được xuất hiện trên cây danh mục công khai' }
        )
        .toBe(false);

      // Hiện lại danh mục
      await adminConsole.toggleCategoryVisibility(catRenamed);
      await expect(adminConsole.getCategoryCard(catRenamed).getByText('Hiển thị công khai')).toBeVisible({
        timeout: 10_000,
      });

      // TC-05.3: Kiểm tra ràng buộc BR-CAT-01 (409 Conflict) khi thử xóa danh mục đang có khóa học
      const coursesRes = await gatewayApi(request, null, 'GET', '/api/v1/courses?page=0&size=5');
      const sampleCourse = (coursesRes.data?.content || [])[0];
      const usedCatId = sampleCourse?.categoryId || sampleCourse?.category?.id;
      if (usedCatId) {
        const conflictRes = await gatewayApi(
          request,
          adminSession.accessToken,
          'DELETE',
          `/api/v1/admin/categories/${usedCatId}`
        );
        expect(conflictRes.status, 'Xóa danh mục đang chứa khóa học phải trả HTTP 409').toBe(409);
      }

      // Xóa danh mục rỗng vừa tạo trực tiếp qua UI DeleteCategoryModal
      await adminConsole.deleteCategory(catRenamed, { expectConflict: false });
      deletedViaUi = true;

      await page.reload({ waitUntil: 'domcontentloaded' });
      await adminConsole.openTab(/Danh mục & Chủ đề/i);
      await expect(adminConsole.getCategoryCard(catRenamed)).toHaveCount(0);

      expect(guard.pageErrors, 'AdminConsole Categories không có pageerror').toEqual([]);
      expect(guard.serverErrors, 'AdminConsole Categories không có lỗi 5xx').toEqual([]);
    } finally {
      if (createdCatId && !deletedViaUi) {
        await gatewayApi(
          request,
          adminSession.accessToken,
          'DELETE',
          `/api/v1/admin/categories/${createdCatId}`
        ).catch(() => {});
      }
    }
  });
});
