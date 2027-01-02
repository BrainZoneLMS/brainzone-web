import { test, expect } from '@playwright/test';
import { E2E_CONFIG } from '../utils/env.js';
import { authHeaders, loginViaApi, resolveQuizId } from '../utils/api.js';

test.describe('Cluster 1 [RBAC & Idempotency]: Auth Guards (401/403) & Idempotent Enroll', () => {
  test('Chặn 401 khi gọi API học viên không có JWT', async ({ request }) => {
    const [meRes, progressRes] = await Promise.all([
      request.get(`${E2E_CONFIG.apiGatewayUrl}/api/v1/me/enrollments`),
      request.get(`${E2E_CONFIG.apiGatewayUrl}/api/v1/courses/${E2E_CONFIG.courseId}/progress`)
    ]);

    expect(meRes.status(), 'GET /me/enrollments không JWT phải bị chặn 401').toBe(401);
    expect(progressRes.status(), 'GET /courses/{id}/progress không JWT phải bị chặn 401').toBe(401);
  });

  test('Chặn 403 khi ROLE_STUDENT gọi API của Admin và Instructor', async ({ request }) => {
    const session = await loginViaApi(request, E2E_CONFIG.studentEmail, E2E_CONFIG.studentPassword);
    const headers = authHeaders(session.accessToken);

    const [adminMetricsRes, instructorBanksRes, createBankRes] = await Promise.all([
      request.get(`${E2E_CONFIG.apiGatewayUrl}/api/v1/enrollments/admin/metrics?range=7d`, { headers }),
      request.get(`${E2E_CONFIG.apiGatewayUrl}/api/v1/instructor/question-banks`, { headers }),
      request.post(`${E2E_CONFIG.apiGatewayUrl}/api/v1/instructor/question-banks`, {
        headers,
        data: { name: 'Unauthorized Bank', description: 'Should be 403' }
      })
    ]);

    expect(adminMetricsRes.status(), 'Student gọi /enrollments/admin/metrics phải bị 403').toBe(403);
    expect(instructorBanksRes.status(), 'Student gọi GET /instructor/question-banks phải bị 403').toBe(403);
    expect(createBankRes.status(), 'Student gọi POST /instructor/question-banks phải bị 403').toBe(403);
  });

  test('Ghi danh lặp lại (POST /courses/{id}/enroll) đảm bảo Idempotent trả 200 OK', async ({ request }) => {
    const session = await loginViaApi(request, E2E_CONFIG.studentEmail, E2E_CONFIG.studentPassword);
    const headers = authHeaders(session.accessToken);

    const enrollAgainRes = await request.post(
      `${E2E_CONFIG.apiGatewayUrl}/api/v1/courses/${E2E_CONFIG.courseId}/enroll`,
      { headers }
    );
    expect(enrollAgainRes.status(), 'Ghi danh lại khóa đã ghi danh phải Idempotent trả 200 OK').toBe(200);

    // Xác minh luôn endpoint /overview cũng chặn 401 khi không có JWT
    const quizId = await resolveQuizId(request, session.accessToken, E2E_CONFIG.courseId);
    if (quizId) {
      const noAuthQuizRes = await request.get(`${E2E_CONFIG.apiGatewayUrl}/api/v1/quizzes/${quizId}/overview`);
      expect(noAuthQuizRes.status(), 'GET /quizzes/{id}/overview không JWT phải bị chặn 401').toBe(401);
    }
  });
});
