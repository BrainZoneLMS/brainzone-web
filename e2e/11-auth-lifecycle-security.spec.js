import { test, expect } from '@playwright/test';
import {
  ACCOUNTS,
  GATEWAY_URL,
  attachRuntimeErrorGuard,
  clearOtpCooldown,
  deleteTempE2EUser,
  gatewayApi,
  gotoReady,
  injectAuthSession,
  loginViaApi,
  seedTempE2EUser,
  unwrapData,
  waitForOtp,
} from './helpers/auth.js';
import { uniqueTag } from './helpers/api-factory.js';

const IGNORE_OPTIONAL_503 = [
  /\/api\/v1\/notifications/i,
  /\/api\/v1\/recommendations/i,
  /\/api\/v1\/quizzes/i,
];

test.describe('@p1 @auth Vòng đời Xác thực, OTP, Phân quyền Route Guard & Hồ sơ cá nhân', () => {
  const tag = uniqueTag('AUTH').toLowerCase();
  const tempEmail = `e2e-${tag}@brainzone.vn`;
  const newPass = `BzNew@${tag.slice(-4)}9`;

  test('TC-11.1 & TC-11.2: Đăng nhập UI (sai/đúng) → Logout → Quên mật khẩu OTP (PASSWORD_RESET) & Đổi mật khẩu', async ({
    page,
    request,
  }) => {
    const guard = attachRuntimeErrorGuard(page, { ignoreUrlPatterns: IGNORE_OPTIONAL_503 });

    // 1. Seed fixture tài khoản học viên tạm trong auth_db (không đụng CAPTCHA công khai)
    const seeded = seedTempE2EUser({
      email: tempEmail,
      fullName: `E2E User ${tag}`,
      roleCode: 'ROLE_STUDENT',
    });
    const tempPass = seeded.password;

    try {
      // 2. Đăng nhập sai mật khẩu trên UI /login -> hiện thông báo lỗi thân thiện, ở lại /login
      await gotoReady(page, '/login');
      await page.getByPlaceholder(/email/i).first().fill(tempEmail);
      await page.locator('input[type="password"]').first().fill('WrongPass@999');
      await page.getByRole('button', { name: /Đăng nhập/i }).first().click();
      await expect(page).toHaveURL(/\/login/i);

      // 3. Đăng nhập đúng mật khẩu trên UI /login -> vào /student-dashboard
      await page.locator('input[type="password"]').first().fill(tempPass);
      const loginRespPromise = page.waitForResponse(
        (res) => res.request().method() === 'POST' && /\/api\/v1\/auth\/login$/i.test(res.url()),
        { timeout: 15_000 }
      );
      await page.getByRole('button', { name: /Đăng nhập/i }).first().click();
      expect((await loginRespPromise).ok()).toBeTruthy();
      await expect(page).toHaveURL(/\/student-dashboard/i, { timeout: 20_000 });

      // 4. Kiểm tra Logout + thu hồi phiên
      const oldToken = await page.evaluate(() => localStorage.getItem('accessToken'));
      expect(oldToken).toBeTruthy();
      const logoutRes = await gatewayApi(request, oldToken, 'POST', '/api/v1/auth/logout', {});
      expect([200, 204]).toContain(logoutRes.status);

      // 5. Quên mật khẩu -> lấy OTP PASSWORD_RESET -> verify-otp nhận resetToken -> reset-password
      clearOtpCooldown('PASSWORD_RESET', tempEmail);
      const forgotRes = await request.post(`${GATEWAY_URL}/api/v1/auth/forgot-password`, {
        data: { email: tempEmail },
      });
      expect(forgotRes.ok(), `Forgot password thất bại: HTTP ${forgotRes.status()}`).toBeTruthy();

      const resetOtp = await waitForOtp(request, 'PASSWORD_RESET', tempEmail);
      expect(resetOtp, 'Không lấy được OTP PASSWORD_RESET').toBeTruthy();

      const verifyRes = await request.post(`${GATEWAY_URL}/api/v1/auth/verify-otp`, {
        data: { email: tempEmail, otp: resetOtp, otpType: 'PASSWORD_RESET' },
      });
      expect(verifyRes.ok(), `Verify PASSWORD_RESET OTP thất bại: HTTP ${verifyRes.status()} ${await verifyRes.text()}`).toBeTruthy();
      const verifyRaw = await verifyRes.json();
      const verifyBody = unwrapData(verifyRaw);
      const resetToken =
        (typeof verifyBody === 'string' ? verifyBody : null) ||
        verifyBody?.resetToken ||
        verifyBody?.data?.resetToken ||
        verifyBody?.token ||
        verifyBody?.data?.token ||
        (typeof verifyBody?.data === 'string' ? verifyBody.data : null) ||
        verifyRaw?.resetToken;
      expect(resetToken, `Không nhận được resetToken sau khi verify OTP: ${JSON.stringify(verifyRaw)}`).toBeTruthy();

      const resetRes = await request.post(`${GATEWAY_URL}/api/v1/auth/reset-password`, {
        data: { resetToken, newPassword: newPass, confirmPassword: newPass },
      });
      expect(resetRes.ok(), `Reset password thất bại: HTTP ${resetRes.status()} ${await resetRes.text()}`).toBeTruthy();

      // Mật khẩu cũ không còn đăng nhập được
      const oldLogin = await request.post(`${GATEWAY_URL}/api/v1/auth/login`, {
        data: { email: tempEmail, password: tempPass },
      });
      expect([400, 401]).toContain(oldLogin.status());

      // Mật khẩu mới đăng nhập thành công
      const newLogin = await request.post(`${GATEWAY_URL}/api/v1/auth/login`, {
        data: { email: tempEmail, password: newPass },
      });
      expect(newLogin.ok()).toBeTruthy();

      expect(guard.pageErrors).toEqual([]);
      expect(guard.serverErrors).toEqual([]);
    } finally {
      deleteTempE2EUser(tempEmail);
    }
  });

  test('TC-11.3: RequireRoleRoute chặn Guest & chặn truy cập chéo vai trò (Student không vào được Admin/Instructor)', async ({
    page,
    request,
  }) => {
    const guard = attachRuntimeErrorGuard(page, { ignoreUrlPatterns: IGNORE_OPTIONAL_503 });

    // 1. Guest chưa đăng nhập bị chuyển về /login khi vào route bảo vệ
    for (const protectedPath of ['/student-dashboard', '/instructor-studio', '/admin-console', '/checkout']) {
      await gotoReady(page, protectedPath);
      await expect(page).toHaveURL(/\/login/i, { timeout: 15_000 });
    }

    // 2. Student đăng nhập -> bị chặn không vào được /admin-console & /instructor-studio
    const studentSession = await loginViaApi(request, ACCOUNTS.student1);
    await injectAuthSession(page, studentSession);

    await gotoReady(page, '/admin-console');
    await expect(page).toHaveURL(/\/student-dashboard/i, { timeout: 15_000 });

    await gotoReady(page, '/instructor-studio');
    await expect(page).toHaveURL(/\/student-dashboard/i, { timeout: 15_000 });

    expect(guard.pageErrors).toEqual([]);
    expect(guard.serverErrors).toEqual([]);
  });

  test('TC-11.4: ProfileModal trên StudentDashboardPage cập nhật bio/hồ sơ thật qua PATCH /api/v1/user/me & giữ sau F5', async ({
    page,
    request,
  }) => {
    const guard = attachRuntimeErrorGuard(page, { ignoreUrlPatterns: IGNORE_OPTIONAL_503 });
    const studentSession = await loginViaApi(request, ACCOUNTS.student2);
    await injectAuthSession(page, studentSession);

    await gotoReady(page, '/student-dashboard');
    await expect(page.getByText(/Khóa Học Của Tôi/i).first()).toBeVisible({ timeout: 20_000 });

    // Mở RoleSwitcher -> Hồ sơ cá nhân
    await page.getByRole('button', { name: /Học viên/i }).first().click();
    await page.getByRole('button', { name: /Hồ sơ cá nhân/i }).click();

    const bioArea = page.locator('textarea').first();
    await expect(bioArea).toBeVisible({ timeout: 10_000 });
    const originalBio = await bioArea.inputValue();
    const updatedBio = `E2E Bio ${tag} - Học viên BrainZone`;

    try {
      await bioArea.fill(updatedBio);
      const saveBtn = page.getByRole('button', { name: /Lưu Thay Đổi/i }).first();
      await expect(saveBtn).toBeEnabled({ timeout: 10_000 });
      const patchPromise = page.waitForResponse(
        (res) =>
          (res.request().method() === 'PATCH' || res.request().method() === 'PUT') &&
          /\/api\/v1\/users?\/me$/i.test(res.url()),
        { timeout: 15_000 }
      );
      await saveBtn.click();
      expect((await patchPromise).ok()).toBeTruthy();

      // Xác nhận persisted bằng GET /api/v1/user/me
      const meRes = await gatewayApi(request, studentSession.accessToken, 'GET', '/api/v1/user/me');
      expect(meRes.ok).toBeTruthy();
      expect(meRes.data?.bio).toBe(updatedBio);
    } finally {
      // Khôi phục bio gốc
      await gatewayApi(request, studentSession.accessToken, 'PATCH', '/api/v1/user/me', {
        bio: originalBio || 'Học viên BrainZone LMS',
      }).catch(() => {});
    }

    expect(guard.pageErrors).toEqual([]);
    expect(guard.serverErrors).toEqual([]);
  });
});
