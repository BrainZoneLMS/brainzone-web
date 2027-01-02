import { test, expect } from '@playwright/test';
import {
  ACCOUNTS,
  GATEWAY_URL,
  attachRuntimeErrorGuard,
  deleteTempE2EUser,
  gotoReady,
  injectAuthSession,
  loginViaApi,
  seedTempE2EUser,
} from './helpers/auth.js';
import { uniqueTag } from './helpers/api-factory.js';

const IGNORE_OPTIONAL_503 = [
  /\/api\/v1\/notifications/i,
  /\/api\/v1\/recommendations/i,
  /\/api\/v1\/quizzes/i,
];

test.describe('@p1 @admin Quản trị Người dùng, Nhật ký Kiểm toán (Audit Logs) & Giám sát Microservices', () => {
  let adminSession;
  const tag = uniqueTag('ADMU').toLowerCase();
  const managedEmail = `e2e-${tag}@brainzone.vn`;

  test.beforeAll(async ({ request }) => {
    adminSession = await loginViaApi(request, ACCOUNTS.admin);
  });

  test('TC-14.1: Admin Users UI — Tìm kiếm, Khóa (chặn login) -> Mở khóa -> Xóa người dùng', async ({
    page,
    request,
  }) => {
    const guard = attachRuntimeErrorGuard(page, { ignoreUrlPatterns: IGNORE_OPTIONAL_503 });
    await injectAuthSession(page, adminSession);

    // Seed user fixture tạm trong auth_db để kiểm chứng toàn bộ vòng đời Khóa/Mở khóa/Xóa trên UI
    const seeded = seedTempE2EUser({
      email: managedEmail,
      fullName: `E2E Managed ${tag}`,
      roleCode: 'ROLE_STUDENT',
    });
    const managedPass = seeded.password;

    try {
      await gotoReady(page, '/admin-console');
      await expect(page.getByText(/Bảng điều khiển quản trị/i).first()).toBeVisible({ timeout: 20_000 });

      // Mở tab Người dùng & tìm kiếm đúng email vừa seed
      await page.getByRole('tab', { name: /Người dùng & Phân quyền|Người dùng/i }).first().click();
      await expect(page.locator('#paneUsers, table').first()).toBeVisible({ timeout: 15_000 });

      const searchInput = page.getByPlaceholder(/Tìm kiếm|email|tên người dùng/i).first();
      await expect(searchInput).toBeVisible({ timeout: 15_000 });
      await searchInput.fill(managedEmail);

      const userRow = page.locator('tbody tr').filter({ hasText: managedEmail }).first();
      await expect(userRow).toBeVisible({ timeout: 15_000 });

      // Khóa tài khoản -> xác nhận user không đăng nhập được (403/401/423)
      const lockRespPromise = page.waitForResponse(
        (res) => res.request().method() === 'PATCH' && /\/status/i.test(res.url()),
        { timeout: 15_000 }
      );
      await userRow.getByRole('button', { name: /^Khóa$/i }).click();
      expect((await lockRespPromise).ok()).toBeTruthy();
      await expect(userRow.getByText(/Đã bị khóa/i)).toBeVisible({ timeout: 10_000 });

      const lockedLogin = await request.post(`${GATEWAY_URL}/api/v1/auth/login`, {
        data: { email: managedEmail, password: managedPass },
      });
      expect(lockedLogin.ok(), 'Tài khoản LOCKED tuyệt đối không được đăng nhập').toBe(false);

      // Mở khóa tài khoản
      const unlockRespPromise = page.waitForResponse(
        (res) => res.request().method() === 'PATCH' && /\/status/i.test(res.url()),
        { timeout: 15_000 }
      );
      await userRow.getByRole('button', { name: /^Mở khóa$/i }).click();
      expect((await unlockRespPromise).ok()).toBeTruthy();

      // Xóa tài khoản test (bấm Xóa -> xác nhận trên DeleteUserModal)
      await userRow.getByRole('button', { name: /^Xóa$/i }).click();
      const delRespPromise = page.waitForResponse(
        (res) => res.request().method() === 'DELETE' && /\/api\/v1\/admin\//i.test(res.url()),
        { timeout: 15_000 }
      );
      await page.getByRole('button', { name: /Xác nhận xóa|Xóa tài khoản|Xóa vĩnh viễn/i }).first().click();
      expect((await delRespPromise).ok()).toBeTruthy();

      expect(guard.pageErrors).toEqual([]);
      expect(guard.serverErrors).toEqual([]);
    } finally {
      deleteTempE2EUser(managedEmail);
    }
  });

  test('TC-14.2 & TC-14.3: Admin Audit Logs + Giám sát Microservices (/actuator/services-summary)', async ({
    page,
    request,
  }) => {
    const guard = attachRuntimeErrorGuard(page, { ignoreUrlPatterns: IGNORE_OPTIONAL_503 });
    await injectAuthSession(page, adminSession);

    // 1. Kiểm tra API /actuator/services-summary trả đúng trạng thái thực tế của cụm microservices
    const summaryRes = await request.get(`${GATEWAY_URL}/actuator/services-summary`);
    expect(summaryRes.ok()).toBeTruthy();
    const summaryJson = await summaryRes.json();
    const upServices = (summaryJson.services || []).filter((s) => s.status === 'UP').map((s) => s.serviceKey);
    expect(upServices).toEqual(
      expect.arrayContaining(['auth-service', 'course-service', 'enrollment-service', 'community-service'])
    );

    // 2. Mở Admin Console -> Tab Nhật ký kiểm toán (Audit Logs)
    await gotoReady(page, '/admin-console');
    await page.getByRole('tab', { name: /Nhật ký kiểm toán|Audit/i }).first().click();
    await expect(page.locator('#paneAudit')).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('#paneAudit tbody tr').first()).toBeVisible({ timeout: 15_000 });

    // 3. Mở Tab Giám sát Microservices -> kiểm tra hiển thị trạng thái UP thật từ /actuator/services-summary
    await page.getByRole('tab', { name: /Giám sát Microservices|Trạng thái dịch vụ|Hệ thống/i }).first().click();
    await expect(page.locator('#paneServices')).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('#paneServices').getByText(/course-service/i).first()).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('#paneServices').getByText(/enrollment-service/i).first()).toBeVisible();

    expect(guard.pageErrors).toEqual([]);
    expect(guard.serverErrors).toEqual([]);
  });
});
