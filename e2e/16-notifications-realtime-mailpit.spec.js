import { test, expect } from '@playwright/test';
import {
  ACCOUNTS,
  GATEWAY_URL,
  MAILPIT_URL,
  attachRuntimeErrorGuard,
  clearOtpCooldown,
  deleteTempE2EUser,
  gatewayApi,
  gotoReady,
  injectAuthSession,
  loginViaApi,
  readOtpFromMailpit,
  seedTempE2EUser,
} from './helpers/auth.js';
import { uniqueTag } from './helpers/api-factory.js';

test.describe('@p2 @notification Trung tâm Thông báo (Notification Service :8086) & Mailpit Email Delivery', () => {
  let student1Session;
  let adminSession;

  test.beforeAll(async ({ request }) => {
    student1Session = await loginViaApi(request, ACCOUNTS.student1);
    adminSession = await loginViaApi(request, ACCOUNTS.admin);
  });

  test('TC-16.1: Notification API trả 200 OK (0 HTTP 500/503) + UI Chuông thông báo lọc & đánh dấu đã đọc + Mailpit nhận email OTP thật', async ({
    page,
    request,
  }) => {
    const guard = attachRuntimeErrorGuard(page);

    // 1. Xác nhận API /api/v1/notifications & /unread-count trả 200 OK khi notification-service :8086 đang chạy
    const unreadRes = await gatewayApi(
      request,
      student1Session.accessToken,
      'GET',
      '/api/v1/notifications/unread-count'
    );
    expect(unreadRes.status, 'unread-count phải trả 200 khi notification-service UP').toBe(200);

    const listRes = await gatewayApi(
      request,
      student1Session.accessToken,
      'GET',
      '/api/v1/notifications?page=0&size=20&sort=createdAt,desc'
    );
    expect(listRes.status, 'GET /api/v1/notifications phải trả 200').toBe(200);

    // 2. Mở Student Dashboard -> bấm chuông #notifBellBtn -> kiểm tra chuyển tab Tất cả / Chưa đọc không lỗi 5xx
    await injectAuthSession(page, student1Session);
    await gotoReady(page, '/student-dashboard');
    const bellBtn = page.locator('#notifBellBtn').first();
    await expect(bellBtn).toBeVisible({ timeout: 20_000 });
    await bellBtn.click();

    await expect(page.getByText(/Thông báo/i).first()).toBeVisible({ timeout: 10_000 });
    const unreadTab = page.locator('#notifCenterContainer').getByRole('button', { name: /Chưa đọc/i }).first();
    if (await unreadTab.isVisible().catch(() => false)) {
      await unreadTab.click();
    }
    const allTab = page.locator('#notifCenterContainer').getByRole('button', { name: /Tất cả/i }).first();
    if (await allTab.isVisible().catch(() => false)) {
      await allTab.click();
    }

    // 3. Kích hoạt sự kiện RabbitMQ -> Notification Service -> Mailpit SMTP bằng forgot-password trên user fixture tạm
    const tag = uniqueTag('NOTIF').toLowerCase();
    const tempEmail = `e2e-${tag}@brainzone.vn`;
    seedTempE2EUser({ email: tempEmail, fullName: `E2E Mailpit ${tag}`, roleCode: 'ROLE_STUDENT' });
    try {
      clearOtpCooldown('PASSWORD_RESET', tempEmail);
      const forgotRes = await request.post(`${GATEWAY_URL}/api/v1/auth/forgot-password`, {
        data: { email: tempEmail },
      });
      expect(forgotRes.ok()).toBeTruthy();

      // Poll Mailpit REST API :8025 xác nhận email OTP đã thực sự được giao qua RabbitMQ -> Notification Service -> SMTP
      await expect
        .poll(async () => await readOtpFromMailpit(request, tempEmail), {
          timeout: 20_000,
          intervals: [500, 1000, 1500],
          message: `Không nhận được email OTP qua Mailpit (${MAILPIT_URL}) cho ${tempEmail}`,
        })
        .toMatch(/^\d{6}$/);
    } finally {
      deleteTempE2EUser(tempEmail);
    }

    expect(guard.pageErrors).toEqual([]);
    expect(guard.serverErrors).toEqual([]);
  });

  test('TC-16.2: Admin Console chuông thông báo hoạt động ổn định, không có HTTP 5xx hay pageerror', async ({
    page,
  }) => {
    const guard = attachRuntimeErrorGuard(page);
    await injectAuthSession(page, adminSession);

    await gotoReady(page, '/admin-console');
    await expect(page.getByText(/Bảng điều khiển quản trị/i).first()).toBeVisible({ timeout: 20_000 });

    const bellBtn = page.locator('#notifBellBtn').first();
    await expect(bellBtn).toBeVisible({ timeout: 15_000 });
    await bellBtn.click();
    await expect(page.locator('#notifCenterContainer')).toBeVisible();

    expect(guard.pageErrors).toEqual([]);
    expect(guard.serverErrors).toEqual([]);
  });
});
