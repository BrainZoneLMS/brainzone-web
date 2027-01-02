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
  getFirstCategoryId,
  publishCourseViaApi,
  uniqueTag,
} from './helpers/api-factory.js';

const KA_IGNORE_OPTIONAL_503 = [
  /\/api\/v1\/recommendations/i,
  /\/api\/v1\/notifications/i,
  /\/api\/v1\/quizzes/i,
  /\/api\/v1\/assessments/i,
];

test.describe('@critical @community Ka Community Edge Cases: Announcement Detail, Pagination & Reviews Summary', () => {
  let instructorSession;
  let adminSession;
  let student1Session;
  let student2Session;
  let categoryId;

  test.beforeAll(async ({ request }) => {
    instructorSession = await loginViaApi(request, ACCOUNTS.instructor);
    adminSession = await loginViaApi(request, ACCOUNTS.admin);
    student1Session = await loginViaApi(request, ACCOUNTS.student1);
    student2Session = await loginViaApi(request, ACCOUNTS.student2);
    categoryId = await getFirstCategoryId(request);
  });

  test('TC-21.1: Bản tin khóa học (Announcement) — Tạo/Sửa & Học viên đọc danh sách + chi tiết (GET /announcements/{id})', async ({
    request,
  }) => {
    const tag = uniqueTag('ANCD');
    let courseId = null;

    try {
      const built = await createDraftCourseWithCurriculum(request, instructorSession.accessToken, {
        tag,
        title: `E2E Announcement Detail ${tag}`,
        categoryId,
      });
      courseId = built.courseId;
      await publishCourseViaApi(request, instructorSession.accessToken, adminSession.accessToken, courseId);
      await enrollStudentViaApi(request, student1Session.accessToken, courseId);

      // Giảng viên đăng bản tin
      const createRes = await gatewayApi(
        request,
        instructorSession.accessToken,
        'POST',
        `/api/v1/instructor/courses/${courseId}/announcements`,
        {
          title: `Lịch livestream tuần 1 ${tag}`,
          content: `Nội dung bản tin gốc cho học viên ${tag}.`,
        }
      );
      expect([200, 201]).toContain(createRes.status);
      const ancId = createRes.data?.id || createRes.data?.announcementId;
      expect(ancId).toBeTruthy();

      // Giảng viên cập nhật bản tin
      const updatedTitle = `Lịch livestream cập nhật ${tag}`;
      const putRes = await gatewayApi(
        request,
        instructorSession.accessToken,
        'PUT',
        `/api/v1/instructor/courses/${courseId}/announcements/${ancId}`,
        {
          title: updatedTitle,
          content: `Nội dung đã cập nhật cho học viên ${tag}.`,
        }
      );
      expect(putRes.ok).toBeTruthy();

      // Học viên gọi GET danh sách + GET chi tiết /announcements/{id}
      const listRes = await gatewayApi(
        request,
        student1Session.accessToken,
        'GET',
        `/api/v1/courses/${courseId}/announcements?page=0&size=10`
      );
      expect(listRes.ok).toBeTruthy();
      expect(JSON.stringify(listRes.data || [])).toContain(updatedTitle);

      const detailRes = await gatewayApi(
        request,
        student1Session.accessToken,
        'GET',
        `/api/v1/courses/${courseId}/announcements/${ancId}`
      );
      expect(detailRes.status, 'GET /courses/{courseId}/announcements/{id} phải trả 200').toBe(200);
      expect(detailRes.data?.title).toBe(updatedTitle);
      expect(String(detailRes.data?.content || '')).toContain('Nội dung đã cập nhật');
    } finally {
      await cleanupCourseSafe(request, adminSession.accessToken, courseId);
    }
  });

  test('TC-21.2: Phân trang Q&A + Lọc Review theo sao + Đối chiếu Reviews Summary trên API và CourseDetailPage UI', async ({
    page,
    request,
  }) => {
    const guard = attachRuntimeErrorGuard(page, { ignoreUrlPatterns: KA_IGNORE_OPTIONAL_503 });
    const tag = uniqueTag('COMM');
    let courseId = null;

    try {
      const built = await createDraftCourseWithCurriculum(request, instructorSession.accessToken, {
        tag,
        title: `E2E Community Summary ${tag}`,
        categoryId,
      });
      courseId = built.courseId;
      const lessonId = built.lessons[0].id;
      await publishCourseViaApi(request, instructorSession.accessToken, adminSession.accessToken, courseId);
      await enrollStudentViaApi(request, student1Session.accessToken, courseId);
      await enrollStudentViaApi(request, student2Session.accessToken, courseId);

      // 1. Tạo 2 Q&A threads -> kiểm chứng phân trang size=1
      const t1 = await gatewayApi(
        request,
        student1Session.accessToken,
        'POST',
        `/api/v1/lessons/${lessonId}/qa/threads`,
        { courseId, title: `Q&A Page 1 ${tag}`, content: 'Nội dung câu hỏi 1', videoTimestampSeconds: 10 }
      );
      const t2 = await gatewayApi(
        request,
        student2Session.accessToken,
        'POST',
        `/api/v1/lessons/${lessonId}/qa/threads`,
        { courseId, title: `Q&A Page 2 ${tag}`, content: 'Nội dung câu hỏi 2', videoTimestampSeconds: 20 }
      );
      expect(t1.ok && t2.ok).toBeTruthy();

      const qaPage0 = await gatewayApi(
        request,
        student1Session.accessToken,
        'GET',
        `/api/v1/lessons/${lessonId}/qa/threads?page=0&size=1`
      );
      expect(qaPage0.ok).toBeTruthy();
      expect((qaPage0.data?.content || []).length).toBe(1);
      expect(Number(qaPage0.data?.totalElements || 0)).toBeGreaterThanOrEqual(2);

      // 2. Tạo 2 Review (5 sao & 3 sao) -> kiểm chứng lọc sao & summary (avg = 4.0, total = 2)
      const r1 = await gatewayApi(
        request,
        student1Session.accessToken,
        'POST',
        `/api/v1/courses/${courseId}/reviews`,
        { rating: 5, comment: `Khóa học rất xuất sắc ${tag}` }
      );
      const r2 = await gatewayApi(
        request,
        student2Session.accessToken,
        'POST',
        `/api/v1/courses/${courseId}/reviews`,
        { rating: 3, comment: `Khóa học tạm ổn cần thêm ví dụ ${tag}` }
      );
      expect(r1.ok && r2.ok).toBeTruthy();

      const summaryRes = await gatewayApi(request, null, 'GET', `/api/v1/courses/${courseId}/reviews/summary`);
      expect(summaryRes.ok).toBeTruthy();
      expect(Number(summaryRes.data?.totalReviews || 0)).toBe(2);
      expect(Number(summaryRes.data?.averageRating || 0)).toBeCloseTo(4.0, 1);

      const filter5 = await gatewayApi(
        request,
        null,
        'GET',
        `/api/v1/courses/${courseId}/reviews?rating=5&page=0&size=10`
      );
      expect(filter5.ok).toBeTruthy();
      const fiveStarItems = filter5.data?.content || [];
      expect(fiveStarItems.length).toBe(1);
      expect(fiveStarItems[0].rating).toBe(5);

      // 3. Mở CourseDetailPage UI kiểm tra hiển thị đánh giá thật của cả 2 học viên, 0 lỗi 5xx
      await injectAuthSession(page, student1Session);
      await gotoReady(page, `/course-detail?id=${courseId}`);
      await expect(page.getByText(`E2E Community Summary ${tag}`).first()).toBeVisible({ timeout: 20_000 });
      await expect(page.getByText(`Khóa học rất xuất sắc ${tag}`).first()).toBeVisible({ timeout: 15_000 });
      await expect(page.getByText(`Khóa học tạm ổn cần thêm ví dụ ${tag}`).first()).toBeVisible({ timeout: 15_000 });

      expect(guard.pageErrors).toEqual([]);
      expect(guard.serverErrors).toEqual([]);
    } finally {
      await cleanupCourseSafe(request, adminSession.accessToken, courseId);
    }
  });
});
