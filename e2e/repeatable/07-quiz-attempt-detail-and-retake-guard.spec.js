import { test, expect } from '@playwright/test';
import { E2E_CONFIG } from '../utils/env.js';
import { authHeaders, loginViaApi, resolveQuizId, unwrapApiData } from '../utils/api.js';

test.describe('Cluster 3 [Assessment Edge Cases]: Attempt Review Details & Retake Limit Guard', () => {
  test('Xem chi tiết lời giải bài thi đã nộp & chặn thi vượt quá maxRetakes', async ({ request }) => {
    const session = await loginViaApi(request, E2E_CONFIG.studentEmail, E2E_CONFIG.studentPassword);
    const headers = authHeaders(session.accessToken);

    const quizId = await resolveQuizId(request, session.accessToken, E2E_CONFIG.courseId);
    expect(quizId, 'Không tìm thấy quizId từ /progress hoặc E2E_QUIZ_ID').toBeTruthy();

    const [overviewRes, historyRes] = await Promise.all([
      request.get(`${E2E_CONFIG.apiGatewayUrl}/api/v1/quizzes/${quizId}/overview`, { headers }),
      request.get(`${E2E_CONFIG.apiGatewayUrl}/api/v1/quizzes/${quizId}/attempts`, { headers })
    ]);
    expect(overviewRes.ok()).toBeTruthy();
    expect(historyRes.ok()).toBeTruthy();

    const overview = unwrapApiData(await overviewRes.json());
    const history = unwrapApiData(await historyRes.json());
    const attempts = history?.attempts || history?.data?.attempts || [];

    await test.step('GET /api/v1/quizzes/attempts/{attemptId} trả đầy đủ reviewDetails và đáp án đúng', async () => {
      expect(attempts.length, 'Cần có ít nhất 1 lượt thi đã nộp để kiểm tra chi tiết lời giải').toBeGreaterThan(0);
      const completedAttempt = attempts.find((a) => a.status !== 'IN_PROGRESS') || attempts[0];
      const attemptId = completedAttempt.attemptId || completedAttempt.id;

      const detailRes = await request.get(
        `${E2E_CONFIG.apiGatewayUrl}/api/v1/quizzes/attempts/${attemptId}`,
        { headers }
      );
      expect(detailRes.status()).toBe(200);
      const detail = unwrapApiData(await detailRes.json());

      expect(detail?.attemptId).toBe(attemptId);
      expect(Array.isArray(detail?.reviewDetails)).toBeTruthy();
      expect(detail.reviewDetails.length).toBeGreaterThan(0);

      for (const item of detail.reviewDetails) {
        expect(item.questionText).toBeTruthy();
        expect(Array.isArray(item.correctAnswerIds)).toBeTruthy();
        expect(item.correctAnswerIds.length).toBeGreaterThan(0);
        expect(typeof item.isCorrect).toBe('boolean');
      }
    });

    await test.step('Nếu đã hết lượt thi (remainingRetakes = 0), POST /start phải bị chặn đúng luật maxRetakes', async () => {
      if (Number(overview?.remainingRetakes ?? 1) === 0 && !overview?.activeAttemptId) {
        const startBlockedRes = await request.post(
          `${E2E_CONFIG.apiGatewayUrl}/api/v1/quizzes/${quizId}/start`,
          { headers }
        );
        expect(
          startBlockedRes.status(),
          `Hết lượt thi phải bị assessment-service chặn HTTP 422 (Unprocessable Entity), nhận được ${startBlockedRes.status()}`
        ).toBe(422);
      }
    });
  });
});
