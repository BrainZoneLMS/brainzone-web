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

const IGNORE_NON_KA_URLS = [
  /\/api\/v1\/recommendations/i,
  /\/api\/v1\/notifications/i,
];

test.describe('@critical @community @rabbitmq Đánh giá khóa học (Full UI CRUD/Reactivate) & Đồng bộ RabbitMQ', () => {
  test('TC-07.1..07.5: Chặn chưa ghi danh, UI tạo/sửa/lọc sao/xóa/đánh giá lại và đồng bộ rating_avg + rating_count qua RabbitMQ', async ({
    browser,
    page,
    request,
  }) => {
    const tag = uniqueTag('REV');
    const adminSession = await loginViaApi(request, ACCOUNTS.admin);
    const instructorSession = await loginViaApi(request, ACCOUNTS.instructor);
    const student1Session = await loginViaApi(request, ACCOUNTS.student1);
    const student2Session = await loginViaApi(request, ACCOUNTS.student2);

    // Tạo khóa PUBLISHED mới sạch (0 reviews, 0.0 avg) để kiểm chứng chính xác phép tính trung bình & RabbitMQ sync
    const seeded = await createDraftCourseWithCurriculum(request, instructorSession.accessToken, {
      tag,
      title: `E2E Reviews RabbitMQ ${tag}`,
      isFree: true,
      price: 0,
      includeVideo: false,
      includeReading: true,
    });
    await publishCourseViaApi(request, instructorSession.accessToken, adminSession.accessToken, seeded.courseId);
    const { courseId } = seeded;

    const student2Context = await browser.newContext();
    const student2Page = await student2Context.newPage();
    const s1Guard = attachRuntimeErrorGuard(page, { ignoreUrlPatterns: IGNORE_NON_KA_URLS });
    const s2Guard = attachRuntimeErrorGuard(student2Page, { ignoreUrlPatterns: IGNORE_NON_KA_URLS });

    try {
      // =========================================================================
      // TC-07.1: Chặn học viên chưa ghi danh đánh giá khóa học (403 NOT_ENROLLED)
      // =========================================================================
      const unEnrolledRes = await gatewayApi(
        request,
        student2Session.accessToken,
        'POST',
        `/api/v1/courses/${courseId}/reviews`,
        { rating: 5, comment: 'Chưa ghi danh nhưng cố gửi đánh giá' }
      );
      expect(unEnrolledRes.status, 'Học viên chưa ghi danh đánh giá phải bị chặn 403').toBe(403);

      // =========================================================================
      // TC-07.2: student1 ghi danh -> gửi đánh giá 5 sao qua UI Modal trên /course-detail
      // =========================================================================
      await enrollStudentViaApi(request, student1Session.accessToken, courseId);
      await injectAuthSession(page, student1Session);
      await gotoReady(page, `/course-detail?id=${courseId}`);

      const s1Comment5 = `Khóa học cực kỳ chi tiết và dễ hiểu (${tag} - 5 sao)`;
      await page.getByRole('button', { name: /Viết Đánh Giá Của Bạn/i }).click();
      await page.getByTestId('review-star-5').click();
      await page.getByTestId('review-comment-input').fill(s1Comment5);
      const createRevResp = page.waitForResponse(
        (res) => res.request().method() === 'POST' && /\/api\/v1\/courses\/[^/]+\/reviews$/i.test(res.url()),
        { timeout: 15_000 }
      );
      await page.getByTestId('btn-submit-review').click();
      expect((await createRevResp).ok(), 'UI gửi review 5 sao thất bại').toBeTruthy();

      await expect(page.getByText(s1Comment5)).toBeVisible({ timeout: 15_000 });

      // @rabbitmq: Poll course-service xác nhận ratingCount=1, ratingAvg=5.0
      await expect
        .poll(
          async () => {
            const cRes = await gatewayApi(request, null, 'GET', `/api/v1/courses/${courseId}`);
            return {
              ratingCount: Number(cRes.data?.ratingCount ?? cRes.data?.totalReviews ?? 0),
              ratingAvg: Number(cRes.data?.ratingAvg ?? cRes.data?.rating ?? 0),
            };
          },
          {
            timeout: 20_000,
            intervals: [1000, 1500, 2000],
            message: 'RabbitMQ community.review.posted phải đồng bộ ratingCount=1, ratingAvg=5 sang course-service',
          }
        )
        .toMatchObject({ ratingCount: 1, ratingAvg: 5 });

      // =========================================================================
      // TC-07.3: student1 sửa 5★ -> 4★ trên UI; student2 ghi danh & gửi 2★ -> Avg = 3.0 & lọc sao trên UI
      // =========================================================================
      const s1Comment4 = `Đã cập nhật nhận xét còn 4 sao (${tag} - 4 sao)`;
      await page.getByTitle('Chỉnh sửa đánh giá').first().click();
      await page.getByTestId('review-star-4').click();
      await page.getByTestId('review-comment-input').fill(s1Comment4);
      const editRevResp = page.waitForResponse(
        (res) => res.request().method() === 'PUT' && /\/api\/v1\/courses\/[^/]+\/reviews\/me$/i.test(res.url()),
        { timeout: 15_000 }
      );
      await page.getByTestId('btn-submit-review').click();
      expect((await editRevResp).ok(), 'UI sửa review 5★ -> 4★ thất bại').toBeTruthy();
      await expect(page.getByText(s1Comment4)).toBeVisible({ timeout: 15_000 });

      // student2 ghi danh và gửi 2 sao trên UI
      await enrollStudentViaApi(request, student2Session.accessToken, courseId);
      await injectAuthSession(student2Page, student2Session);
      await gotoReady(student2Page, `/course-detail?id=${courseId}`);

      const s2Comment2 = `Cần thêm bài tập thực hành nâng cao (${tag} - 2 sao)`;
      await student2Page.getByRole('button', { name: /Viết Đánh Giá Của Bạn/i }).click();
      await student2Page.getByTestId('review-star-2').click();
      await student2Page.getByTestId('review-comment-input').fill(s2Comment2);
      const s2RevResp = student2Page.waitForResponse(
        (res) => res.request().method() === 'POST' && /\/api\/v1\/courses\/[^/]+\/reviews$/i.test(res.url()),
        { timeout: 15_000 }
      );
      await student2Page.getByTestId('btn-submit-review').click();
      expect((await s2RevResp).ok(), 'student2 UI gửi review 2 sao thất bại').toBeTruthy();
      await expect(student2Page.getByText(s2Comment2)).toBeVisible({ timeout: 15_000 });

      // Xác nhận summary trên community-service: avg = (4 + 2) / 2 = 3.0, total = 2
      const summaryRes = await gatewayApi(request, null, 'GET', `/api/v1/courses/${courseId}/reviews/summary`);
      expect(summaryRes.ok).toBeTruthy();
      expect(Number(summaryRes.data?.averageRating)).toBe(3);
      expect(Number(summaryRes.data?.totalReviews)).toBe(2);

      // Kiểm tra lọc theo sao (4 ★) trên UI student1
      await page.reload({ waitUntil: 'domcontentloaded' });
      await expect(page.getByText(s1Comment4)).toBeVisible({ timeout: 15_000 });
      await expect(page.getByText(s2Comment2)).toBeVisible({ timeout: 15_000 });
      await page.getByRole('button', { name: /^4 ★$/ }).click();
      await expect(page.getByText(s1Comment4)).toBeVisible({ timeout: 10_000 });
      await expect(page.getByText(s2Comment2)).toHaveCount(0);
      await page.getByRole('button', { name: /^Tất cả$/ }).click();

      // @rabbitmq: Poll course-service xác nhận đồng bộ ratingCount=2, ratingAvg=3.0
      await expect
        .poll(
          async () => {
            const cRes = await gatewayApi(request, null, 'GET', `/api/v1/courses/${courseId}`);
            return {
              ratingCount: Number(cRes.data?.ratingCount ?? cRes.data?.totalReviews ?? 0),
              ratingAvg: Number(cRes.data?.ratingAvg ?? cRes.data?.rating ?? 0),
            };
          },
          {
            timeout: 20_000,
            intervals: [1000, 1500, 2000],
            message: 'RabbitMQ phải đồng bộ ratingCount=2, ratingAvg=3.0 sau khi sửa 4★ và thêm 2★',
          }
        )
        .toMatchObject({ ratingCount: 2, ratingAvg: 3 });

      // =========================================================================
      // TC-07.4 & TC-07.5: Xóa mềm trên UI & Đánh giá lại (REACTIVATED 5★) -> Avg = 3.5 đồng bộ RabbitMQ
      // =========================================================================
      await page.getByTitle('Xóa đánh giá').first().click();
      const delRevResp = page.waitForResponse(
        (res) => res.request().method() === 'DELETE' && /\/api\/v1\/courses\/[^/]+\/reviews\/me$/i.test(res.url()),
        { timeout: 15_000 }
      );
      await page.getByRole('button', { name: /Xác Nhận Xóa/i }).click();
      expect((await delRevResp).ok(), 'UI xóa review thất bại').toBeTruthy();
      await expect(page.getByText(s1Comment4)).toHaveCount(0);

      // Đánh giá lại 5★ (REACTIVATED - không được lỗi 409)
      const s1ReactivatedComment = `Đánh giá lại sau khi hoàn thành toàn bộ khóa học (${tag} - 5 sao)`;
      await page.getByRole('button', { name: /Viết Đánh Giá Của Bạn/i }).click();
      await page.getByTestId('review-star-5').click();
      await page.getByTestId('review-comment-input').fill(s1ReactivatedComment);
      const reactivateResp = page.waitForResponse(
        (res) => res.request().method() === 'POST' && /\/api\/v1\/courses\/[^/]+\/reviews$/i.test(res.url()),
        { timeout: 15_000 }
      );
      await page.getByTestId('btn-submit-review').click();
      expect((await reactivateResp).ok(), 'Đánh giá lại (REACTIVATED) phải thành công, không 409').toBeTruthy();
      await expect(page.getByText(s1ReactivatedComment)).toBeVisible({ timeout: 15_000 });

      // @rabbitmq: Poll course-service xác nhận ratingCount=2, ratingAvg=3.5 ((5 + 2) / 2)
      await expect
        .poll(
          async () => {
            const cRes = await gatewayApi(request, null, 'GET', `/api/v1/courses/${courseId}`);
            return {
              ratingCount: Number(cRes.data?.ratingCount ?? cRes.data?.totalReviews ?? 0),
              ratingAvg: Number(cRes.data?.ratingAvg ?? cRes.data?.rating ?? 0),
            };
          },
          {
            timeout: 20_000,
            intervals: [1000, 1500, 2000],
            message: 'RabbitMQ phải đồng bộ ratingCount=2, ratingAvg=3.5 sau khi REACTIVATED 5★',
          }
        )
        .toMatchObject({ ratingCount: 2, ratingAvg: 3.5 });

      expect(s1Guard.pageErrors, 'student1 CourseDetail không có pageerror').toEqual([]);
      expect(s1Guard.serverErrors, 'student1 CourseDetail không có lỗi 5xx').toEqual([]);
      expect(s2Guard.pageErrors, 'student2 CourseDetail không có pageerror').toEqual([]);
      expect(s2Guard.serverErrors, 'student2 CourseDetail không có lỗi 5xx').toEqual([]);
    } finally {
      await gatewayApi(request, student1Session.accessToken, 'DELETE', `/api/v1/courses/${courseId}/reviews/me`).catch(
        () => {}
      );
      await gatewayApi(request, student2Session.accessToken, 'DELETE', `/api/v1/courses/${courseId}/reviews/me`).catch(
        () => {}
      );
      await cleanupCourseSafe(request, adminSession.accessToken, courseId);
      await student2Context.close();
    }
  });
});
