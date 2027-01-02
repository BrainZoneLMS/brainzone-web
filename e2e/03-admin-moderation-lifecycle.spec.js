import { test, expect } from '@playwright/test';
import {
  ACCOUNTS,
  attachRuntimeErrorGuard,
  gatewayApi,
  gotoReady,
  injectAuthSession,
  loginViaApi,
} from './helpers/auth.js';
import { cleanupCourseSafe, createDraftCourseWithCurriculum, uniqueTag } from './helpers/api-factory.js';
import { AdminConsolePage } from './pages/AdminConsolePage.po.js';

const ADMIN_ERROR_IGNORE = [
  /\/api\/v1\/recommendations\//i,
  /\/api\/v1\/notifications(\/|\?|$)/i,
  /\/api\/v1\/assessments\//i,
  /\/api\/v1\/instructor\/question-banks/i,
];

test.describe('@critical @admin @lifecycle Kiểm duyệt Khóa học: Reject (+Nộp lại) → Approve → Suspend → Unsuspend', () => {
  test('TC-03.1..03.3: Admin từ chối khóa mới, phê duyệt xuất bản, tạm ẩn vi phạm và phục hồi bằng DB thật', async ({
    browser,
    request,
  }) => {
    test.setTimeout(120_000);
    const instructorSession = await loginViaApi(request, ACCOUNTS.instructor);
    const adminSession = await loginViaApi(request, ACCOUNTS.admin);
    const tag = uniqueTag('MOD');
    let courseId = null;

    const adminContext = await browser.newContext();
    const adminPage = await adminContext.newPage();
    const adminGuard = attachRuntimeErrorGuard(adminPage, { ignoreUrlPatterns: ADMIN_ERROR_IGNORE });
    await injectAuthSession(adminPage, adminSession);

    const guestContext = await browser.newContext();
    const guestPage = await guestContext.newPage();

    try {
      // Khởi tạo khóa DRAFT có 1 chương + 2 bài học & nộp duyệt (PENDING_REVIEW)
      const created = await createDraftCourseWithCurriculum(request, instructorSession.accessToken, {
        tag,
        title: `E2E Moderation ${tag}`,
      });
      courseId = created.courseId;

      const submit1 = await gatewayApi(
        request,
        instructorSession.accessToken,
        'POST',
        `/api/v1/instructor/courses/${courseId}/submit-review`
      );
      expect(submit1.ok, `Nộp duyệt lần 1 thất bại: ${JSON.stringify(submit1.body)}`).toBeTruthy();

      const adminConsole = new AdminConsolePage(adminPage);
      await adminConsole.goto();

      // TC-03.1: Admin từ chối kèm lý do -> chuyển về DRAFT -> Instructor chỉnh sửa & nộp lại
      await adminConsole.rejectNewCourse(created.title, `Lý do từ chối kiểm thử E2E ${tag}`);

      const afterReject = await gatewayApi(
        request,
        instructorSession.accessToken,
        'GET',
        `/api/v1/instructor/courses/${courseId}`
      );
      expect(afterReject.ok).toBeTruthy();
      expect(afterReject.data?.status, 'Khóa bị từ chối phải quay về DRAFT').toBe('DRAFT');

      const updateAfterReject = await gatewayApi(
        request,
        instructorSession.accessToken,
        'PUT',
        `/api/v1/instructor/courses/${courseId}`,
        {
          title: created.title,
          categoryId: created.categoryId,
          level: 'BEGINNER',
          learningMode: 'FREE',
          price: 0,
          isFree: true,
          shortDescription: `Đã chỉnh sửa sau khi bị từ chối ${tag}`,
          description: `Nội dung đã bổ sung đầy đủ theo góp ý kiểm duyệt ${tag}.`,
        }
      );
      expect(updateAfterReject.ok, `Instructor phải sửa được khóa sau khi bị reject về DRAFT`).toBeTruthy();

      const submit2 = await gatewayApi(
        request,
        instructorSession.accessToken,
        'POST',
        `/api/v1/instructor/courses/${courseId}/submit-review`
      );
      expect(submit2.ok, 'Instructor nộp duyệt lại lần 2 phải thành công').toBeTruthy();

      // TC-03.2: Admin phê duyệt xuất bản -> khóa xuất hiện ngay ở /course-detail & /courses
      await adminPage.reload({ waitUntil: 'domcontentloaded' });
      await adminConsole.approveNewCourse(created.title);

      await gotoReady(guestPage, `/course-detail?id=${courseId}`);
      await expect(guestPage.getByRole('heading', { name: created.title })).toBeVisible({ timeout: 15_000 });

      await expect
        .poll(
          async () => {
            const pubRes = await gatewayApi(
              request,
              null,
              'GET',
              `/api/v1/courses?page=0&size=20&q=${encodeURIComponent(tag)}`
            );
            return (pubRes.data?.content || []).some((c) => c.id === courseId);
          },
          { timeout: 15_000, message: 'Khóa vừa approve phải xuất hiện ngay trên danh sách công khai' }
        )
        .toBe(true);

      // TC-03.3: Admin tạm ẩn khóa vi phạm (SUSPEND) -> biến mất khỏi công khai -> Phục hồi (UNSUSPEND) -> hiện lại
      await adminConsole.suspendCourse(created.title, `Tạm ẩn kiểm thử E2E ${tag}`);

      await expect
        .poll(
          async () => {
            const pubRes = await gatewayApi(
              request,
              null,
              'GET',
              `/api/v1/courses?page=0&size=20&q=${encodeURIComponent(tag)}`
            );
            return (pubRes.data?.content || []).some((c) => c.id === courseId);
          },
          { timeout: 15_000, message: 'Khóa bị SUSPEND phải biến mất khỏi danh sách công khai' }
        )
        .toBe(false);

      await adminConsole.unsuspendCourse(created.title);

      await expect
        .poll(
          async () => {
            const pubRes = await gatewayApi(
              request,
              null,
              'GET',
              `/api/v1/courses?page=0&size=20&q=${encodeURIComponent(tag)}`
            );
            return (pubRes.data?.content || []).some((c) => c.id === courseId);
          },
          { timeout: 15_000, message: 'Khóa sau khi UNSUSPEND phải hiển thị lại trên danh sách công khai' }
        )
        .toBe(true);

      expect(adminGuard.pageErrors, 'AdminConsole không có pageerror').toEqual([]);
      expect(adminGuard.serverErrors, 'AdminConsole không có lỗi 5xx').toEqual([]);
    } finally {
      await cleanupCourseSafe(request, adminSession.accessToken, courseId);
      await guestContext.close();
      await adminContext.close();
    }
  });
});
