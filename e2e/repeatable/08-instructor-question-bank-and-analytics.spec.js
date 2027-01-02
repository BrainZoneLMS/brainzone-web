import { test, expect } from '@playwright/test';
import { E2E_CONFIG } from '../utils/env.js';
import {
  authHeaders,
  loginInstructorWithMfa,
  loginViaApi,
  resolveQuizId,
  seedBrowserSession,
  unwrapApiData
} from '../utils/api.js';

/**
 * CLUSTER 4: Miền Giảng viên của assessment-service (UC-INS-05, UC-INS-06, UC-INS-10)
 * Yêu cầu:
 * - Chạy bản 16GB (`start-services.bat`) để có Mailpit (:8025) đọc OTP MFA tự động.
 * - Điền E2E_INSTRUCTOR_EMAIL & E2E_INSTRUCTOR_PASSWORD trong `.env.e2e`.
 */
test.describe('Cluster 4 [Instructor Assessment]: Question Bank, 3 Question Types CRUD & Quiz Analytics', () => {
  test.skip(
    !E2E_CONFIG.instructorPassword,
    'Bỏ qua Cụm 4 (Instructor) vì chưa điền E2E_INSTRUCTOR_PASSWORD trong .env.e2e'
  );

  test('UC-INS-05/06/10: Đăng nhập MFA (Mailpit), CRUD Ngân hàng & 3 dạng câu hỏi, xem Quiz Detail & Analytics', async ({
    browser,
    request
  }) => {
    const instructorSession = await loginInstructorWithMfa(
      request,
      E2E_CONFIG.instructorEmail,
      E2E_CONFIG.instructorPassword
    );
    const headers = authHeaders(instructorSession.accessToken);
    const createdQuestionIds = [];
    let bankId = '';

    try {
      await test.step('UC-INS-05: Tạo & tra cứu Ngân hàng câu hỏi (POST/GET /instructor/question-banks)', async () => {
        const bankName = `E2E Bank ${Date.now()}`;
        const createBankRes = await request.post(
          `${E2E_CONFIG.apiGatewayUrl}/api/v1/instructor/question-banks`,
          {
            headers,
            data: {
              name: bankName,
              description: 'Ngân hàng kiểm thử tự động E2E (sẽ dọn sạch câu hỏi sau khi chạy)'
            }
          }
        );
        expect(createBankRes.status(), 'POST /instructor/question-banks phải trả 201').toBe(201);
        const bank = unwrapApiData(await createBankRes.json());
        bankId = bank?.id;
        expect(bankId).toBeTruthy();

        const listRes = await request.get(`${E2E_CONFIG.apiGatewayUrl}/api/v1/instructor/question-banks`, {
          headers
        });
        expect(listRes.status()).toBe(200);

        const detailRes = await request.get(
          `${E2E_CONFIG.apiGatewayUrl}/api/v1/instructor/question-banks/${bankId}`,
          { headers }
        );
        expect(detailRes.status()).toBe(200);
      });

      await test.step('UC-INS-05: Tạo đủ 3 dạng câu hỏi (SINGLE_CHOICE, MULTIPLE_CHOICE, TRUE_FALSE) & Cập nhật (PUT)', async () => {
        const payloads = [
          {
            bankId,
            questionText: '[E2E] Spring Boot mặc định chạy nhúng server nào?',
            questionType: 'SINGLE_CHOICE',
            defaultPoints: 1.0,
            explanation: 'Spring Boot starter-web dùng Tomcat mặc định.',
            answers: [
              { answerText: 'Apache Tomcat', isCorrect: true, displayOrder: 1 },
              { answerText: 'Nginx', isCorrect: false, displayOrder: 2 }
            ]
          },
          {
            bankId,
            questionText: '[E2E] Chọn các thành phần thuộc kiến trúc BrainZone Microservices:',
            questionType: 'MULTIPLE_CHOICE',
            defaultPoints: 1.0,
            explanation: 'BrainZone dùng Redis và RabbitMQ.',
            answers: [
              { answerText: 'Redis Mutex', isCorrect: true, displayOrder: 1 },
              { answerText: 'RabbitMQ Event Bus', isCorrect: true, displayOrder: 2 },
              { answerText: 'Oracle WebLogic', isCorrect: false, displayOrder: 3 }
            ]
          },
          {
            bankId,
            questionText: '[E2E] Single Active Stream trả HTTP 409 khi phát song song 2 thiết bị?',
            questionType: 'TRUE_FALSE',
            defaultPoints: 1.0,
            explanation: 'Đúng theo BR-STREAM-01.',
            answers: [
              { answerText: 'Đúng', isCorrect: true, displayOrder: 1 },
              { answerText: 'Sai', isCorrect: false, displayOrder: 2 }
            ]
          }
        ];

        for (const payload of payloads) {
          const res = await request.post(`${E2E_CONFIG.apiGatewayUrl}/api/v1/instructor/questions`, {
            headers,
            data: payload
          });
          expect(res.status(), `Tạo câu hỏi ${payload.questionType} phải trả 201`).toBe(201);
          const created = unwrapApiData(await res.json());
          expect(created?.id).toBeTruthy();
          createdQuestionIds.push(created.id);
        }

        // Cập nhật câu hỏi đầu tiên (PUT /api/v1/instructor/questions/{id})
        const firstId = createdQuestionIds[0];
        const updateRes = await request.put(
          `${E2E_CONFIG.apiGatewayUrl}/api/v1/instructor/questions/${firstId}`,
          {
            headers,
            data: {
              questionText: '[E2E Updated] Spring Boot starter-web mặc định dùng server nào?',
              questionType: 'SINGLE_CHOICE',
              defaultPoints: 1.0,
              explanation: 'Đã cập nhật qua E2E test.',
              answers: [
                { answerText: 'Apache Tomcat', isCorrect: true, displayOrder: 1 },
                { answerText: 'IIS', isCorrect: false, displayOrder: 2 }
              ]
            }
          }
        );
        expect(updateRes.status(), 'PUT /instructor/questions/{id} phải trả 200').toBe(200);
      });

      await test.step('UC-INS-06 & UC-INS-10: Xem chi tiết Quiz đã phát hành & Thống kê phổ điểm (/analytics)', async () => {
        // Lấy quizId từ khóa học chuẩn của hệ thống
        const studentSession = await loginViaApi(request, E2E_CONFIG.studentEmail, E2E_CONFIG.studentPassword);
        const quizId = await resolveQuizId(request, studentSession.accessToken, E2E_CONFIG.courseId);
        expect(quizId, 'Không tìm thấy quizId').toBeTruthy();

        const [quizDetailRes, analyticsRes] = await Promise.all([
          request.get(`${E2E_CONFIG.apiGatewayUrl}/api/v1/instructor/quizzes/${quizId}`, { headers }),
          request.get(`${E2E_CONFIG.apiGatewayUrl}/api/v1/instructor/quizzes/${quizId}/analytics`, { headers })
        ]);

        expect(quizDetailRes.status(), 'GET /instructor/quizzes/{id} phải trả 200').toBe(200);
        expect(analyticsRes.status(), 'GET /instructor/quizzes/{id}/analytics phải trả 200').toBe(200);

        const quizDetail = unwrapApiData(await quizDetailRes.json());
        const analytics = unwrapApiData(await analyticsRes.json());

        expect(quizDetail?.status).toBe('PUBLISHED');
        expect(Number(analytics?.totalAttempts ?? 0)).toBeGreaterThanOrEqual(0);
      });

      await test.step('Mở giao diện /instructor-studio bằng phiên Giảng viên thật (chụp ảnh & quay video)', async () => {
        const ctx = await browser.newContext();
        try {
          const page = await ctx.newPage();
          await seedBrowserSession(page, instructorSession, `e2e-instructor-${Date.now()}`);
          await page.goto('/instructor-studio', { waitUntil: 'networkidle' });
          await expect(page).toHaveURL(/\/instructor-studio/);
        } finally {
          await ctx.close();
        }
      });
    } finally {
      // Dọn sạch các câu hỏi E2E tạm (DELETE /api/v1/instructor/questions/{id} -> 204)
      for (const qId of createdQuestionIds) {
        const delRes = await request.delete(
          `${E2E_CONFIG.apiGatewayUrl}/api/v1/instructor/questions/${qId}`,
          { headers }
        );
        expect(delRes.status(), `Xóa mềm câu hỏi ${qId} phải trả 204`).toBe(204);
      }
    }
  });
});
