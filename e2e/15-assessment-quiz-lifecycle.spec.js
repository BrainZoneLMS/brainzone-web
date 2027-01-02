import { test, expect } from '@playwright/test';
import {
  ACCOUNTS,
  attachRuntimeErrorGuard,
  gatewayApi,
  gotoReady,
  injectAuthSession,
  loginViaApi,
} from './helpers/auth.js';
import {
  cleanupCourseSafe,
  createDraftCourseWithCurriculum,
  enrollStudentViaApi,
  publishCourseViaApi,
  uniqueTag,
} from './helpers/api-factory.js';

test.describe('@p2 @assessment Vòng đời Khảo thí (Question Bank → Quiz → QuizRoom UI → Analytics & RBAC)', () => {
  let instructorSession;
  let adminSession;
  let student1Session;
  let student2Session;
  let courseId;
  let chapterId;
  let quizId;
  const createdCourseIds = [];

  test.beforeAll(async ({ request }) => {
    instructorSession = await loginViaApi(request, ACCOUNTS.instructor);
    adminSession = await loginViaApi(request, ACCOUNTS.admin);
    student1Session = await loginViaApi(request, ACCOUNTS.student1);
    student2Session = await loginViaApi(request, ACCOUNTS.student2);

    const tag = uniqueTag('QUIZ');
    const created = await createDraftCourseWithCurriculum(request, instructorSession.accessToken, {
      tag,
      title: `E2E Quiz Course ${tag}`,
      isFree: true,
      price: 0,
      includeVideo: false,
      includeReading: true,
    });
    courseId = created.courseId;
    chapterId = created.chapterId;
    createdCourseIds.push(courseId);
    await publishCourseViaApi(request, instructorSession.accessToken, adminSession.accessToken, courseId);
    expect(chapterId).toBeTruthy();

    // 1. Giảng viên tạo Question Bank
    const bankRes = await gatewayApi(
      request,
      instructorSession.accessToken,
      'POST',
      '/api/v1/instructor/question-banks',
      {
        name: `E2E Bank ${tag}`,
        description: 'Ngân hàng câu hỏi tự động E2E P2',
      }
    );
    expect([200, 201]).toContain(bankRes.status);
    const bankId = bankRes.data?.id;
    expect(bankId).toBeTruthy();

    // 2. Tạo 2 câu hỏi SINGLE_CHOICE trong ngân hàng
    const q1Res = await gatewayApi(
      request,
      instructorSession.accessToken,
      'POST',
      '/api/v1/instructor/questions',
      {
        bankId,
        questionText: `[${tag}] HTTP status code nào đại diện cho Forbidden?`,
        questionType: 'SINGLE_CHOICE',
        defaultPoints: 5,
        explanation: '403 Forbidden biểu thị người dùng đã xác thực nhưng không đủ quyền.',
        answers: [
          { answerText: '403 Forbidden', isCorrect: true, displayOrder: 1 },
          { answerText: '200 OK', isCorrect: false, displayOrder: 2 },
          { answerText: '404 Not Found', isCorrect: false, displayOrder: 3 },
        ],
      }
    );
    expect([200, 201]).toContain(q1Res.status);
    const q1Id = q1Res.data?.id;

    const q2Res = await gatewayApi(
      request,
      instructorSession.accessToken,
      'POST',
      '/api/v1/instructor/questions',
      {
        bankId,
        questionText: `[${tag}] Thuật toán chữ ký số được BrainZone dùng cho chứng chỉ là gì?`,
        questionType: 'SINGLE_CHOICE',
        defaultPoints: 5,
        explanation: 'BrainZone ký chứng chỉ bằng Ed25519.',
        answers: [
          { answerText: 'Ed25519', isCorrect: true, displayOrder: 1 },
          { answerText: 'MD5', isCorrect: false, displayOrder: 2 },
          { answerText: 'ROT13', isCorrect: false, displayOrder: 3 },
        ],
      }
    );
    expect([200, 201]).toContain(q2Res.status);
    const q2Id = q2Res.data?.id;

    // 3. Tạo Quiz gắn với chapterId & 2 câu hỏi
    const quizRes = await gatewayApi(
      request,
      instructorSession.accessToken,
      'POST',
      '/api/v1/instructor/quizzes',
      {
        courseId,
        chapterId,
        title: `E2E Quiz ${tag}`,
        description: 'Bài thi kiểm chứng luồng Assessment P2',
        durationMinutes: 15,
        passingScorePercent: 50,
        maxRetakes: 2,
        questionAssignments: [
          { questionId: q1Id, questionOrder: 1, points: 5 },
          { questionId: q2Id, questionOrder: 2, points: 5 },
        ],
      }
    );
    expect([200, 201]).toContain(quizRes.status);
    quizId = quizRes.data?.id;
    expect(quizId).toBeTruthy();

    // 4. Phát hành Quiz (PUBLISH)
    const pubRes = await gatewayApi(
      request,
      instructorSession.accessToken,
      'POST',
      `/api/v1/instructor/quizzes/${quizId}/publish`
    );
    expect(pubRes.ok).toBeTruthy();

    // 5. Ghi danh student1 vào khóa học
    await enrollStudentViaApi(request, student1Session.accessToken, courseId);
  });

  test.afterAll(async ({ request }) => {
    for (const id of createdCourseIds) {
      await cleanupCourseSafe(request, adminSession.accessToken, id).catch(() => {});
    }
  });

  test('TC-15.1: Học viên làm bài trên /quiz-room (Start → Chọn đáp án & Auto Draft-Save → Submit → Review + Analytics)', async ({
    page,
    request,
  }) => {
    const guard = attachRuntimeErrorGuard(page);
    await injectAuthSession(page, student1Session);

    await gotoReady(page, `/quiz-room?quizId=${quizId}&courseId=${courseId}`);
    await expect(page.getByText(/Sẵn sàng chinh phục bài kiểm tra/i)).toBeVisible({ timeout: 20_000 });

    // Bấm Bắt đầu làm bài -> gọi POST /api/v1/quizzes/{id}/start
    const startRespPromise = page.waitForResponse(
      (res) => res.request().method() === 'POST' && res.url().includes(`/api/v1/quizzes/${quizId}/start`),
      { timeout: 20_000 }
    );
    await page.getByRole('button', { name: /Bắt đầu làm bài|Tiếp tục làm bài/i }).first().click();
    const startResp = await startRespPromise;
    expect(startResp.ok(), `Start quiz thất bại: HTTP ${startResp.status()}`).toBeTruthy();

    // Đợi giao diện phòng thi hiển thị câu hỏi 01 / 02
    await expect(page.getByText(/CÂU HỎI 01 \/ 02/i)).toBeVisible({ timeout: 15_000 });

    // Chọn đáp án đúng ở câu hiện tại (tự động nhận diện vì Fisher-Yates xáo trộn thứ tự)
    const selectCorrectForCurrent = async () => {
      const opt403 = page.getByText('403 Forbidden', { exact: true });
      const optEd = page.getByText('Ed25519', { exact: true });
      if (await opt403.isVisible().catch(() => false)) {
        await opt403.click();
      } else {
        await expect(optEd).toBeVisible({ timeout: 10_000 });
        await optEd.click();
      }
    };

    await selectCorrectForCurrent();
    await expect(page.getByText(/1 \/ 2 câu/i)).toBeVisible({ timeout: 10_000 });

    // Chuyển sang câu 2 và chọn đáp án đúng
    await page.getByRole('button', { name: /Câu tiếp theo/i }).click();
    await expect(page.getByText(/CÂU HỎI 02 \/ 02/i)).toBeVisible({ timeout: 10_000 });
    await selectCorrectForCurrent();
    await expect(page.getByText(/2 \/ 2 câu/i)).toBeVisible({ timeout: 10_000 });

    // Nộp bài thi -> Xác nhận nộp bài
    await page.getByRole('button', { name: /Nộp bài thi/i }).first().click();
    await expect(page.getByText(/Xác nhận nộp bài thi\?/i)).toBeVisible({ timeout: 10_000 });

    const submitPromise = page.waitForResponse(
      (res) => res.request().method() === 'POST' && /\/api\/v1\/quizzes\/attempts\/.+\/submit/i.test(res.url()),
      { timeout: 20_000 }
    );
    await page.getByRole('button', { name: /^Nộp bài thi$/i }).last().click();
    const submitResp = await submitPromise;
    expect(submitResp.ok(), `Submit quiz thất bại: HTTP ${submitResp.status()}`).toBeTruthy();

    // Xác minh kết quả đạt 100% hiển thị
    await expect(page.getByText(/100%|Chúc mừng|Đạt yêu cầu/i).first()).toBeVisible({ timeout: 15_000 });

    // Kiểm tra Lịch sử làm bài (Student API) & Analytics (Instructor API)
    const historyRes = await gatewayApi(
      request,
      student1Session.accessToken,
      'GET',
      `/api/v1/quizzes/${quizId}/attempts`
    );
    expect(historyRes.ok).toBeTruthy();
    const histData = historyRes.data?.data || historyRes.data;
    expect(histData?.hasPassed).toBe(true);
    expect((histData?.attempts || []).length).toBeGreaterThanOrEqual(1);

    const analyticsRes = await gatewayApi(
      request,
      instructorSession.accessToken,
      'GET',
      `/api/v1/instructor/quizzes/${quizId}/analytics`
    );
    expect(analyticsRes.ok).toBeTruthy();
    expect(Number(analyticsRes.data?.totalAttempts || 0)).toBeGreaterThanOrEqual(1);
    expect(Number(analyticsRes.data?.totalPassed || 0)).toBeGreaterThanOrEqual(1);

    expect(guard.pageErrors).toEqual([]);
    expect(guard.serverErrors).toEqual([]);
  });

  test('TC-15.2: Bảo mật RBAC Assessment — Học viên bị chặn 403 khi tạo ngân hàng câu hỏi hoặc thi khóa chưa ghi danh', async ({
    request,
  }) => {
    // Student1 không được tạo Question Bank
    const studentBankRes = await gatewayApi(
      request,
      student1Session.accessToken,
      'POST',
      '/api/v1/instructor/question-banks',
      { name: 'Illegal Student Bank' }
    );
    expect([401, 403]).toContain(studentBankRes.status);

    // Student2 (chưa ghi danh khóa E2E này) không được start Quiz
    const unenrolledStart = await gatewayApi(
      request,
      student2Session.accessToken,
      'POST',
      `/api/v1/quizzes/${quizId}/start`
    );
    expect([403, 404]).toContain(unenrolledStart.status);
  });
});
