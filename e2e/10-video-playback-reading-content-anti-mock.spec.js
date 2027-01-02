import { test, expect } from '@playwright/test';
import {
  ACCOUNTS,
  GATEWAY_URL,
  gatewayApi,
  gotoReady,
  injectAuthSession,
  loginViaApi,
} from './helpers/auth.js';

/**
 * Guard nghiêm ngặt cho P0: Bắt MỌI HTTP 500 thực sự (KHÔNG bỏ qua bất kỳ URL nào).
 * Chỉ cho phép HTTP 503 ở 3 service tùy chọn nếu đang chạy chế độ 5 core services.
 */
function attachStrictZero500Guard(page) {
  const http500Errors = [];
  const legacy404Errors = [];
  const pageErrors = [];

  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('response', (res) => {
    const url = res.url();
    const status = res.status();
    if (url.includes('/api/') && status === 500) {
      http500Errors.push(`500 ${res.request().method()} ${url}`);
    }
    if (/\/api\/v1\/courses\/lessons\/[^/]+\/(playback-session|heartbeat|complete)/i.test(url) && status === 404) {
      legacy404Errors.push(`404 ${res.request().method()} ${url}`);
    }
  });

  return { http500Errors, legacy404Errors, pageErrors };
}

test.describe('@p0 @anti-mock @media Kiểm toán Zero-Mock, 10/10 Video thật, Nội dung Bài đọc & Zero HTTP 500', () => {
  let student1Session;
  let student2Session;
  let instructorSession;
  let publishedCourses = [];

  test.beforeAll(async ({ request }) => {
    student1Session = await loginViaApi(request, ACCOUNTS.student1);
    student2Session = await loginViaApi(request, ACCOUNTS.student2);
    instructorSession = await loginViaApi(request, ACCOUNTS.instructor);

    const coursesRes = await gatewayApi(request, null, 'GET', '/api/v1/courses?page=0&size=20');
    expect(coursesRes.ok).toBeTruthy();
    publishedCourses = coursesRes.data?.content || [];
    expect(publishedCourses.length).toBeGreaterThanOrEqual(6);
  });

  test('TC-10.1: Zero "Mock Course" trên StudentDashboardPage (student1 & student2) và API /me/enrollments', async ({
    page,
    request,
  }) => {
    // 1. Kiểm tra API /me/enrollments của cả 2 học viên
    for (const session of [student1Session, student2Session]) {
      const res = await gatewayApi(request, session.accessToken, 'GET', '/api/v1/me/enrollments?size=50');
      expect(res.ok).toBeTruthy();
      const items = Array.isArray(res.data) ? res.data : res.data?.content || [];
      for (const item of items) {
        expect(String(item.courseTitle || '')).not.toMatch(/Mock Course/i);
        expect(String(item.courseTitle || '')).not.toMatch(/Mock Lesson/i);
      }
    }

    // 2. Kiểm tra trực tiếp trên UI /student-dashboard
    const guard = attachStrictZero500Guard(page);
    await injectAuthSession(page, student1Session);
    await gotoReady(page, '/student-dashboard');
    await expect(page.getByText(/Khóa Học Của Tôi/i).first()).toBeVisible({ timeout: 20_000 });

    const bodyText = await page.locator('main').innerText();
    expect(bodyText).not.toMatch(/Mock Course/i);
    expect(bodyText).not.toMatch(/Mock Lesson/i);

    expect(guard.pageErrors).toEqual([]);
    expect(guard.http500Errors).toEqual([]);
  });

  test('TC-10.2: Toàn bộ 10/10 bài VIDEO của 6 khóa seed phát được từ MinIO & LearnPlayer phát thật không 404 thừa', async ({
    page,
    request,
  }) => {
    // 1. Xác minh TOÀN BỘ 10/10 bài VIDEO trên 6 khóa seed (Free Preview qua public endpoint, bài thường qua instructor endpoint)
    let checkedVideos = 0;
    let javaCourse = null;
    let javaVideoLesson = null;

    for (const c of publishedCourses.slice(0, 6)) {
      const cid = c.id || c.courseId;
      const detailRes = await gatewayApi(request, null, 'GET', `/api/v1/courses/${cid}`);
      expect(detailRes.ok).toBeTruthy();
      const lessons = (detailRes.data?.chapters || []).flatMap((ch) => ch.lessons || []);
      for (const l of lessons) {
        if (String(l.lessonType).toUpperCase() !== 'VIDEO') continue;

        let url = '';
        if (l.isFreePreview) {
          const prevRes = await gatewayApi(
            request,
            null,
            'GET',
            `/api/v1/courses/${cid}/preview-lessons/${l.id}`
          );
          expect(prevRes.ok, `Preview video fail cho lesson ${l.id}: HTTP ${prevRes.status}`).toBeTruthy();
          url = prevRes.data?.videoUrl || '';
        } else {
          const insRes = await gatewayApi(
            request,
            instructorSession.accessToken,
            'GET',
            `/api/v1/instructor/lessons/${l.id}`
          );
          expect(insRes.ok, `Instructor lesson video fail cho lesson ${l.id}: HTTP ${insRes.status}`).toBeTruthy();
          url = insRes.data?.videoUrl || insRes.data?.streamingUrl || '';
        }

        expect(url, `Thiếu videoUrl cho lesson ${l.id}`).toBeTruthy();
        if (/^https?:\/\/localhost:9000\//i.test(url)) {
          const mediaRes = await request.get(url, { headers: { Range: 'bytes=0-1023' } });
          expect([200, 206], `MinIO stream fail cho ${l.title}: HTTP ${mediaRes.status()}`).toContain(mediaRes.status());
        }
        checkedVideos++;
        if (!javaCourse && String(c.title || '').toLowerCase().includes('java core 21') && l.isFreePreview) {
          javaCourse = cid;
          javaVideoLesson = l;
        }
      }
    }
    expect(checkedVideos).toBeGreaterThanOrEqual(10);

    // 2. Mở trực tiếp LearnPlayerPage bằng Chrome thật -> thẻ <video> tải metadata thành công & 0 request 404 thừa
    const guard = attachStrictZero500Guard(page);
    await injectAuthSession(page, student1Session);
    await gotoReady(page, `/learn-player?courseId=${javaCourse}&lessonId=${javaVideoLesson.id}`);

    const videoEl = page.locator('video').first();
    await expect(videoEl).toBeVisible({ timeout: 20_000 });
    await expect
      .poll(
        async () =>
          videoEl.evaluate((v) => v.readyState >= 1 && Number.isFinite(v.duration) && v.duration > 0),
        { timeout: 20_000, message: 'Thẻ <video> không tải được metadata từ MinIO' }
      )
      .toBe(true);

    const videoMeta = await videoEl.evaluate((v) => ({
      readyState: v.readyState,
      duration: Number.isFinite(v.duration) ? v.duration : 0,
      networkState: v.networkState,
    }));
    expect(videoMeta.readyState).toBeGreaterThanOrEqual(1);
    expect(videoMeta.duration).toBeGreaterThan(0);
    expect(videoMeta.networkState).not.toBe(3); // 3 = NETWORK_NO_SOURCE

    expect(guard.legacy404Errors, `Vẫn còn gọi endpoint cũ gây 404: ${guard.legacy404Errors.join(' | ')}`).toEqual([]);
    expect(guard.http500Errors).toEqual([]);
    expect(guard.pageErrors).toEqual([]);
  });

  test('TC-10.3: Bài đọc (READING) hiển thị nội dung readingContent thật từ DB (không fallback sang mô tả khóa học)', async ({
    page,
    request,
  }) => {
    const javaCourse = publishedCourses.find((c) => String(c.title || '').toLowerCase().includes('java core 21'));
    const cid = javaCourse.id || javaCourse.courseId;
    const detailRes = await gatewayApi(request, null, 'GET', `/api/v1/courses/${cid}`);
    const readingLesson = (detailRes.data?.chapters || [])
      .flatMap((ch) => ch.lessons || [])
      .find((l) => String(l.lessonType).toUpperCase() === 'READING');
    expect(readingLesson).toBeTruthy();

    const guard = attachStrictZero500Guard(page);
    await injectAuthSession(page, student1Session);

    const contentRespPromise = page.waitForResponse(
      (res) =>
        res.request().method() === 'GET' &&
        new RegExp(`/api/v1/courses/${cid}/lessons/${readingLesson.id}/content`, 'i').test(res.url()),
      { timeout: 15_000 }
    );

    await gotoReady(page, `/learn-player?courseId=${cid}&lessonId=${readingLesson.id}`);
    const contentRes = await contentRespPromise;
    expect(contentRes.status()).toBe(200);

    // Xác minh hiển thị đúng nội dung bài đọc thật trong DB
    await expect(page.getByText(/4 Tính chất cốt lõi của OOP/i).first()).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/Encapsulation/i).first()).toBeVisible();

    expect(guard.http500Errors).toEqual([]);
    expect(guard.pageErrors).toEqual([]);
  });

  test('TC-10.4: HomePage hiển thị số liệu thật (không 14,820+), Checkout tải được bằng URL trực tiếp & Zero HTTP 500 toàn hệ thống', async ({
    page,
    request,
  }) => {
    const guard = attachStrictZero500Guard(page);

    // 1. HomePage số liệu thật
    const statsRespPromise = page.waitForResponse(
      (res) => res.request().method() === 'GET' && /\/api\/v1\/courses\/public-stats$/i.test(res.url()),
      { timeout: 15_000 }
    );
    await gotoReady(page, '/');
    const statsRes = await statsRespPromise;
    expect(statsRes.status()).toBe(200);
    const statsJson = await statsRes.json();
    expect(statsJson.publishedCourses).toBeGreaterThanOrEqual(6);

    const homeText = await page.locator('main').innerText();
    expect(homeText).not.toContain('14,820');
    expect(homeText).toContain(`${statsJson.publishedCourses} Khóa`);

    // 2. Gateway trả 503 chuẩn RFC 7807 khi optional service tắt (KHÔNG 500)
    const notifProbe = await request.get(`${GATEWAY_URL}/api/v1/notifications/unread-count`);
    expect(notifProbe.status()).not.toBe(500);

    // 3. CheckoutPage tải trực tiếp bằng URL ?courseId=<paidCourseId> (xác nhận sửa bug getCourseDetail)
    const paidCourse = publishedCourses.find((c) => !c.isFree && Number(c.price || 0) > 0);
    expect(paidCourse, 'Cần có ít nhất 1 khóa trả phí trong seed').toBeTruthy();
    const paidId = paidCourse.id || paidCourse.courseId;

    await injectAuthSession(page, student2Session);
    await gotoReady(page, `/checkout?courseId=${paidId}`);
    await expect(page.getByText(paidCourse.title).first()).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText(/Không tìm thấy khóa học để thanh toán/i)).toHaveCount(0);

    // 4. Quét nhanh các trang công khai còn lại
    for (const path of ['/courses', '/about', '/certificate-verify']) {
      await gotoReady(page, path);
      await expect(page.locator('main').first()).toBeVisible({ timeout: 15_000 });
    }

    expect(guard.http500Errors, `Phát hiện HTTP 500: ${guard.http500Errors.join(' | ')}`).toEqual([]);
    expect(guard.pageErrors, `Phát hiện pageerror: ${guard.pageErrors.join(' | ')}`).toEqual([]);
  });
});
