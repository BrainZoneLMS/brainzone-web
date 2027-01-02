import { test, expect } from '@playwright/test';
import { E2E_CONFIG } from '../utils/env.js';
import { authHeaders, loginInstructorWithMfa, unwrapApiData } from '../utils/api.js';

/**
 * CLUSTER 6: Admin Enrollment Metrics (GET /api/v1/enrollments/admin/metrics với ROLE_ADMIN)
 * Tự động đọc OTP MFA qua Mailpit (:8025) nếu điền E2E_ADMIN_PASSWORD trong `.env.e2e`.
 */
test.describe('Cluster 6 [Admin Metrics]: Enrollment Platform Metrics (ROLE_ADMIN)', () => {
  test.skip(
    !E2E_CONFIG.adminPassword,
    'Bỏ qua Cụm 6 (Admin Metrics) vì chưa điền E2E_ADMIN_PASSWORD trong .env.e2e'
  );

  test('ROLE_ADMIN gọi GET /api/v1/enrollments/admin/metrics?range=7d trả 200 với dữ liệu thống kê thật', async ({
    request
  }) => {
    const adminSession = await loginInstructorWithMfa(
      request,
      E2E_CONFIG.adminEmail,
      E2E_CONFIG.adminPassword
    );

    const res = await request.get(
      `${E2E_CONFIG.apiGatewayUrl}/api/v1/enrollments/admin/metrics?range=7d`,
      { headers: authHeaders(adminSession.accessToken) }
    );
    expect(res.status(), 'ROLE_ADMIN gọi /enrollments/admin/metrics phải trả HTTP 200').toBe(200);

    const data = unwrapApiData(await res.json());
    expect(data).toBeTruthy();
    expect(Number(data?.totalEnrollments ?? 0)).toBeGreaterThanOrEqual(0);
  });
});
