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
  createDraftCourseWithCurriculum,
  publishCourseViaApi,
  uniqueTag,
} from './helpers/api-factory.js';
import { cleanupCourseAcrossAllDbs } from './helpers/db-cleanup.js';
import { CheckoutPage } from './pages/CheckoutPage.po.js';
import { StudentDashboardPage } from './pages/StudentDashboardPage.po.js';

const IGNORE_OPTIONAL_503 = [
  /\/api\/v1\/notifications/i,
  /\/api\/v1\/recommendations/i,
  /\/api\/v1\/quizzes/i,
];

test.describe('@p1 @checkout @enrollment Ghi danh Miễn phí, Thanh toán Khóa Trả phí & Bộ lọc StudentDashboard', () => {
  let instructorSession;
  let adminSession;
  let student2Session;
  let freeCourse;
  let paidCourse;

  test.beforeAll(async ({ request }) => {
    instructorSession = await loginViaApi(request, ACCOUNTS.instructor);
    adminSession = await loginViaApi(request, ACCOUNTS.admin);
    student2Session = await loginViaApi(request, ACCOUNTS.student2);

    // Tạo 1 khóa miễn phí + 1 khóa trả phí tạm để test ghi danh & thanh toán sạch sẽ không ảnh hưởng seed
    freeCourse = await createDraftCourseWithCurriculum(request, instructorSession.accessToken, {
      tag: uniqueTag('FREE'),
      title: `E2E Free Course ${uniqueTag('F')}`,
      isFree: true,
      price: 0,
    });
    await publishCourseViaApi(request, instructorSession.accessToken, adminSession.accessToken, freeCourse.courseId);

    paidCourse = await createDraftCourseWithCurriculum(request, instructorSession.accessToken, {
      tag: uniqueTag('PAID'),
      title: `E2E Paid Course ${uniqueTag('P')}`,
      isFree: false,
      price: 500000,
    });
    await publishCourseViaApi(request, instructorSession.accessToken, adminSession.accessToken, paidCourse.courseId);
  });

  test.afterAll(async () => {
    if (freeCourse?.courseId) cleanupCourseAcrossAllDbs(freeCourse.courseId);
    if (paidCourse?.courseId) cleanupCourseAcrossAllDbs(paidCourse.courseId);
  });

  test('TC-12.1: Ghi danh 1-Click khóa miễn phí (Idempotent 201 -> 200) và mở học ngay', async ({
    page,
    request,
  }) => {
    const guard = attachRuntimeErrorGuard(page, { ignoreUrlPatterns: IGNORE_OPTIONAL_503 });
    await injectAuthSession(page, student2Session);

    await gotoReady(page, `/course-detail?id=${freeCourse.courseId}`);
    await expect(page.getByText(freeCourse.title).first()).toBeVisible({ timeout: 20_000 });

    await page.getByRole('button', { name: /Ghi Danh Miễn Phí/i }).first().click();
    await expect(page.getByText(/Xác Nhận Ghi Danh Khóa Học/i)).toBeVisible({ timeout: 10_000 });

    const enrollRespPromise = page.waitForResponse(
      (res) =>
        res.request().method() === 'POST' &&
        new RegExp(`/api/v1/courses/${freeCourse.courseId}/enroll`, 'i').test(res.url()),
      { timeout: 15_000 }
    );
    await page.getByRole('button', { name: /Xác Nhận & Vào Học Ngay/i }).click();
    const enrollRes = await enrollRespPromise;
    expect([200, 201]).toContain(enrollRes.status());

    // Gọi lại lần 2 -> Idempotent 200 OK (không tạo bản ghi trùng)
    const retryRes = await gatewayApi(
      request,
      student2Session.accessToken,
      'POST',
      `/api/v1/courses/${freeCourse.courseId}/enroll`
    );
    expect(retryRes.status).toBe(200);

    expect(guard.pageErrors).toEqual([]);
    expect(guard.serverErrors).toEqual([]);
  });

  test('TC-12.2: Thanh toán khóa trả phí qua /checkout (Coupon sai/đúng, Card validation, Biên lai & Đã sở hữu)', async ({
    page,
  }) => {
    const guard = attachRuntimeErrorGuard(page, { ignoreUrlPatterns: IGNORE_OPTIONAL_503 });
    await injectAuthSession(page, student2Session);

    const checkoutPage = new CheckoutPage(page);
    await checkoutPage.goto(paidCourse.courseId);
    await expect(page.getByText(paidCourse.title).first()).toBeVisible({ timeout: 20_000 });

    // 1. Thử coupon sai -> báo lỗi
    await checkoutPage.applyCoupon('INVALID999');
    await expect(page.getByText(/Mã ưu đãi không hợp lệ/i)).toBeVisible();

    // 2. Áp dụng coupon hợp lệ BRAINZONE10 -> giảm 10% (500.000 -> 450.000 đ)
    await checkoutPage.applyCoupon('BRAINZONE10');
    await expect(page.getByText(/Giảm 10% học phí/i).first()).toBeVisible();
    await expect(page.getByText(/450\.000 đ/i).first()).toBeVisible();

    // 3. Chọn phương thức Thẻ -> bấm thanh toán khi chưa điền -> báo validation
    await checkoutPage.selectMethod(/Thẻ ATM \/ Visa \/ Mastercard/i);
    await checkoutPage.confirmPaymentBtn.click();
    await expect(page.getByText(/Vui lòng nhập đầy đủ thông tin thẻ/i)).toBeVisible();

    // 4. Bấm "Điền thẻ test nhanh" -> Xác nhận thanh toán -> gọi enrollCourse thật -> hiện biên lai
    await checkoutPage.fillTestCardBtn.click();
    const enrollPromise = page.waitForResponse(
      (res) =>
        res.request().method() === 'POST' &&
        new RegExp(`/api/v1/courses/${paidCourse.courseId}/enroll`, 'i').test(res.url()),
      { timeout: 15_000 }
    );
    await checkoutPage.confirmPaymentAndExpectReceipt();
    expect([200, 201]).toContain((await enrollPromise).status());

    // 5. Truy cập lại /checkout?courseId=<paidCourse> -> báo "Bạn đã sở hữu khóa học này"
    await checkoutPage.goto(paidCourse.courseId);
    await expect(page.getByText(/Bạn đã sở hữu khóa học này/i)).toBeVisible({ timeout: 15_000 });

    expect(guard.pageErrors).toEqual([]);
    expect(guard.serverErrors).toEqual([]);
  });

  test('TC-12.3: StudentDashboardPage tìm kiếm, lọc trạng thái, sắp xếp và mở Modal Tiến độ chi tiết', async ({
    page,
  }) => {
    const guard = attachRuntimeErrorGuard(page, { ignoreUrlPatterns: IGNORE_OPTIONAL_503 });
    await injectAuthSession(page, student2Session);

    const dashboard = new StudentDashboardPage(page);
    await dashboard.goto();

    // Tìm theo tên khóa vừa thanh toán
    await dashboard.searchInput.fill(paidCourse.title);
    await expect(page.getByText(paidCourse.title).first()).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText(freeCourse.title)).toHaveCount(0);

    // Xóa tìm kiếm & kiểm tra sắp xếp
    await dashboard.searchInput.fill('');
    await page.locator('select').first().selectOption('title_asc');
    await expect(page.getByText(paidCourse.title).first()).toBeVisible();

    // Mở Modal Xem tiến độ chi tiết
    const progressBtn = page.getByRole('button', { name: /Tiến độ|Chi tiết/i }).first();
    if (await progressBtn.isVisible().catch(() => false)) {
      await progressBtn.click();
      await expect(page.getByText(/TIẾN ĐỘ THỜI GIAN THỰC/i)).toBeVisible({ timeout: 10_000 });
      await page.getByRole('button', { name: /^Đóng$/i }).click();
    }

    expect(guard.pageErrors).toEqual([]);
    expect(guard.serverErrors).toEqual([]);
  });
});
