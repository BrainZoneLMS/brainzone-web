import { test, expect } from '@playwright/test';
import {
  ACCOUNTS,
  attachRuntimeErrorGuard,
  gatewayApi,
  injectAuthSession,
  loginViaApi,
} from './helpers/auth.js';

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

test.describe('@critical @lifecycle Vòng đời Khóa học: Draft → Admin Approve → Shadow Draft Atomic Swap → Suspend', () => {
  test('Toàn bộ luồng Instructor + Admin duyệt xuất bản, cập nhật Shadow Draft và tạm ẩn vi phạm bằng DB thật', async ({
    browser,
    request,
  }) => {
    const suffix = Date.now().toString().slice(-6);
    const courseTitle = `E2E Course Lifecycle ${suffix}`;
    const updatedLessonTitle = `E2E Shadow Draft Lesson ${suffix}`;

    const instructorSession = await loginViaApi(request, ACCOUNTS.instructor);
    const adminSession = await loginViaApi(request, ACCOUNTS.admin);

    const catsRes = await gatewayApi(request, null, 'GET', '/api/v1/categories');
    expect(catsRes.ok).toBeTruthy();
    const catList = Array.isArray(catsRes.data) ? catsRes.data : catsRes.data?.content || [];
    expect(catList.length).toBeGreaterThan(0);
    const categoryId = catList[0].id || catList[0].categoryId;

    let createdCourseId = null;

    try {
      // BƯỚC 1: Instructor tạo khóa DRAFT + Chương + 2 Bài học (Video YouTube Free Preview + Reading) + Nộp duyệt
      const createRes = await gatewayApi(request, instructorSession.accessToken, 'POST', '/api/v1/instructor/courses', {
        title: courseTitle,
        categoryId,
        level: 'BEGINNER',
        learningMode: 'FREE',
        price: 0,
        isFree: true,
        shortDescription: `Mô tả ngắn kiểm thử E2E ${suffix}`,
        description: `Mô tả đầy đủ cho bài test vòng đời khóa học ${suffix}.`,
        estimatedDurationHours: 4,
      });
      expect(createRes.ok, `Tạo khóa DRAFT thất bại: ${JSON.stringify(createRes.body)}`).toBeTruthy();
      createdCourseId = createRes.data?.id || createRes.data?.courseId;
      expect(createdCourseId).toBeTruthy();

      const chapterRes = await gatewayApi(
        request,
        instructorSession.accessToken,
        'POST',
        `/api/v1/instructor/courses/${createdCourseId}/chapters`,
        {
          title: 'Chương 1: Khởi tạo E2E',
          description: 'Chương kiểm thử tự động',
          sortOrder: 1,
        }
      );
      expect(chapterRes.ok, `Thêm chương thất bại: ${JSON.stringify(chapterRes.body)}`).toBeTruthy();
      const chapterId = chapterRes.data?.id || chapterRes.data?.chapterId;

      const videoLessonRes = await gatewayApi(
        request,
        instructorSession.accessToken,
        'POST',
        `/api/v1/instructor/chapters/${chapterId}/lessons`,
        {
          title: `Bài 1: Video YouTube Free Preview ${suffix}`,
          lessonType: 'VIDEO',
          isFreePreview: true,
          sortOrder: 1,
        }
      );
      expect(videoLessonRes.ok, `Thêm bài video thất bại: ${JSON.stringify(videoLessonRes.body)}`).toBeTruthy();
      const videoLessonId = videoLessonRes.data?.id || videoLessonRes.data?.lessonId;

      const ytRes = await gatewayApi(
        request,
        instructorSession.accessToken,
        'PUT',
        `/api/v1/instructor/lessons/${videoLessonId}/video/youtube`,
        {
          youtubeUrl: 'https://www.youtube.com/watch?v=IcYpk-Kf4Fo',
          durationSeconds: 480,
        }
      );
      expect(ytRes.ok, `Gán YouTube URL thất bại: ${JSON.stringify(ytRes.body)}`).toBeTruthy();

      const readingLessonRes = await gatewayApi(
        request,
        instructorSession.accessToken,
        'POST',
        `/api/v1/instructor/chapters/${chapterId}/lessons`,
        {
          title: `Bài 2: Tài liệu đọc ${suffix}`,
          lessonType: 'READING',
          isFreePreview: true,
          sortOrder: 2,
          readingContent: 'Nội dung bài đọc kiểm thử E2E cho BrainZone LMS.',
          readingEstimatedMinutes: 5,
        }
      );
      expect(readingLessonRes.ok).toBeTruthy();

      const submitRes = await gatewayApi(
        request,
        instructorSession.accessToken,
        'POST',
        `/api/v1/instructor/courses/${createdCourseId}/submit-review`
      );
      expect(submitRes.ok, `Submit for review thất bại: ${JSON.stringify(submitRes.body)}`).toBeTruthy();

      // BƯỚC 2: Admin mở /admin-console → Tab Kiểm duyệt khóa mới → Phê Duyệt Xuất Bản trên UI
      const adminContext = await browser.newContext();
      const adminPage = await adminContext.newPage();
      const adminGuard = attachRuntimeErrorGuard(adminPage);
      await injectAuthSession(adminPage, adminSession);

      await adminPage.goto('/admin-console');
      await adminPage.getByRole('tab', { name: /Kiểm duyệt khóa mới/i }).click();

      const courseHeading = adminPage.getByRole('heading', { name: courseTitle });
      await expect(courseHeading).toBeVisible({ timeout: 20_000 });

      const pendingCard = courseHeading.locator('xpath=ancestor::div[contains(@class,"rounded-2xl")][1]');
      await pendingCard.getByRole('button', { name: /Phê Duyệt Xuất Bản/i }).click();
      await expect(courseHeading).toBeHidden({ timeout: 15_000 });

      // Xác nhận khóa học xuất hiện ngay trên /course-detail công khai
      const guestContext = await browser.newContext();
      const guestPage = await guestContext.newPage();
      await guestPage.goto(`/course-detail?id=${createdCourseId}`);
      await expect(guestPage.getByRole('heading', { name: courseTitle })).toBeVisible({ timeout: 15_000 });
      await expect(guestPage.getByText(`Bài 1: Video YouTube Free Preview ${suffix}`)).toBeVisible();

      // BƯỚC 3: Instructor tạo Shadow Draft, cập nhật đề cương & nộp PENDING_UPDATE
      const createDraftRes = await gatewayApi(
        request,
        instructorSession.accessToken,
        'POST',
        `/api/v1/instructor/courses/${createdCourseId}/shadow-draft`
      );
      expect(createDraftRes.ok, `Tạo Shadow Draft thất bại: ${JSON.stringify(createDraftRes.body)}`).toBeTruthy();

      const draftGetRes = await gatewayApi(
        request,
        instructorSession.accessToken,
        'GET',
        `/api/v1/instructor/courses/${createdCourseId}/shadow-draft`
      );
      expect(draftGetRes.ok).toBeTruthy();
      const existingPayload = parseContentPayload(draftGetRes.data?.contentPayload);
      const existingChapters = Array.isArray(existingPayload.chapters) ? existingPayload.chapters : [];

      const newReadingLesson = {
        lessonId: null,
        title: updatedLessonTitle,
        lessonType: 'READING',
        sortOrder: 99,
        isFreePreview: true,
        readingContent: 'Bài học mới được thêm qua Shadow Draft.',
        readingEstimatedMinutes: 5,
        attachments: [],
      };

      const nextChapters = existingChapters.length > 0
        ? existingChapters.map((ch, idx) =>
            idx === 0
              ? {
                  ...ch,
                  lessons: [
                    ...(ch.lessons || []),
                    {
                      ...newReadingLesson,
                      sortOrder: (ch.lessons?.length || 0) + 1,
                    },
                  ],
                }
              : ch
          )
        : [
            {
              chapterId: chapterId || null,
              title: 'Chương 1: Khởi tạo E2E',
              description: 'Đã cập nhật qua Shadow Draft',
              sortOrder: 1,
              lessons: [{ ...newReadingLesson, sortOrder: 1 }],
            },
          ];

      const updateDraftRes = await gatewayApi(
        request,
        instructorSession.accessToken,
        'PUT',
        `/api/v1/instructor/courses/${createdCourseId}/shadow-draft`,
        {
          changeSummary: `Bổ sung bài học ${updatedLessonTitle}`,
          contentPayload: {
            ...existingPayload,
            title: courseTitle,
            shortDescription: existingPayload.shortDescription || `Mô tả ngắn kiểm thử E2E ${suffix}`,
            description: existingPayload.description || `Mô tả đầy đủ cho bài test vòng đời khóa học ${suffix}.`,
            categoryId: existingPayload.categoryId || categoryId,
            level: existingPayload.level || 'BEGINNER',
            learningMode: existingPayload.learningMode || 'FREE',
            price: existingPayload.price ?? 0,
            isFree: existingPayload.isFree ?? true,
            language: existingPayload.language || 'vi',
            chapters: nextChapters,
          },
        }
      );
      expect(updateDraftRes.ok, `Cập nhật Shadow Draft thất bại: ${JSON.stringify(updateDraftRes.body)}`).toBeTruthy();

      const submitDraftRes = await gatewayApi(
        request,
        instructorSession.accessToken,
        'POST',
        `/api/v1/instructor/courses/${createdCourseId}/shadow-draft/submit-review`,
        { changeSummary: `Nộp duyệt cập nhật ${suffix}` }
      );
      expect(submitDraftRes.ok, `Nộp duyệt Shadow Draft thất bại: ${JSON.stringify(submitDraftRes.body)}`).toBeTruthy();

      // Trong lúc chờ Admin duyệt, học viên vẫn chỉ thấy bản cũ
      await guestPage.reload();
      await expect(guestPage.getByRole('heading', { name: courseTitle })).toBeVisible({ timeout: 15_000 });
      await expect(guestPage.getByText(updatedLessonTitle)).toHaveCount(0);

      // BƯỚC 4: Admin vào Tab Duyệt bản cập nhật → Duyệt & Hợp Nhất (Atomic Swap)
      await adminPage.getByRole('tab', { name: /Duyệt bản cập nhật/i }).click();
      const draftHeading = adminPage.getByRole('heading', { name: courseTitle });
      await expect(draftHeading).toBeVisible({ timeout: 20_000 });

      const draftCard = draftHeading.locator('xpath=ancestor::div[contains(@class,"rounded-2xl")][1]');
      await draftCard.getByRole('button', { name: /Duyệt & Hợp Nhất/i }).click();
      await expect(draftHeading).toBeHidden({ timeout: 15_000 });

      await expect
        .poll(
          async () => {
            const detail = await gatewayApi(request, null, 'GET', `/api/v1/courses/${createdCourseId}`);
            return JSON.stringify(detail.data || {});
          },
          { timeout: 15_000, message: 'Atomic Swap phải đưa bài học mới lên bản PUBLISHED' }
        )
        .toContain(updatedLessonTitle);

      await guestPage.reload();
      await expect(guestPage.getByText(updatedLessonTitle)).toBeVisible({ timeout: 15_000 });

      // BƯỚC 5: Admin vào Tab Khóa học vi phạm → Tạm Ẩn Khóa (SUSPEND) → Biến mất khỏi công khai
      await adminPage.getByRole('tab', { name: /Khóa học vi phạm/i }).click();
      const violationRow = adminPage.locator('tbody tr', { hasText: courseTitle }).first();
      await expect(violationRow).toBeVisible({ timeout: 20_000 });
      await violationRow.getByRole('button', { name: /Tạm Ẩn Khóa/i }).click();

      const modal = adminPage.locator('.lms-modal');
      await expect(modal).toBeVisible();
      await modal.locator('textarea').fill(`Kiểm thử E2E tạm ẩn khóa học ${suffix}`);
      await modal.getByRole('button', { name: /Xác Nhận Chế Tài/i }).click();

      await expect(violationRow.getByText('ĐÃ TẠM ẨN')).toBeVisible({ timeout: 15_000 });

      await expect
        .poll(
          async () => {
            const pubRes = await gatewayApi(
              request,
              null,
              'GET',
              `/api/v1/courses?page=0&size=50&search=${encodeURIComponent(courseTitle)}`
            );
            const items = pubRes.data?.content || [];
            return items.some((c) => c.id === createdCourseId);
          },
          { timeout: 15_000, message: 'Khóa học bị SUSPEND không được xuất hiện ở danh sách công khai' }
        )
        .toBe(false);

      expect(adminGuard.pageErrors, 'AdminConsole không có pageerror').toEqual([]);
      expect(adminGuard.serverErrors, 'AdminConsole không có lỗi 5xx').toEqual([]);

      await guestContext.close();
      await adminContext.close();
    } finally {
      if (createdCourseId) {
        await gatewayApi(
          request,
          adminSession.accessToken,
          'POST',
          `/api/v1/admin/courses/${createdCourseId}/suspend`,
          { reason: 'E2E cleanup' }
        ).catch(() => {});
      }
    }
  });
});
