import { test, expect } from '@playwright/test';
import {
  ACCOUNTS,
  attachRuntimeErrorGuard,
  gatewayApi,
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
import { LearnPlayerPage } from './pages/LearnPlayerPage.po.js';
import { InstructorStudioPage } from './pages/InstructorStudioPage.po.js';

const STUDIO_IGNORE_URLS = [
  /\/api\/v1\/instructor\/question-banks/i,
  /\/api\/v1\/notifications/i,
  /\/api\/v1\/recommendations/i,
];

test.describe('@critical @community Q&A 2 cấp, Pin/Resolve & Bản tin khóa học (Announcements)', () => {
  test('TC-06.1..06.4: Chống double-call Q&A, Full UI Q&A 2 học viên + Instructor Pin/Resolve, Edit/Delete & Announcements CRUD', async ({
    browser,
    page,
    request,
  }) => {
    const tag = uniqueTag('QA');
    const adminSession = await loginViaApi(request, ACCOUNTS.admin);
    const instructorSession = await loginViaApi(request, ACCOUNTS.instructor);
    const student1Session = await loginViaApi(request, ACCOUNTS.student1);
    const student2Session = await loginViaApi(request, ACCOUNTS.student2);

    // Tạo khóa học PUBLISHED riêng (2 bài READING) để chuyển bài & test Q&A/Announcements hoàn toàn cô lập
    const seeded = await createDraftCourseWithCurriculum(request, instructorSession.accessToken, {
      tag,
      title: `E2E Community QA ${tag}`,
      isFree: true,
      price: 0,
      includeVideo: false,
      includeReading: true,
    });
    const r2Res = await gatewayApi(
      request,
      instructorSession.accessToken,
      'POST',
      `/api/v1/instructor/chapters/${seeded.chapterId}/lessons`,
      {
        title: `Bài 2: Thực Hành ${tag}`,
        lessonType: 'READING',
        isFreePreview: false,
        sortOrder: 2,
        readingContent: `Nội dung bài 2 E2E ${tag}.`,
        readingEstimatedMinutes: 6,
      }
    );
    expect(r2Res.ok, `Tạo bài Reading 2 thất bại: ${JSON.stringify(r2Res.body)}`).toBeTruthy();
    const lesson1Id = seeded.lessons[0].id;
    const lesson2Id = r2Res.data?.id || r2Res.data?.lessonId;

    await publishCourseViaApi(request, instructorSession.accessToken, adminSession.accessToken, seeded.courseId);

    const courseId = seeded.courseId;
    const courseTitle = seeded.title;

    await enrollStudentViaApi(request, student1Session.accessToken, courseId);
    await enrollStudentViaApi(request, student2Session.accessToken, courseId);
    // Hoàn thành bài 1 (Reading) qua API chuẩn để mở khóa bài 2 trên LearnPlayerPage
    const complete1 = await gatewayApi(request, student1Session.accessToken, 'POST', `/api/v1/lessons/${lesson1Id}/complete`);
    expect(complete1.ok, `Hoàn thành bài 1 thất bại: HTTP ${complete1.status}`).toBeTruthy();

    const student2Context = await browser.newContext();
    const student2Page = await student2Context.newPage();
    const instructorContext = await browser.newContext();
    const instructorPage = await instructorContext.newPage();

    const s1Guard = attachRuntimeErrorGuard(page, { ignoreUrlPatterns: STUDIO_IGNORE_URLS });
    const s2Guard = attachRuntimeErrorGuard(student2Page, { ignoreUrlPatterns: STUDIO_IGNORE_URLS });
    const insGuard = attachRuntimeErrorGuard(instructorPage, { ignoreUrlPatterns: STUDIO_IGNORE_URLS });

    let threadId = null;

    try {
      // =========================================================================
      // TC-06.1: Chống gọi trùng API Q&A khi chuyển bài trên LearnPlayerPage
      // =========================================================================
      const threadCallsByLesson = new Map();
      page.on('request', (req) => {
        const match = req.url().match(/\/api\/v1\/lessons\/([0-9a-f-]+)\/qa\/threads/i);
        if (match && req.method() === 'GET') {
          const lid = match[1];
          threadCallsByLesson.set(lid, (threadCallsByLesson.get(lid) || 0) + 1);
        }
      });

      await injectAuthSession(page, student1Session);
      const s1Player = new LearnPlayerPage(page);
      await s1Player.goto(courseId, lesson1Id);
      await expect(page.getByText(`Reading ${tag}`).first()).toBeVisible({ timeout: 20_000 });
      // Chờ enrollment-status & progress tải xong (50%) để đảm bảo bài 2 đã mở khóa trên UI
      await expect(page.getByText(/Tiến độ khóa học:\s*50%/i)).toBeVisible({ timeout: 15_000 });

      // Chuyển sang Bài 2 rồi quay lại Bài 1
      await page.getByText(`Thực Hành ${tag}`).last().click();
      await expect(page).toHaveURL(new RegExp(`lessonId=${lesson2Id}`), { timeout: 10_000 });
      await expect(page.getByRole('heading', { name: new RegExp(`Thực Hành ${tag}`) })).toBeVisible({ timeout: 15_000 });

      await page.getByText(`Reading ${tag}`).last().click();
      await expect(page).toHaveURL(new RegExp(`lessonId=${lesson1Id}`), { timeout: 10_000 });

      expect(
        threadCallsByLesson.get(lesson1Id) || 0,
        `API threads cho bài 1 chỉ được gọi <= 1 lần (thực tế: ${threadCallsByLesson.get(lesson1Id)})`
      ).toBeLessThanOrEqual(1);
      expect(
        threadCallsByLesson.get(lesson2Id) || 0,
        `API threads cho bài 2 chỉ được gọi <= 1 lần (thực tế: ${threadCallsByLesson.get(lesson2Id)})`
      ).toBeLessThanOrEqual(1);

      // =========================================================================
      // TC-06.2: Full UI Q&A (student1 hỏi -> student2 đáp + nested reply -> Instructor Pin & Resolve)
      // =========================================================================
      const questionTitle = `Câu hỏi kiến trúc ${tag}`;
      const questionBody = `Làm sao cấu hình idempotency cho consumer trong ${tag}?`;
      threadId = await s1Player.askQuestion({ title: questionTitle, body: questionBody });
      expect(threadId, 'Tạo câu hỏi Q&A phải trả về threadId').toBeTruthy();

      // student2 mở LearnPlayerPage và trả lời trực tiếp trên UI
      await injectAuthSession(student2Page, student2Session);
      const s2Player = new LearnPlayerPage(student2Page);
      await s2Player.goto(courseId, lesson1Id);
      await s2Player.openQaTab();
      const s2ReplyBody = `Bạn nên dùng bảng consumed_events với unique event_id (${tag})`;
      await s2Player.replyToThread(questionTitle, s2ReplyBody);

      // Lấy answerId của student2 và tạo phản hồi cấp 2 (nested parentId) qua API để kiểm chứng cây 2 cấp
      const threadDetailRes = await gatewayApi(
        request,
        student1Session.accessToken,
        'GET',
        `/api/v1/qa/threads/${threadId}`
      );
      expect(threadDetailRes.ok).toBeTruthy();
      const rootAnswers = threadDetailRes.data?.answers || [];
      expect(rootAnswers.length).toBeGreaterThanOrEqual(1);
      const s2RootAnswerId = rootAnswers[0].id || rootAnswers[0].answerId;

      const nestedReplyText = `Cảm ơn bạn, mình sẽ thêm unique index ngay (${tag})`;
      const nestedRes = await gatewayApi(
        request,
        student1Session.accessToken,
        'POST',
        `/api/v1/qa/threads/${threadId}/answers`,
        { content: nestedReplyText, parentId: s2RootAnswerId }
      );
      expect(nestedRes.ok, `Tạo phản hồi cấp 2 thất bại: ${JSON.stringify(nestedRes.body)}`).toBeTruthy();

      // Instructor mở InstructorStudioPage -> chọn khóa học -> tab Hỏi đáp học viên -> trả lời, Pin & Resolve trên UI
      await injectAuthSession(instructorPage, instructorSession);
      const studio = new InstructorStudioPage(instructorPage);
      await studio.goto();
      await studio.selectCourseByTitle(courseTitle);
      await studio.openTab(/Hỏi đáp học viên/i);

      const insThreadCard = instructorPage.getByTestId('instructor-qa-thread').filter({ hasText: questionBody }).first();
      await expect(insThreadCard).toBeVisible({ timeout: 15_000 });

      const instructorReplyBody = `Chính xác! Kết hợp Outbox + consumed_events là chuẩn mực (${tag})`;
      await insThreadCard.getByPlaceholder(/Nhập câu trả lời chuyên sâu/i).fill(instructorReplyBody);
      const insReplyResp = instructorPage.waitForResponse(
        (res) => res.request().method() === 'POST' && /\/api\/v1\/qa\/threads\/[^/]+\/answers/i.test(res.url()),
        { timeout: 15_000 }
      );
      await insThreadCard.getByRole('button', { name: /Gửi Phản Hồi/i }).click();
      expect((await insReplyResp).ok()).toBeTruthy();
      await expect(insThreadCard.getByText(instructorReplyBody)).toBeVisible({ timeout: 15_000 });

      // Pin & Resolve trên UI
      const pinResp = instructorPage.waitForResponse(
        (res) => res.request().method() === 'PATCH' && /\/api\/v1\/instructor\/qa\/threads\/[^/]+\/pin/i.test(res.url()),
        { timeout: 15_000 }
      );
      await insThreadCard.getByRole('button', { name: /Ghim câu hỏi/i }).click();
      expect((await pinResp).ok()).toBeTruthy();
      await expect(insThreadCard.getByText(/ĐÃ GHIM/i)).toBeVisible({ timeout: 10_000 });

      // Resolve trên UI (nếu nút đang là "Mở lại" do tự động đánh dấu sau khi trả lời, mở lại rồi đánh dấu xong để test thật PATCH /resolve)
      const resolveBtn = insThreadCard.getByRole('button', { name: /Đánh dấu xong/i });
      if (!(await resolveBtn.isVisible().catch(() => false))) {
        const reopenResp = instructorPage.waitForResponse(
          (res) => res.request().method() === 'PATCH' && /\/api\/v1\/qa\/threads\/[^/]+\/resolve/i.test(res.url()),
          { timeout: 15_000 }
        );
        await insThreadCard.getByRole('button', { name: /Mở lại/i }).click();
        expect((await reopenResp).ok()).toBeTruthy();
      }
      const resolveResp = instructorPage.waitForResponse(
        (res) => res.request().method() === 'PATCH' && /\/api\/v1\/qa\/threads\/[^/]+\/resolve/i.test(res.url()),
        { timeout: 15_000 }
      );
      await resolveBtn.click();
      expect((await resolveResp).ok()).toBeTruthy();
      await expect(insThreadCard.getByText(/ĐÃ GIẢI QUYẾT/i)).toBeVisible({ timeout: 10_000 });

      // student1 reload LearnPlayerPage xác nhận thấy câu hỏi + phản hồi của giảng viên
      await page.reload({ waitUntil: 'domcontentloaded' });
      await s1Player.openQaTab();
      await expect(page.getByText(questionTitle).first()).toBeVisible({ timeout: 15_000 });
      await expect(page.getByText(instructorReplyBody).first()).toBeVisible({ timeout: 15_000 });

      // =========================================================================
      // TC-06.3: Sửa câu hỏi (isEdited=true), chặn người khác sửa/xóa (403) & bảo toàn khung khi xóa answer gốc có reply
      // =========================================================================
      const updatedQuestionTitle = `${questionTitle} [Edited]`;
      const editThreadRes = await gatewayApi(
        request,
        student1Session.accessToken,
        'PUT',
        `/api/v1/qa/threads/${threadId}`,
        { title: updatedQuestionTitle, content: `${questionBody} (đã cập nhật)` }
      );
      expect(editThreadRes.ok, `Sửa câu hỏi thất bại: ${JSON.stringify(editThreadRes.body)}`).toBeTruthy();
      expect(editThreadRes.data?.isEdited).toBe(true);

      // student2 KHÔNG được sửa/xóa câu hỏi của student1
      const s2EditForbidden = await gatewayApi(
        request,
        student2Session.accessToken,
        'PUT',
        `/api/v1/qa/threads/${threadId}`,
        { title: 'Hack title', content: 'Hack content' }
      );
      expect(s2EditForbidden.status, 'Người khác sửa câu hỏi phải bị chặn 403').toBe(403);

      const s2DeleteForbidden = await gatewayApi(
        request,
        student2Session.accessToken,
        'DELETE',
        `/api/v1/qa/threads/${threadId}`
      );
      expect(s2DeleteForbidden.status, 'Người khác xóa câu hỏi phải bị chặn 403').toBe(403);

      // Xóa answer gốc của student2 (đã có reply cấp 2 của student1) -> vẫn giữ khung mạch hội thoại
      const delRootAns = await gatewayApi(
        request,
        student2Session.accessToken,
        'DELETE',
        `/api/v1/qa/answers/${s2RootAnswerId}`
      );
      expect(delRootAns.ok, `Xóa answer gốc thất bại: ${JSON.stringify(delRootAns.body)}`).toBeTruthy();

      const afterDeleteDetail = await gatewayApi(
        request,
        student1Session.accessToken,
        'GET',
        `/api/v1/qa/threads/${threadId}`
      );
      expect(afterDeleteDetail.ok).toBeTruthy();
      expect(JSON.stringify(afterDeleteDetail.data)).toContain(nestedReplyText);

      // =========================================================================
      // TC-06.4: Bản tin khóa học (Course Announcements) Full UI CRUD
      // =========================================================================
      await studio.openTab(/Bản tin khóa học/i);

      const ancTitle = `Bản tin lớp học ${tag}`;
      const ancContent = `Lịch Office Hour tuần này diễn ra lúc 20:00 (${tag}).`;
      await instructorPage.getByRole('button', { name: /Tạo Bản Tin Mới|Tạo Bản Tin Đầu Tiên/i }).first().click();
      await instructorPage.getByPlaceholder(/Ví dụ: Đã cập nhật tài liệu/i).fill(ancTitle);
      await instructorPage.getByPlaceholder(/Soạn nội dung thông báo/i).fill(ancContent);
      const createAncResp = instructorPage.waitForResponse(
        (res) => res.request().method() === 'POST' && /\/api\/v1\/instructor\/courses\/[^/]+\/announcements$/i.test(res.url()),
        { timeout: 15_000 }
      );
      await instructorPage.getByRole('button', { name: /Phát Đi Thông Báo/i }).click();
      expect((await createAncResp).ok(), 'POST tạo bản tin thất bại').toBeTruthy();

      const ancCard = instructorPage.getByTestId('instructor-announcement-card').filter({ hasText: ancTitle }).first();
      await expect(ancCard).toBeVisible({ timeout: 15_000 });

      // Chỉnh sửa bản tin trên UI
      const editedAncTitle = `${ancTitle} (Đã Cập Nhật)`;
      await ancCard.getByRole('button', { name: /^Chỉnh sửa$/i }).click();
      await instructorPage.getByPlaceholder(/Ví dụ: Đã cập nhật tài liệu/i).fill(editedAncTitle);
      const editAncResp = instructorPage.waitForResponse(
        (res) => res.request().method() === 'PUT' && /\/api\/v1\/instructor\/courses\/[^/]+\/announcements\/[^/]+$/i.test(res.url()),
        { timeout: 15_000 }
      );
      await instructorPage.getByRole('button', { name: /Phát Đi Thông Báo/i }).click();
      expect((await editAncResp).ok(), 'PUT sửa bản tin thất bại').toBeTruthy();

      const editedCard = instructorPage.getByTestId('instructor-announcement-card').filter({ hasText: editedAncTitle }).first();
      await expect(editedCard).toBeVisible({ timeout: 15_000 });

      // Xác nhận học viên đọc được bản tin mới nhất qua API
      const studentAncRes = await gatewayApi(
        request,
        student1Session.accessToken,
        'GET',
        `/api/v1/courses/${courseId}/announcements`
      );
      expect(studentAncRes.ok).toBeTruthy();
      expect(JSON.stringify(studentAncRes.data)).toContain(editedAncTitle);

      // Xóa bản tin trên UI
      await editedCard.getByRole('button', { name: /^Xóa$/i }).click();
      const delAncResp = instructorPage.waitForResponse(
        (res) => res.request().method() === 'DELETE' && /\/api\/v1\/instructor\/courses\/[^/]+\/announcements\/[^/]+$/i.test(res.url()),
        { timeout: 15_000 }
      );
      await instructorPage.getByRole('button', { name: /Xác nhận xóa/i }).click();
      expect((await delAncResp).ok(), 'DELETE bản tin thất bại').toBeTruthy();
      await expect(instructorPage.getByText(editedAncTitle)).toHaveCount(0);

      expect(s1Guard.pageErrors, 'student1 LearnPlayer không có pageerror').toEqual([]);
      expect(s1Guard.serverErrors, 'student1 LearnPlayer không có lỗi 5xx').toEqual([]);
      expect(s2Guard.pageErrors, 'student2 LearnPlayer không có pageerror').toEqual([]);
      expect(s2Guard.serverErrors, 'student2 LearnPlayer không có lỗi 5xx').toEqual([]);
      expect(insGuard.pageErrors, 'InstructorStudio không có pageerror').toEqual([]);
      expect(insGuard.serverErrors, 'InstructorStudio không có lỗi 5xx').toEqual([]);
    } finally {
      if (threadId) {
        await gatewayApi(request, student1Session.accessToken, 'DELETE', `/api/v1/qa/threads/${threadId}`).catch(
          () => {}
        );
      }
      await cleanupCourseSafe(request, adminSession.accessToken, courseId);
      await student2Context.close();
      await instructorContext.close();
    }
  });
});
