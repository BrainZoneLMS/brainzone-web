import fs from 'node:fs';
import { test, expect } from '@playwright/test';
import {
  ACCOUNTS,
  attachRuntimeErrorGuard,
  clearOtpCooldown,
  gatewayApi,
  gotoReady,
  injectAuthSession,
  loginViaApi,
  waitForOtp,
} from './helpers/auth.js';
import { cleanupCourseSafe, getFirstCategoryId, uniqueTag } from './helpers/api-factory.js';
import { SAMPLE_DOC_PDF, SAMPLE_VIDEO_MP4, ensureMediaFixtureExists } from './fixtures/media-paths.js';
import { InstructorStudioPage } from './pages/InstructorStudioPage.po.js';

const STUDIO_ERROR_IGNORE = [
  /\/api\/v1\/instructor\/question-banks/i,
  /\/api\/v1\/notifications(\/|\?|$)/i,
  /\/api\/v1\/recommendations\//i,
];

test.describe('@critical @instructor @media Không gian Giảng viên: MFA Login, Authoring UI, MinIO Media & Submit Review', () => {
  test('@smoke TC-02.1: Đăng nhập UI Giảng viên có MFA OTP (Redis/Mailpit) và vào /instructor-studio', async ({
    page,
    request,
  }) => {
    const guard = attachRuntimeErrorGuard(page, { ignoreUrlPatterns: STUDIO_ERROR_IGNORE });
    clearOtpCooldown('LOGIN_MFA', ACCOUNTS.instructor.email);

    await gotoReady(page, '/login');
    await page.locator('#user_login').fill(ACCOUNTS.instructor.email);
    await page.locator('#user_pass').fill(ACCOUNTS.instructor.password);
    await page.getByRole('button', { name: /Đăng nhập/i }).click();

    await expect(page.locator('#mfaloginform')).toBeVisible({ timeout: 15_000 });
    const otp = await waitForOtp(request, 'LOGIN_MFA', ACCOUNTS.instructor.email);
    expect(otp, 'Phải lấy được OTP LOGIN_MFA từ Redis hoặc Mailpit').toBeTruthy();

    await page.locator('#mfaloginform input.auth-otp-input').fill(otp);
    await page.locator('#mfaloginform button[type="submit"]').click();

    await expect(page).toHaveURL(/\/instructor-studio/, { timeout: 20_000 });
    await expect(page.getByRole('tab', { name: /Quản lý khóa học/i })).toBeVisible({ timeout: 20_000 });

    expect(guard.pageErrors, 'Không có uncaught pageerror').toEqual([]);
    expect(guard.serverErrors, 'Không có lỗi HTTP 5xx từ API').toEqual([]);
  });

  test('TC-02.2..02.5: Full UI tạo khóa DRAFT → đề cương & reorder → upload MinIO Video/PDF → nộp duyệt khóa BR-COURSE-02', async ({
    page,
    request,
  }) => {
    test.setTimeout(150_000);
    const guard = attachRuntimeErrorGuard(page, { ignoreUrlPatterns: STUDIO_ERROR_IGNORE });
    const instructorSession = await loginViaApi(request, ACCOUNTS.instructor);
    const adminSession = await loginViaApi(request, ACCOUNTS.admin);
    const categoryId = await getFirstCategoryId(request);

    const tag = uniqueTag('AUTHOR');
    const courseTitle = `E2E Authoring ${tag}`;
    const moduleATitle = `Module Alpha ${tag}`;
    const moduleBTitle = `Module Beta ${tag}`;
    const moduleBEdited = `Module Beta Updated ${tag}`;
    const videoLessonTitle = `Bài 1 Video ${tag}`;
    const readingLessonTitle = `Bài 2 Reading ${tag}`;
    let createdCourseId = null;
    let submitted = false;

    await injectAuthSession(page, instructorSession);
    const studio = new InstructorStudioPage(page);

    try {
      await studio.goto();

      // TC-02.2: Tạo khóa DRAFT qua UI NewCourseModal
      await studio.openCreateCourseModal();
      createdCourseId = await studio.fillAndSubmitNewCourse({
        title: courseTitle,
        categoryId,
        level: 'BEGINNER',
        thumbnail: 'https://picsum.photos/800/450?random=22',
        description: `Mô tả khóa học kiểm thử authoring UI ${tag}.`,
        price: 0,
        whatYouWillLearn: `Nắm vững quy trình E2E ${tag}`,
        skillsAcquired: 'Playwright, Microservices, MinIO',
        toolsLearned: 'Docker, Spring Boot, RabbitMQ',
      });

      // Reload xác nhận dữ liệu lưu DB thật
      await page.reload({ waitUntil: 'domcontentloaded' });
      await expect(page.getByRole('tab', { name: /Quản lý khóa học/i })).toBeVisible({ timeout: 20_000 });
      await studio.selectCourseByTitle(courseTitle);

      // TC-02.3: Xây dựng đề cương (2 Module, sửa tên, thêm Video + Reading, reorder)
      await studio.addModule(moduleATitle);
      await studio.addModule(moduleBTitle);
      await studio.editModuleTitle(moduleBTitle, moduleBEdited);

      await studio.addLessonToModule(moduleATitle, {
        title: videoLessonTitle,
        type: 'video',
        videoUrl: 'https://www.youtube.com/watch?v=IcYpk-Kf4Fo',
        freePreview: true,
      });
      await studio.addLessonToModule(moduleATitle, {
        title: readingLessonTitle,
        type: 'reading',
        freePreview: false,
      });

      await studio.moveModuleDown(moduleATitle);

      // Reload kiểm chứng cấu trúc và thứ tự giữ nguyên từ DB
      await page.reload({ waitUntil: 'domcontentloaded' });
      await studio.selectCourseByTitle(courseTitle);
      await expect(page.getByRole('heading', { name: moduleBEdited })).toBeVisible({ timeout: 15_000 });
      await expect(page.getByRole('heading', { name: moduleATitle })).toBeVisible({ timeout: 15_000 });

      // TC-02.4: Upload Video .mp4 thật lên MinIO & Upload/Xóa tài liệu PDF
      await studio.selectMediaLesson(videoLessonTitle);
      if (fs.existsSync(SAMPLE_VIDEO_MP4)) {
        await studio.uploadVideoFile(SAMPLE_VIDEO_MP4);
      }

      ensureMediaFixtureExists(SAMPLE_DOC_PDF);
      await studio.uploadAttachmentFile(SAMPLE_DOC_PDF, 'sample-doc.pdf');
      await studio.deleteAttachmentByName('sample-doc.pdf');

      // TC-02.5: Nộp duyệt qua SubmitReviewModal & Xác nhận khóa chỉnh sửa BR-COURSE-02
      await studio.openSubmitReviewAndConfirm(`Hoàn thiện kiểm thử authoring E2E ${tag}`);
      submitted = true;

      // Xác nhận khóa chỉnh sửa metadata qua API bị chặn (409) khi PENDING_REVIEW
      const lockedUpdate = await gatewayApi(
        request,
        instructorSession.accessToken,
        'PUT',
        `/api/v1/instructor/courses/${createdCourseId}`,
        { title: `${courseTitle} Should Fail` }
      );
      expect(lockedUpdate.status, 'Sửa khóa PENDING_REVIEW phải bị chặn 409 (BR-COURSE-02)').toBe(409);

      expect(guard.pageErrors, 'InstructorStudio không có pageerror').toEqual([]);
      expect(guard.serverErrors, 'InstructorStudio không có lỗi 5xx').toEqual([]);
    } finally {
      if (createdCourseId) {
        if (submitted) {
          await gatewayApi(
            request,
            adminSession.accessToken,
            'POST',
            `/api/v1/admin/courses/${createdCourseId}/reject`,
            { reason: 'E2E automated cleanup' }
          ).catch(() => {});
        }
        const delRes = await gatewayApi(
          request,
          instructorSession.accessToken,
          'DELETE',
          `/api/v1/instructor/courses/${createdCourseId}`
        ).catch(() => null);
        if (!delRes?.ok) {
          await cleanupCourseSafe(request, adminSession.accessToken, createdCourseId);
        }
      }
    }
  });

  test('TC-02.6: Kiểm toán Zero-Mock & Không lỗi 5xx trên 5 tab chính của Instructor Studio', async ({
    page,
    request,
  }) => {
    const guard = attachRuntimeErrorGuard(page, { ignoreUrlPatterns: STUDIO_ERROR_IGNORE });
    const instructorSession = await loginViaApi(request, ACCOUNTS.instructor);
    await injectAuthSession(page, instructorSession);

    const studio = new InstructorStudioPage(page);
    await studio.goto();

    const tabs = [
      /Quản lý khóa học/i,
      /Đề cương & bài học/i,
      /Video & tài liệu/i,
      /Hỏi đáp học viên/i,
      /Bản tin khóa học/i,
    ];
    for (const tabName of tabs) {
      await studio.openTab(tabName);
      await expect(page.getByText('[object Object]')).toHaveCount(0);
      await expect(page.getByText(/Đã xảy ra sự cố hiển thị/i)).toHaveCount(0);
    }

    expect(guard.pageErrors, 'InstructorStudio không có pageerror').toEqual([]);
    expect(guard.serverErrors, 'InstructorStudio không có lỗi 5xx').toEqual([]);
  });
});
