import { test, expect } from '@playwright/test';
import { E2E_CONFIG } from '../utils/env.js';
import { authHeaders, loginViaApi, resolveQuizId, unwrapApiData } from '../utils/api.js';

test.describe('Flow 3 [Repeatable]: Quiz Overview, History & Best Score Integrity', () => {
  test('Hiển thị đúng Best Score và khớp lịch sử lượt thi thật từ assessment-service', async ({
    page,
    request
  }) => {
    const session = await loginViaApi(request, E2E_CONFIG.studentEmail, E2E_CONFIG.studentPassword);
    const quizId = await resolveQuizId(request, session.accessToken, E2E_CONFIG.courseId);
    expect(quizId, 'Không tìm thấy quizId từ /progress hoặc E2E_QUIZ_ID').toBeTruthy();

    let overviewData;
    let historyData;

    await test.step('Đối chiếu API thật /overview và /attempts của assessment-service', async () => {
      const [overviewRes, historyRes] = await Promise.all([
        request.get(`${E2E_CONFIG.apiGatewayUrl}/api/v1/quizzes/${quizId}/overview`, {
          headers: authHeaders(session.accessToken)
        }),
        request.get(`${E2E_CONFIG.apiGatewayUrl}/api/v1/quizzes/${quizId}/attempts`, {
          headers: authHeaders(session.accessToken)
        })
      ]);

      expect(overviewRes.ok(), `GET /quizzes/${quizId}/overview lỗi ${overviewRes.status()}`).toBeTruthy();
      expect(historyRes.ok(), `GET /quizzes/${quizId}/attempts lỗi ${historyRes.status()}`).toBeTruthy();

      overviewData = unwrapApiData(await overviewRes.json());
      historyData = unwrapApiData(await historyRes.json());

      const attempts = historyData?.attempts || historyData?.data?.attempts || [];
      if (attempts.length > 0) {
        const maxPercent = Math.max(...attempts.map((a) => Number(a.scorePercent ?? 0)));
        const bestScore = Number(overviewData?.bestScore ?? historyData?.bestScore ?? 0);
        // Khẳng định Best Score luôn giữ điểm cao nhất (không bị ghi đè bởi lượt thi điểm thấp hơn)
        expect(bestScore).toBeGreaterThanOrEqual(maxPercent);
      }
    });

    await test.step('Mở /quiz-room và xác minh UI hiển thị đúng Best Score & số lượt còn lại', async () => {
      const overviewPromise = page.waitForResponse(
        (res) => res.url().includes(`/api/v1/quizzes/${quizId}/overview`) && res.status() === 200
      );

      await page.goto(`/quiz-room?quizId=${quizId}&courseId=${E2E_CONFIG.courseId}`, {
        waitUntil: 'domcontentloaded'
      });
      await overviewPromise;

      // Regression guard cho Bug #4 trong TEST_REPORT.md
      await expect(page.getByText('Nội dung câu hỏi minh họa')).toHaveCount(0);
      await expect(page.getByText(/100\s*\/\s*3/)).toHaveCount(0);

      if (overviewData?.title) {
        await expect(page.getByText(overviewData.title).first()).toBeVisible();
      }
      if (overviewData?.bestScore !== undefined && overviewData?.bestScore !== null) {
        // Thống nhất 100% BE <-> Web <-> Mobile: bestScore hiển thị theo tỷ lệ %
        await expect(page.getByText(`${overviewData.bestScore}%`).first()).toBeVisible();
      }
      if (overviewData?.remainingRetakes !== undefined && overviewData?.maxRetakes !== undefined) {
        await expect(
          page.getByText(new RegExp(`${overviewData.remainingRetakes}\\s*/\\s*${overviewData.maxRetakes}`)).first()
        ).toBeVisible();
      }
    });
  });
});
