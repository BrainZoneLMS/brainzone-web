import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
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
  getFirstCategoryId,
  publishCourseViaApi,
  uniqueTag,
} from './helpers/api-factory.js';
import { AdminConsolePage } from './pages/AdminConsolePage.po.js';
import { InstructorStudioPage } from './pages/InstructorStudioPage.po.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SAMPLE_PDF_PATH = path.resolve(__dirname, 'fixtures/sample-doc.pdf');

const KA_IGNORE_OPTIONAL_503 = [
  /\/api\/v1\/recommendations/i,
  /\/api\/v1\/notifications/i,
  /\/api\/v1\/quizzes/i,
  /\/api\/v1\/assessments/i,
  /\/api\/v1\/instructor\/question-banks/i,
];

test.describe('@critical @instructor @admin Ka Authoring Edit/Delete, Discard Shadow Draft & Category Reorder', () => {
  let instructorSession;
  let adminSession;
  let categoryId;

  test.beforeAll(async ({ request }) => {
    instructorSession = await loginViaApi(request, ACCOUNTS.instructor);
    adminSession = await loginViaApi(request, ACCOUNTS.admin);
    categoryId = await getFirstCategoryId(request);
  });

  test('TC-20.1: Sửa/Xóa Chapter, Lesson, Attachment và kiểm chứng phản ánh sạch trên InstructorStudioPage', async ({
    page,
    request,
  }) => {
    const guard = attachRuntimeErrorGuard(page, { ignoreUrlPatterns: KA_IGNORE_OPTIONAL_503 });
    const tag = uniqueTag('EDIT');
    let courseId = null;

    try {
      const built = await createDraftCourseWithCurriculum(request, instructorSession.accessToken, {
        tag,
        title: `E2E Authoring EditDelete ${tag}`,
        categoryId,
        includeVideo: true,
        includeReading: true,
      });
      courseId = built.courseId;
      const chapter1Id = built.chapterId;
      const lessonVideoId = built.lessons[0].id;
      const lessonReadingId = built.lessons[1].id;

      // 1. Tạo thêm Chương 2 tạm để kiểm chứng PUT + DELETE Chapter
      const ch2Res = await gatewayApi(
        request,
        instructorSession.accessToken,
        'POST',
        `/api/v1/instructor/courses/${courseId}/chapters`,
        { title: `Chương 2 tạm ${tag}`, description: 'Sẽ sửa rồi xóa', sortOrder: 2 }
      );
      expect(ch2Res.ok).toBeTruthy();
      const ch2Id = ch2Res.data?.id || ch2Res.data?.chapterId;

      const updatedCh1Title = `Chương 1 Đã Sửa ${tag}`;
      const putCh1 = await gatewayApi(
        request,
        instructorSession.accessToken,
        'PUT',
        `/api/v1/instructor/chapters/${chapter1Id}`,
        { title: updatedCh1Title, description: 'Mô tả chương 1 đã cập nhật', sortOrder: 1 }
      );
      expect(putCh1.ok).toBeTruthy();
      expect(putCh1.data?.title).toBe(updatedCh1Title);

      const delCh2 = await gatewayApi(
        request,
        instructorSession.accessToken,
        'DELETE',
        `/api/v1/instructor/chapters/${ch2Id}`
      );
      expect([200, 204]).toContain(delCh2.status);

      // 2. Sửa bài Video & Xóa bài Reading tạm
      const updatedLessonTitle = `Bài 1 Video Đã Sửa ${tag}`;
      const putLesson = await gatewayApi(
        request,
        instructorSession.accessToken,
        'PUT',
        `/api/v1/instructor/lessons/${lessonVideoId}`,
        {
          title: updatedLessonTitle,
          lessonType: 'VIDEO',
          isFreePreview: true,
          sortOrder: 1,
        }
      );
      expect(putLesson.ok).toBeTruthy();
      expect(putLesson.data?.title).toBe(updatedLessonTitle);

      const delLesson = await gatewayApi(
        request,
        instructorSession.accessToken,
        'DELETE',
        `/api/v1/instructor/lessons/${lessonReadingId}`
      );
      expect([200, 204]).toContain(delLesson.status);

      // 3. Upload thật lên MinIO (upload-url -> PUT -> POST /attachments) rồi Xóa Attachment (DELETE /attachments/{id})
      const pdfBytes = fs.readFileSync(SAMPLE_PDF_PATH);
      const uploadUrlRes = await gatewayApi(
        request,
        instructorSession.accessToken,
        'POST',
        `/api/v1/instructor/lessons/${lessonVideoId}/attachments/upload-url`,
        {
          fileName: `e2e-guide-${tag}.pdf`,
          fileSizeBytes: pdfBytes.length,
          fileType: 'application/pdf',
        }
      );
      expect([200, 201]).toContain(uploadUrlRes.status);
      const uploadUrl = uploadUrlRes.data?.uploadUrl || uploadUrlRes.data?.presignedUrl;
      const storagePath = uploadUrlRes.data?.storageKey || uploadUrlRes.data?.storagePath || uploadUrlRes.data?.objectKey;
      expect(uploadUrl && storagePath).toBeTruthy();

      const putMinio = await request.put(uploadUrl, {
        headers: { 'Content-Type': 'application/pdf' },
        data: pdfBytes,
      });
      expect(putMinio.ok(), `PUT attachment lên MinIO thất bại: HTTP ${putMinio.status()}`).toBeTruthy();

      const attCreate = await gatewayApi(
        request,
        instructorSession.accessToken,
        'POST',
        `/api/v1/instructor/lessons/${lessonVideoId}/attachments`,
        {
          fileName: `e2e-guide-${tag}.pdf`,
          fileType: 'application/pdf',
          fileSizeBytes: pdfBytes.length,
          storagePath,
        }
      );
      expect([200, 201]).toContain(attCreate.status);
      const attachmentId = attCreate.data?.id || attCreate.data?.attachmentId;
      expect(attachmentId).toBeTruthy();

      const attListBefore = await gatewayApi(
        request,
        instructorSession.accessToken,
        'GET',
        `/api/v1/instructor/lessons/${lessonVideoId}/attachments`
      );
      expect(attListBefore.ok).toBeTruthy();
      expect(JSON.stringify(attListBefore.data || [])).toContain(`e2e-guide-${tag}.pdf`);

      const attDel = await gatewayApi(
        request,
        instructorSession.accessToken,
        'DELETE',
        `/api/v1/instructor/attachments/${attachmentId}`
      );
      expect([200, 204]).toContain(attDel.status);

      const attListAfter = await gatewayApi(
        request,
        instructorSession.accessToken,
        'GET',
        `/api/v1/instructor/lessons/${lessonVideoId}/attachments`
      );
      expect(JSON.stringify(attListAfter.data || [])).not.toContain(`e2e-guide-${tag}.pdf`);

      // 4. Mở InstructorStudioPage xác minh tên khóa & đề cương sau sửa/xóa hiển thị sạch, 0 lỗi 5xx
      await injectAuthSession(page, instructorSession);
      const studio = new InstructorStudioPage(page);
      await studio.goto();
      await studio.selectCourseByTitle(`E2E Authoring EditDelete ${tag}`);

      await expect(page.getByText(updatedCh1Title).first()).toBeVisible({ timeout: 15_000 });
      await page.getByRole('button', { name: /Mở rộng tất cả/i }).click();
      await expect(page.getByText(`Video Đã Sửa ${tag}`).first()).toBeVisible({ timeout: 15_000 });
      await expect(page.getByText(`Chương 2 tạm ${tag}`)).toHaveCount(0);

      expect(guard.pageErrors).toEqual([]);
      expect(guard.serverErrors).toEqual([]);
    } finally {
      await cleanupCourseSafe(request, adminSession.accessToken, courseId);
    }
  });

  test('TC-20.2: Hủy bỏ Shadow Draft (DELETE /shadow-draft) giữ nguyên 100% bản Live công khai', async ({
    page,
    request,
  }) => {
    const guard = attachRuntimeErrorGuard(page, { ignoreUrlPatterns: KA_IGNORE_OPTIONAL_503 });
    const tag = uniqueTag('DSHD');
    const liveTitle = `E2E Live Stable ${tag}`;
    let courseId = null;

    try {
      const built = await createDraftCourseWithCurriculum(request, instructorSession.accessToken, {
        tag,
        title: liveTitle,
        categoryId,
      });
      courseId = built.courseId;
      await publishCourseViaApi(request, instructorSession.accessToken, adminSession.accessToken, courseId);

      // Tạo Shadow Draft & sửa tiêu đề nháp
      const createDraft = await gatewayApi(
        request,
        instructorSession.accessToken,
        'POST',
        `/api/v1/instructor/courses/${courseId}/shadow-draft`
      );
      expect([200, 201]).toContain(createDraft.status);

      const currentPayload = createDraft.data?.contentPayload || createDraft.data?.draftPayload || {};
      const draftTitle = `E2E Discarded Draft ${tag}`;
      const putDraft = await gatewayApi(
        request,
        instructorSession.accessToken,
        'PUT',
        `/api/v1/instructor/courses/${courseId}/shadow-draft`,
        {
          changeSummary: `E2E update before discard ${tag}`,
          contentPayload: {
            ...currentPayload,
            title: draftTitle,
          },
        }
      );
      expect(putDraft.ok).toBeTruthy();

      // Hủy Shadow Draft -> DELETE /shadow-draft trả 204
      const discardRes = await gatewayApi(
        request,
        instructorSession.accessToken,
        'DELETE',
        `/api/v1/instructor/courses/${courseId}/shadow-draft`
      );
      expect([200, 204]).toContain(discardRes.status);

      // GET /shadow-draft sau khi hủy phải trả 404
      const getAfterDiscard = await gatewayApi(
        request,
        instructorSession.accessToken,
        'GET',
        `/api/v1/instructor/courses/${courseId}/shadow-draft`
      );
      expect(getAfterDiscard.status).toBe(404);

      // Trang công khai /course-detail vẫn hiển thị 100% bản Live gốc
      await gotoReady(page, `/course-detail?id=${courseId}`);
      await expect(page.getByRole('heading', { name: liveTitle }).first()).toBeVisible({ timeout: 20_000 });
      await expect(page.getByText(draftTitle)).toHaveCount(0);

      expect(guard.pageErrors).toEqual([]);
      expect(guard.serverErrors).toEqual([]);
    } finally {
      await cleanupCourseSafe(request, adminSession.accessToken, courseId);
    }
  });

  test('TC-20.3: Admin sắp xếp lại thứ tự danh mục (PUT /admin/categories/reorder) và xác nhận giữ sau F5', async ({
    page,
    request,
  }) => {
    const guard = attachRuntimeErrorGuard(page, { ignoreUrlPatterns: KA_IGNORE_OPTIONAL_503 });
    const tag = uniqueTag('REORD');
    let cat1Id = null;
    let cat2Id = null;

    try {
      const c1 = await gatewayApi(request, adminSession.accessToken, 'POST', '/api/v1/admin/categories', {
        name: `E2E Cat First ${tag}`,
        slug: `e2e-cat-first-${tag.toLowerCase()}`,
        description: 'Danh mục 1 test reorder',
        icon: 'code',
      });
      const c2 = await gatewayApi(request, adminSession.accessToken, 'POST', '/api/v1/admin/categories', {
        name: `E2E Cat Second ${tag}`,
        slug: `e2e-cat-second-${tag.toLowerCase()}`,
        description: 'Danh mục 2 test reorder',
        icon: 'code',
      });
      expect(c1.ok && c2.ok).toBeTruthy();
      cat1Id = c1.data?.categoryId || c1.data?.id;
      cat2Id = c2.data?.categoryId || c2.data?.id;

      // Đảo thứ tự: đưa cat2 lên trước cat1
      const reorderRes = await gatewayApi(request, adminSession.accessToken, 'PUT', '/api/v1/admin/categories/reorder', {
        orderedCategoryIds: [cat2Id, cat1Id],
      });
      expect(reorderRes.ok, `PUT /admin/categories/reorder thất bại: HTTP ${reorderRes.status}`).toBeTruthy();

      // Xác minh thứ tự mới trên GET /api/v1/categories
      const pubCats = await gatewayApi(request, null, 'GET', '/api/v1/categories');
      expect(pubCats.ok).toBeTruthy();
      const list = Array.isArray(pubCats.data) ? pubCats.data : [];
      const idx2 = list.findIndex((c) => (c.categoryId || c.id) === cat2Id);
      const idx1 = list.findIndex((c) => (c.categoryId || c.id) === cat1Id);
      expect(idx2, 'cat2 phải tồn tại trong danh sách công khai').toBeGreaterThanOrEqual(0);
      expect(idx1, 'cat1 phải tồn tại trong danh sách công khai').toBeGreaterThanOrEqual(0);
      expect(idx2, 'Sau reorder, cat2 phải đứng trước cat1').toBeLessThan(idx1);

      // Mở Admin Console tab Danh mục xác minh UI hiển thị sạch 0 lỗi 5xx
      await injectAuthSession(page, adminSession);
      const adminConsole = new AdminConsolePage(page);
      await adminConsole.goto();
      await adminConsole.openTab(/Danh mục & Chủ đề/i);
      await expect(adminConsole.getCategoryCard(`E2E Cat Second ${tag}`)).toBeVisible({ timeout: 15_000 });
      await expect(adminConsole.getCategoryCard(`E2E Cat First ${tag}`)).toBeVisible({ timeout: 15_000 });

      expect(guard.pageErrors).toEqual([]);
      expect(guard.serverErrors).toEqual([]);
    } finally {
      if (cat1Id) {
        await gatewayApi(request, adminSession.accessToken, 'DELETE', `/api/v1/admin/categories/${cat1Id}`).catch(() => {});
      }
      if (cat2Id) {
        await gatewayApi(request, adminSession.accessToken, 'DELETE', `/api/v1/admin/categories/${cat2Id}`).catch(() => {});
      }
    }
  });
});
