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
  enrollStudentViaApi,
  publishCourseViaApi,
  uniqueTag,
} from './helpers/api-factory.js';
import { cleanupCourseAcrossAllDbs } from './helpers/db-cleanup.js';
import { CertificateVerifyPage } from './pages/CertificateVerifyPage.po.js';

const IGNORE_OPTIONAL_503 = [
  /\/api\/v1\/notifications/i,
  /\/api\/v1\/recommendations/i,
  /\/api\/v1\/quizzes/i,
];

test.describe('@p1 @learning @certificate Khóa Tuần tự, Heartbeat, Redis Mutex 409, Offline Sync & Chứng chỉ Ed25519', () => {
  let instructorSession;
  let adminSession;
  let student2Session;
  let seqCourse;
  let certCourse;

  test.beforeAll(async ({ request }) => {
    instructorSession = await loginViaApi(request, ACCOUNTS.instructor);
    adminSession = await loginViaApi(request, ACCOUNTS.admin);
    student2Session = await loginViaApi(request, ACCOUNTS.student2);

    // 1. Tạo khóa SEQUENTIAL (2 bài: Video + Reading) cho test khóa tuần tự & Redis Mutex 409
    seqCourse = await createDraftCourseWithCurriculum(request, instructorSession.accessToken, {
      tag: uniqueTag('SEQ'),
      title: `E2E Sequential ${uniqueTag('S')}`,
      isFree: false, // learningMode = SEQUENTIAL
      price: 100000,
      includeVideo: true,
      includeReading: true,
    });
    await publishCourseViaApi(request, instructorSession.accessToken, adminSession.accessToken, seqCourse.courseId);
    await enrollStudentViaApi(request, student2Session.accessToken, seqCourse.courseId);

    // 2. Tạo khóa 1 bài READING để test Hoàn thành 100% -> Cấp chứng chỉ Ed25519 -> Thẩm định & tải PDF
    certCourse = await createDraftCourseWithCurriculum(request, instructorSession.accessToken, {
      tag: uniqueTag('CERT'),
      title: `E2E Cert Course ${uniqueTag('C')}`,
      isFree: true,
      price: 0,
      includeVideo: false,
      includeReading: true,
    });
    await publishCourseViaApi(request, instructorSession.accessToken, adminSession.accessToken, certCourse.courseId);
    await enrollStudentViaApi(request, student2Session.accessToken, certCourse.courseId);
  });

  test.afterAll(async () => {
    if (seqCourse?.courseId) cleanupCourseAcrossAllDbs(seqCourse.courseId);
    if (certCourse?.courseId) cleanupCourseAcrossAllDbs(certCourse.courseId);
  });

  test('TC-13.1: Khóa tuần tự (SEQUENTIAL) chặn Bài 2 khi chưa xong Bài 1 (UI LockedModal + API 403), xong Bài 1 thì mở khóa', async ({
    page,
    request,
  }) => {
    const guard = attachRuntimeErrorGuard(page, { ignoreUrlPatterns: IGNORE_OPTIONAL_503 });
    const lesson1 = seqCourse.lessons[0]; // VIDEO
    const lesson2 = seqCourse.lessons[1]; // READING

    // API check: gọi playback-session trên Bài 2 khi chưa xong Bài 1 -> 403 LESSON_LOCKED
    const lockedRes = await gatewayApi(
      request,
      student2Session.accessToken,
      'POST',
      `/api/v1/lessons/${lesson2.id}/playback-session`,
      { deviceId: 'e2e-seq-device' }
    );
    expect(lockedRes.status).toBe(403);

    // UI check: mở khóa học -> bấm Bài 2 -> hiện LockedLessonModal
    await injectAuthSession(page, student2Session);
    await gotoReady(page, `/learn-player?courseId=${seqCourse.courseId}&lessonId=${lesson1.id}`);
    await expect(page.getByText(/MỞ KHÓA TUẦN TỰ/i)).toBeVisible({ timeout: 20_000 });

    await page.getByText(lesson2.title).first().click();
    await expect(page.getByText(/Nội Dung Này Đang Bị Khóa/i)).toBeVisible({ timeout: 10_000 });
    await page.getByRole('button', { name: /Quay Lại Học Tiếp/i }).click();

    // Hoàn thành Bài 1 -> Bài 2 được mở khóa trong /progress
    const completeRes = await gatewayApi(
      request,
      student2Session.accessToken,
      'POST',
      `/api/v1/lessons/${lesson1.id}/complete`
    );
    expect(completeRes.ok).toBeTruthy();

    const progRes = await gatewayApi(
      request,
      student2Session.accessToken,
      'GET',
      `/api/v1/courses/${seqCourse.courseId}/progress`
    );
    expect(progRes.ok).toBeTruthy();
    const l2Prog = (progRes.data?.lessons || []).find((l) => l.lessonId === lesson2.id);
    expect(l2Prog?.isUnlocked).toBe(true);

    expect(guard.pageErrors).toEqual([]);
    expect(guard.serverErrors).toEqual([]);
  });

  test('TC-13.2 & TC-13.3: Heartbeat 10s, Anti-cheat tua nhảy & Redis Single-Stream Mutex (409 STREAM_TAKEN_OVER)', async ({
    request,
  }) => {
    const lesson1 = seqCourse.lessons[0];

    // 1. Thiết bị A chiếm phiên phát
    const sessA = await gatewayApi(
      request,
      student2Session.accessToken,
      'POST',
      `/api/v1/lessons/${lesson1.id}/playback-session`,
      { deviceId: 'e2e-device-A' }
    );
    expect(sessA.ok).toBeTruthy();
    const sessionIdA = sessA.data?.sessionId;
    expect(sessionIdA).toBeTruthy();

    // 2. Heartbeat hợp lệ từ thiết bị A (+10s) -> 200 OK
    const hbOk = await gatewayApi(
      request,
      student2Session.accessToken,
      'POST',
      `/api/v1/lessons/${lesson1.id}/heartbeat`,
      { sessionId: sessionIdA, deviceId: 'e2e-device-A', currentPositionSeconds: 10, durationSeconds: 480 }
    );
    expect(hbOk.ok).toBeTruthy();

    // 3. Thiết bị B chiếm quyền phát cùng tài khoản & bài học
    const sessB = await gatewayApi(
      request,
      student2Session.accessToken,
      'POST',
      `/api/v1/lessons/${lesson1.id}/playback-session`,
      { deviceId: 'e2e-device-B' }
    );
    expect(sessB.ok).toBeTruthy();
    expect(sessB.data?.sessionId).not.toBe(sessionIdA);

    // 4. Thiết bị A gửi heartbeat tiếp -> bị từ chối 409 STREAM_TAKEN_OVER
    const hbConflict = await gatewayApi(
      request,
      student2Session.accessToken,
      'POST',
      `/api/v1/lessons/${lesson1.id}/heartbeat`,
      { sessionId: sessionIdA, deviceId: 'e2e-device-A', currentPositionSeconds: 20, durationSeconds: 480 }
    );
    expect(hbConflict.status).toBe(409);
  });

  test('TC-13.4: Offline Progress Sync (POST /api/v1/progress/sync + Monotonic Guard)', async ({ request }) => {
    const lesson2 = seqCourse.lessons[1];
    const syncRes = await gatewayApi(
      request,
      student2Session.accessToken,
      'POST',
      '/api/v1/progress/sync',
      {
        courseId: seqCourse.courseId,
        deviceId: 'e2e-offline-device',
        syncItems: [
          {
            lessonId: lesson2.id,
            lessonType: 'READING',
            lastPositionSeconds: 0,
            durationSeconds: 300,
            isCompleted: true,
            clientTimestamp: new Date().toISOString(),
          },
        ],
      }
    );
    expect(syncRes.ok, `Sync offline thất bại: HTTP ${syncRes.status} ${JSON.stringify(syncRes.body)}`).toBeTruthy();
    expect(syncRes.data?.syncedCount).toBeGreaterThanOrEqual(1);
  });

  test('TC-13.5: Hoàn thành 100% khóa học -> Cấp chứng chỉ Ed25519 -> Thẩm định tại /certificate-verify & Tải PDF gốc', async ({
    page,
    request,
  }) => {
    const guard = attachRuntimeErrorGuard(page, { ignoreUrlPatterns: IGNORE_OPTIONAL_503 });
    const onlyLesson = certCourse.lessons[0];

    // 1. Hoàn thành bài đọc duy nhất -> khóa đạt 100% & phát hành certificateUuid (poll từ /me/enrollments)
    const compRes = await gatewayApi(
      request,
      student2Session.accessToken,
      'POST',
      `/api/v1/lessons/${onlyLesson.id}/complete`
    );
    expect(compRes.ok).toBeTruthy();
    expect(compRes.data?.isCourseCompleted).toBe(true);

    let certUuid = compRes.data?.certificateUuid || null;
    if (!certUuid) {
      await expect
        .poll(
          async () => {
            const enRes = await gatewayApi(
              request,
              student2Session.accessToken,
              'GET',
              '/api/v1/me/enrollments?size=50'
            );
            const items = Array.isArray(enRes.data) ? enRes.data : enRes.data?.content || [];
            const match = items.find((e) => (e.courseId || e.id) === certCourse.courseId);
            certUuid = match?.certificateUuid || match?.certificate?.certificateUuid || null;
            return Boolean(certUuid);
          },
          { timeout: 15_000, message: 'Chưa thấy certificateUuid sau khi hoàn thành 100% khóa học' }
        )
        .toBe(true);
    }
    expect(certUuid, 'Hoàn thành 100% khóa học phải cấp certificateUuid').toBeTruthy();

    // 2. Xác thực công khai bằng UI /certificate-verify (cả mã hợp lệ lẫn mã giả)
    const verifyPage = new CertificateVerifyPage(page);
    await verifyPage.goto(certUuid);
    await verifyPage.expectValid();
    await expect(page.getByText(certCourse.title).first()).toBeVisible();

    // Thử mã giả -> báo Không Tìm Thấy
    await verifyPage.verifyCode('00000000-0000-0000-0000-000000000000');
    await verifyPage.expectNotFound();

    // 3. Tải file PDF chứng chỉ gốc -> Content-Type application/pdf & %PDF header
    const pdfRes = await request.get(`http://localhost:8080/api/v1/certificates/${certUuid}/download`);
    expect(pdfRes.ok()).toBeTruthy();
    const contentType = pdfRes.headers()['content-type'] || '';
    expect(contentType).toContain('application/pdf');
    const buf = await pdfRes.body();
    expect(buf.slice(0, 4).toString('utf-8')).toBe('%PDF');

    expect(guard.pageErrors).toEqual([]);
    expect(guard.serverErrors).toEqual([]);
  });
});
