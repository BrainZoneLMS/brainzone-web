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
import { AdminConsolePage } from './pages/AdminConsolePage.po.js';

const ADMIN_ERROR_IGNORE = [
  /\/api\/v1\/recommendations\//i,
  /\/api\/v1\/notifications(\/|\?|$)/i,
  /\/api\/v1\/assessments\//i,
  /\/api\/v1\/instructor\/question-banks/i,
];

function parseContentPayload(raw) {
  if (!raw) return {};
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw);
    } catch {
      return {};
    }
  }
  return raw;
}

function extractCompletedLessonIds(progressData) {
  if (!progressData || typeof progressData !== 'object') return [];
  if (Array.isArray(progressData.completedLessonIds)) {
    return progressData.completedLessonIds.map(String);
  }
  if (Array.isArray(progressData.lessons)) {
    return progressData.lessons
      .filter((l) => Boolean(l.completed || l.isCompleted || String(l.status || '').toUpperCase() === 'COMPLETED'))
      .map((l) => String(l.lessonId || l.id))
      .filter(Boolean);
  }
  const ids = [];
  for (const ch of progressData.chapters || progressData.modules || []) {
    for (const l of ch.lessons || []) {
      const completed = Boolean(l.completed || l.isCompleted || String(l.status || '').toUpperCase() === 'COMPLETED');
      if (completed && (l.lessonId || l.id)) {
        ids.push(String(l.lessonId || l.id));
      }
    }
  }
  return ids;
}

function extractTotalLessonsFromProgress(progressData) {
  if (!progressData || typeof progressData !== 'object') return 0;
  if (typeof progressData.totalLessons === 'number') return progressData.totalLessons;
  if (Array.isArray(progressData.lessons)) return progressData.lessons.length;
  let count = 0;
  for (const ch of progressData.chapters || progressData.modules || []) {
    count += (ch.lessons || []).length;
  }
  return count;
}

test.describe('@critical @shadow-draft @rabbitmq Shadow Draft: Cô lập Live → DiffModal → Reject → Atomic Swap & Bảo toàn tiến độ Học viên', () => {
  test('TC-04.1..04.5: Học viên giữ nguyên tiến độ sau Atomic Swap, DiffModal hiển thị đúng sai khác và Reject hoạt động', async ({
    browser,
    request,
  }) => {
    test.setTimeout(150_000);
    const instructorSession = await loginViaApi(request, ACCOUNTS.instructor);
    const adminSession = await loginViaApi(request, ACCOUNTS.admin);
    const studentSession = await loginViaApi(request, ACCOUNTS.student1);

    const tag = uniqueTag('SD');
    const courseTitle = `E2E Shadow Draft ${tag}`;
    const renamedLesson1Title = `Bài 1 Đã Cập Nhật In-Place ${tag}`;
    const newLesson3Title = `Bài 3 Mới Qua Shadow Draft ${tag}`;
    let courseId = null;

    const adminContext = await browser.newContext();
    const adminPage = await adminContext.newPage();
    const adminGuard = attachRuntimeErrorGuard(adminPage, { ignoreUrlPatterns: ADMIN_ERROR_IGNORE });
    await injectAuthSession(adminPage, adminSession);

    const guestContext = await browser.newContext();
    const guestPage = await guestContext.newPage();

    try {
      // Tạo & duyệt khóa PUBLISHED miễn phí có 2 bài học (Video + Reading)
      const created = await createDraftCourseWithCurriculum(request, instructorSession.accessToken, {
        tag,
        title: courseTitle,
        isFree: true,
        price: 0,
      });
      courseId = created.courseId;
      const lesson1Id = created.lessons[0].id;
      const lesson2Id = created.lessons[1].id;

      await publishCourseViaApi(request, instructorSession.accessToken, adminSession.accessToken, courseId);

      // TC-04.1: student1 ghi danh & hoàn thành bài 2 (Reading) trên enrollment-service
      await enrollStudentViaApi(request, studentSession.accessToken, courseId);
      const completeRes = await gatewayApi(
        request,
        studentSession.accessToken,
        'POST',
        `/api/v1/lessons/${lesson2Id}/complete`
      );
      expect(
        completeRes.ok,
        `Đánh dấu hoàn thành bài Reading cho student1 thất bại: HTTP ${completeRes.status} ${JSON.stringify(completeRes.body)}`
      ).toBeTruthy();

      const progressBeforeRes = await gatewayApi(
        request,
        studentSession.accessToken,
        'GET',
        `/api/v1/courses/${courseId}/progress`
      );
      expect(progressBeforeRes.ok).toBeTruthy();
      expect(extractCompletedLessonIds(progressBeforeRes.data)).toContain(String(lesson2Id));

      // TC-04.2: Instructor tạo Shadow Draft, sửa tiêu đề Bài 1 in-place, thêm Bài 3 mới & nộp PENDING_UPDATE
      const createDraftRes = await gatewayApi(
        request,
        instructorSession.accessToken,
        'POST',
        `/api/v1/instructor/courses/${courseId}/shadow-draft`
      );
      expect(createDraftRes.ok, `Tạo Shadow Draft thất bại: ${JSON.stringify(createDraftRes.body)}`).toBeTruthy();

      const draftGetRes = await gatewayApi(
        request,
        instructorSession.accessToken,
        'GET',
        `/api/v1/instructor/courses/${courseId}/shadow-draft`
      );
      expect(draftGetRes.ok).toBeTruthy();
      const existingPayload = parseContentPayload(draftGetRes.data?.contentPayload);
      const existingChapters = Array.isArray(existingPayload.chapters) ? existingPayload.chapters : [];
      expect(existingChapters.length).toBeGreaterThan(0);

      const nextChapters = existingChapters.map((ch, idx) =>
        idx === 0
          ? {
              ...ch,
              lessons: [
                ...(ch.lessons || []).map((l) =>
                  String(l.lessonId) === String(lesson1Id) ? { ...l, title: renamedLesson1Title } : l
                ),
                {
                  lessonId: null,
                  title: newLesson3Title,
                  lessonType: 'READING',
                  sortOrder: (ch.lessons?.length || 0) + 1,
                  isFreePreview: true,
                  readingContent: `Nội dung bài 3 mới từ Shadow Draft ${tag}.`,
                  readingEstimatedMinutes: 6,
                  attachments: [],
                },
              ],
            }
          : ch
      );

      const updateDraftRes = await gatewayApi(
        request,
        instructorSession.accessToken,
        'PUT',
        `/api/v1/instructor/courses/${courseId}/shadow-draft`,
        {
          changeSummary: `Cập nhật bài 1 và thêm ${newLesson3Title}`,
          contentPayload: {
            ...existingPayload,
            title: courseTitle,
            chapters: nextChapters,
          },
        }
      );
      expect(updateDraftRes.ok, `Cập nhật Shadow Draft thất bại: ${JSON.stringify(updateDraftRes.body)}`).toBeTruthy();

      const submitDraft1 = await gatewayApi(
        request,
        instructorSession.accessToken,
        'POST',
        `/api/v1/instructor/courses/${courseId}/shadow-draft/submit-review`,
        { changeSummary: `Nộp duyệt Shadow Draft lần 1 (${tag})` }
      );
      expect(submitDraft1.ok, `Nộp duyệt Shadow Draft lần 1 thất bại: ${JSON.stringify(submitDraft1.body)}`).toBeTruthy();

      // TC-04.3: Cô lập bản Live khi đang PENDING_UPDATE & khóa sửa Shadow Draft (409)
      await gotoReady(guestPage, `/course-detail?id=${courseId}`);
      await expect(guestPage.getByRole('heading', { name: courseTitle })).toBeVisible({ timeout: 15_000 });
      await expect(guestPage.getByText(`Mới Qua Shadow Draft ${tag}`)).toHaveCount(0);

      const lockedEdit = await gatewayApi(
        request,
        instructorSession.accessToken,
        'PUT',
        `/api/v1/instructor/courses/${courseId}/shadow-draft`,
        { changeSummary: 'Should fail while pending', contentPayload: existingPayload }
      );
      expect(lockedEdit.status, 'Sửa Shadow Draft đang PENDING_UPDATE phải bị chặn 409').toBe(409);

      // TC-04.4: Admin mở DiffModal xem sai khác, sau đó Từ Chối Cập Nhật -> Draft sang REJECTED -> Instructor nộp lại
      const adminConsole = new AdminConsolePage(adminPage);
      await adminConsole.goto();

      const diffModal1 = await adminConsole.openShadowDraftDiff(courseTitle);
      await expect(diffModal1.getByText(/\+1 bài học mới/i)).toBeVisible({ timeout: 10_000 });
      await expect(diffModal1.getByText(newLesson3Title).first()).toBeVisible({ timeout: 10_000 });
      await diffModal1.getByRole('button', { name: /^Đóng$/i }).click();

      await adminConsole.rejectShadowDraft(courseTitle, `Cần bổ sung thêm ví dụ cho ${tag}`);

      const draftAfterReject = await gatewayApi(
        request,
        instructorSession.accessToken,
        'GET',
        `/api/v1/instructor/courses/${courseId}/shadow-draft`
      );
      expect(draftAfterReject.ok).toBeTruthy();
      expect(draftAfterReject.data?.status, 'Shadow Draft bị reject phải ở trạng thái REJECTED').toBe('REJECTED');
      expect(draftAfterReject.data?.expiresAt, 'Shadow Draft bị reject phải có expiresAt (+30 ngày)').toBeTruthy();

      // Bản Live vẫn không đổi sau khi reject
      await guestPage.reload({ waitUntil: 'domcontentloaded' });
      await expect(guestPage.getByText(`Mới Qua Shadow Draft ${tag}`)).toHaveCount(0);

      // Instructor nộp duyệt lại Shadow Draft lần 2
      const submitDraft2 = await gatewayApi(
        request,
        instructorSession.accessToken,
        'POST',
        `/api/v1/instructor/courses/${courseId}/shadow-draft/submit-review`,
        { changeSummary: `Đã bổ sung theo yêu cầu Admin (${tag})` }
      );
      expect(submitDraft2.ok, `Nộp duyệt Shadow Draft lần 2 thất bại: ${JSON.stringify(submitDraft2.body)}`).toBeTruthy();

      // TC-04.5: Admin mở DiffModal và Duyệt & Hợp Nhất (Atomic Swap)
      await adminPage.reload({ waitUntil: 'domcontentloaded' });
      await adminConsole.approveShadowDraftFromDiffModal(courseTitle);

      // Xác nhận bản Live cập nhật bài mới & giữ nguyên lesson1Id, lesson2Id (in-place update)
      let liveDetail = null;
      await expect
        .poll(
          async () => {
            const detailRes = await gatewayApi(request, null, 'GET', `/api/v1/courses/${courseId}`);
            liveDetail = detailRes.data;
            return JSON.stringify(liveDetail || {});
          },
          { timeout: 15_000, message: 'Atomic Swap phải đưa bài 3 mới và tiêu đề mới của bài 1 lên bản Live' }
        )
        .toContain(newLesson3Title);

      const liveLessons = (liveDetail?.chapters || []).flatMap((ch) => ch.lessons || []);
      const liveLessonIds = liveLessons.map((l) => String(l.id || l.lessonId));
      expect(liveLessonIds, 'lesson1Id phải được giữ nguyên sau Atomic Swap').toContain(String(lesson1Id));
      expect(liveLessonIds, 'lesson2Id phải được giữ nguyên sau Atomic Swap').toContain(String(lesson2Id));
      expect(liveLessons.length, 'Tổng số bài học sau Atomic Swap phải là 3').toBe(3);

      await guestPage.reload({ waitUntil: 'domcontentloaded' });
      await expect(guestPage.getByText(`Mới Qua Shadow Draft ${tag}`).first()).toBeVisible({ timeout: 15_000 });
      await expect(guestPage.getByText(`Đã Cập Nhật In-Place ${tag}`).first()).toBeVisible({ timeout: 15_000 });

      // Xác nhận tiến độ bài 2 của student1 trên enrollment-service KHÔNG bị mất và tổng số bài đồng bộ lên 3 qua RabbitMQ
      await expect
        .poll(
          async () => {
            const progRes = await gatewayApi(
              request,
              studentSession.accessToken,
              'GET',
              `/api/v1/courses/${courseId}/progress`
            );
            if (!progRes.ok) return { ok: false };
            const completedIds = extractCompletedLessonIds(progRes.data);
            return {
              ok: true,
              keepsLesson2: completedIds.includes(String(lesson2Id)),
              totalLessons: extractTotalLessonsFromProgress(progRes.data),
            };
          },
          {
            timeout: 20_000,
            intervals: [1000, 1500, 2000],
            message: 'Tiến độ học viên trên enrollment-service phải giữ nguyên bài 2 đã hoàn thành và đồng bộ tổng 3 bài sau course.content.updated',
          }
        )
        .toMatchObject({
          ok: true,
          keepsLesson2: true,
          totalLessons: 3,
        });

      expect(adminGuard.pageErrors, 'AdminConsole không có pageerror').toEqual([]);
      expect(adminGuard.serverErrors, 'AdminConsole không có lỗi 5xx').toEqual([]);
    } finally {
      await cleanupCourseSafe(request, adminSession.accessToken, courseId);
      await guestContext.close();
      await adminContext.close();
    }
  });
});
