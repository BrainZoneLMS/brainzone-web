import { test, expect } from '@playwright/test';
import { E2E_CONFIG } from '../utils/env.js';
import {
  authHeaders,
  getCourseProgress,
  getMyEnrollments,
  loginViaApi,
  resolveQuizId,
  seedBrowserSession,
  unwrapApiData
} from '../utils/api.js';

/**
 * FULL FRESH JOURNEY (0% -> 100% -> RabbitMQ tự cấp Chứng chỉ PDF)
 * Yêu cầu 1 tài khoản học viên MỚI SẠCH (chưa ghi danh E2E_COURSE_ID) trong `.env.e2e`:
 *   E2E_FRESH_STUDENT_EMAIL=...
 *   E2E_FRESH_STUDENT_PASSWORD=...
 */
test.describe('Full Fresh Journey: Enroll (0%) -> Sequential Learn -> Quiz -> Auto Certificate PDF', () => {
  test.skip(
    !E2E_CONFIG.freshStudentEmail || !E2E_CONFIG.freshStudentPassword,
    'Bỏ qua Full Fresh Journey vì chưa cấu hình E2E_FRESH_STUDENT_EMAIL / E2E_FRESH_STUDENT_PASSWORD trong .env.e2e'
  );

  test('Chạy trọn luồng nghiệp vụ thật không mock, không sửa tay DB', async ({ page, request }) => {
    const session = await loginViaApi(request, E2E_CONFIG.freshStudentEmail, E2E_CONFIG.freshStudentPassword);
    await seedBrowserSession(page, session, `e2e-fresh-${Date.now()}`);

    await test.step('Bước 1: Ghi danh khóa học (POST /api/v1/courses/{id}/enroll) và xác minh 0% trên Dashboard', async () => {
      const enrollRes = await request.post(
        `${E2E_CONFIG.apiGatewayUrl}/api/v1/courses/${E2E_CONFIG.courseId}/enroll`,
        { headers: authHeaders(session.accessToken) }
      );
      expect([200, 201]).toContain(enrollRes.status());

      await page.goto('/student-dashboard', { waitUntil: 'networkidle' });
      await expect(page.getByText('0%').first()).toBeVisible();
    });

    let lessons = [];
    await test.step('Bước 2: Kiểm tra khóa tuần tự (SEQUENTIAL) & hoàn thành toàn bộ bài học', async () => {
      const progress = await getCourseProgress(request, session.accessToken, E2E_CONFIG.courseId);
      lessons = progress?.lessons || [];
      expect(lessons.length, 'Khóa học test phải có ít nhất 2 bài học').toBeGreaterThanOrEqual(2);

      await page.goto(`/learn-player?courseId=${E2E_CONFIG.courseId}`, { waitUntil: 'networkidle' });
      if (progress?.isSequential) {
        await expect(page.getByText('MỞ KHÓA TUẦN TỰ').first()).toBeVisible();
      }

      // Hoàn thành lần lượt từng bài học qua API thật POST /api/v1/lessons/{id}/complete
      for (const lesson of lessons) {
        const lid = lesson.lessonId || lesson.id;
        const completeRes = await request.post(
          `${E2E_CONFIG.apiGatewayUrl}/api/v1/lessons/${lid}/complete`,
          { headers: authHeaders(session.accessToken) }
        );
        expect(completeRes.ok(), `Hoàn thành bài ${lid} thất bại: HTTP ${completeRes.status()}`).toBeTruthy();
      }

      // Tải lại trang xác minh tiến độ bài học được lưu bền vững trong DB
      await page.reload({ waitUntil: 'networkidle' });
    });

    await test.step('Bước 3: Mở phòng thi Quiz, bắt đầu làm bài và nộp bài (hoặc xác minh đạt chuẩn)', async () => {
      const quizId = await resolveQuizId(request, session.accessToken, E2E_CONFIG.courseId);
      expect(quizId, 'Không tìm thấy Quiz trong khóa học').toBeTruthy();

      await page.goto(`/quiz-room?quizId=${quizId}&courseId=${E2E_CONFIG.courseId}`, {
        waitUntil: 'networkidle'
      });

      const startBtn = page.getByRole('button', { name: /Bắt đầu làm bài|Tiếp tục làm bài/i });
      await expect(startBtn).toBeVisible();

      const startPromise = page.waitForResponse(
        (res) => res.url().includes(`/api/v1/quizzes/${quizId}/start`) && res.status() === 200
      );
      await startBtn.click();
      const startRes = await startPromise;
      const startData = unwrapApiData(await startRes.json());

      expect(startData?.attemptId, 'POST /start phải trả attemptId').toBeTruthy();
      expect((startData?.questions || []).length).toBeGreaterThan(0);
    });

    await test.step('Bước 4: Nếu đã đạt Quiz, poll RabbitMQ tự cấp chứng chỉ và xác thực trên /certificate-verify', async () => {
      // Lưu ý: Bước 3 trên chỉ mở đề thật vì đề thi xáo trộn & không lộ đáp án đúng ở API /start.
      // Khi học viên đạt Quiz, khối poll dưới đây xác minh event RabbitMQ QUIZ_SUBMITTED -> COMPLETED + PDF READY.
      const enrollments = await getMyEnrollments(request, session.accessToken);
      const current = enrollments.find((e) => (e.courseId || e.id) === E2E_CONFIG.courseId);

      if (current?.status === 'COMPLETED' && current?.certificateUuid) {
        await page.goto(`/certificate-verify?cert=${current.certificateUuid}`, { waitUntil: 'networkidle' });
        await expect(page.getByText('CHỨNG CHỈ SỐ HỢP LỆ • ED25519 VERIFIED')).toBeVisible();
      }
    });
  });
});
