import { test, expect } from '@playwright/test';
import { ACCOUNTS, GATEWAY_URL, gatewayApi, loginViaApi } from '../helpers/auth.js';
import {
  cleanupCourseSafe,
  createDraftCourseWithCurriculum,
  enrollStudentViaApi,
  getFirstCategoryId,
  publishCourseViaApi,
  uniqueTag,
} from '../helpers/api-factory.js';

test.describe('@api @security @fsm Ma trận FSM, RBAC, Gateway Isolation & Negative Boundaries (Course + Community)', () => {
  let adminSession;
  let instructorSession;
  let student1Session;
  let categoryId;

  test.beforeAll(async ({ request }) => {
    adminSession = await loginViaApi(request, ACCOUNTS.admin);
    instructorSession = await loginViaApi(request, ACCOUNTS.instructor);
    student1Session = await loginViaApi(request, ACCOUNTS.student1);
    categoryId = await getFirstCategoryId(request);
  });

  test('TC-08.1 & TC-08.2: Vi phạm BR-COURSE-01, BR-COURSE-02 & chuyển trạng thái FSM trái phép', async ({ request }) => {
    const tag = uniqueTag('FSM');
    let emptyCourseId = null;
    let lockedCourseId = null;
    let publishedCourseId = null;

    try {
      // 1. Tạo khóa DRAFT rỗng (không chương/bài) -> submit-review phải bị chặn (BR-COURSE-01: 400/422)
      const createEmpty = await gatewayApi(request, instructorSession.accessToken, 'POST', '/api/v1/instructor/courses', {
        title: `E2E Empty Course ${tag}`,
        shortDescription: 'Empty course test',
        description: 'Empty course description',
        categoryId,
        level: 'BEGINNER',
        isFree: true,
        price: 0,
      });
      expect(createEmpty.ok).toBeTruthy();
      emptyCourseId = createEmpty.data?.id || createEmpty.data?.courseId;

      const submitEmpty = await gatewayApi(
        request,
        instructorSession.accessToken,
        'POST',
        `/api/v1/instructor/courses/${emptyCourseId}/submit-review`
      );
      expect([400, 422], `Nộp duyệt khóa rỗng phải trả 400/422, thực tế: ${submitEmpty.status}`).toContain(
        submitEmpty.status
      );

      // 2. Admin approve khóa đang ở DRAFT -> phải bị chặn 409
      const approveDraft = await gatewayApi(
        request,
        adminSession.accessToken,
        'POST',
        `/api/v1/admin/courses/${emptyCourseId}/approve`
      );
      expect([400, 409], `Approve khóa DRAFT phải bị chặn 400/409, thực tế: ${approveDraft.status}`).toContain(
        approveDraft.status
      );

      // 3. Tạo Shadow Draft trên khóa DRAFT -> phải bị chặn 400/409 (BR-COURSE-04)
      const draftOnDraft = await gatewayApi(
        request,
        instructorSession.accessToken,
        'POST',
        `/api/v1/instructor/courses/${emptyCourseId}/shadow-draft`
      );
      expect([400, 409, 422], `Tạo Shadow Draft trên khóa DRAFT phải bị chặn, thực tế: ${draftOnDraft.status}`).toContain(
        draftOnDraft.status
      );

      // 4. BR-COURSE-02: Khóa đang PENDING_REVIEW bị khóa chỉnh sửa (409) & Reject thiếu lý do (400)
      const built = await createDraftCourseWithCurriculum(request, instructorSession.accessToken, {
        tag,
        title: `E2E Pending Lock ${tag}`,
        categoryId,
      });
      lockedCourseId = built.courseId;

      const submitOk = await gatewayApi(
        request,
        instructorSession.accessToken,
        'POST',
        `/api/v1/instructor/courses/${lockedCourseId}/submit-review`
      );
      expect(submitOk.ok).toBeTruthy();

      const editLocked = await gatewayApi(
        request,
        instructorSession.accessToken,
        'PUT',
        `/api/v1/instructor/courses/${lockedCourseId}`,
        { title: `Should Fail ${tag}` }
      );
      expect(editLocked.status, 'Sửa khóa học khi đang PENDING_REVIEW phải trả 409').toBe(409);

      const rejectEmptyReason = await gatewayApi(
        request,
        adminSession.accessToken,
        'POST',
        `/api/v1/admin/courses/${lockedCourseId}/reject`,
        { reason: '' }
      );
      expect(rejectEmptyReason.status, 'Admin reject thiếu lý do phải trả 400').toBe(400);

      // 5. Tạo Shadow Draft trùng lần 2 -> 409 & Suspend thiếu lý do -> 400
      const pub = await createDraftCourseWithCurriculum(request, instructorSession.accessToken, {
        tag: `${tag}-PUB`,
        title: `E2E Dup Draft ${tag}`,
        categoryId,
      });
      await publishCourseViaApi(request, instructorSession.accessToken, adminSession.accessToken, pub.courseId);
      publishedCourseId = pub.courseId;

      const sd1 = await gatewayApi(
        request,
        instructorSession.accessToken,
        'POST',
        `/api/v1/instructor/courses/${publishedCourseId}/shadow-draft`
      );
      expect(sd1.ok).toBeTruthy();

      const sd2 = await gatewayApi(
        request,
        instructorSession.accessToken,
        'POST',
        `/api/v1/instructor/courses/${publishedCourseId}/shadow-draft`
      );
      expect(sd2.status, 'Tạo Shadow Draft thứ 2 khi đang tồn tại phải trả 409').toBe(409);

      const suspendEmptyReason = await gatewayApi(
        request,
        adminSession.accessToken,
        'POST',
        `/api/v1/admin/courses/${publishedCourseId}/suspend`,
        { reason: '' }
      );
      expect(suspendEmptyReason.status, 'Suspend khóa học thiếu lý do phải trả 400').toBe(400);
    } finally {
      await cleanupCourseSafe(request, adminSession.accessToken, publishedCourseId);
      await cleanupCourseSafe(request, adminSession.accessToken, lockedCourseId);
      await cleanupCourseSafe(request, adminSession.accessToken, emptyCourseId);
    }
  });

  test('TC-08.3: Bảo mật RBAC (Student gọi API Instructor/Admin -> 403) & Gateway chặn /internal/**', async ({
    request,
  }) => {
    // Student gọi API Instructor -> 403
    const stuCreateCourse = await gatewayApi(request, student1Session.accessToken, 'POST', '/api/v1/instructor/courses', {
      title: 'Unauthorized Student Course',
      categoryId,
      level: 'BEGINNER',
      isFree: true,
      price: 0,
    });
    expect(stuCreateCourse.status, 'Student tạo khóa học phải bị chặn 403').toBe(403);

    // Student gọi API Admin -> 403
    const stuAdminPending = await gatewayApi(
      request,
      student1Session.accessToken,
      'GET',
      '/api/v1/admin/courses/pending-review'
    );
    expect(stuAdminPending.status, 'Student xem hàng chờ duyệt Admin phải bị chặn 403').toBe(403);

    const stuCreateCategory = await gatewayApi(request, student1Session.accessToken, 'POST', '/api/v1/admin/categories', {
      name: 'Unauthorized Category',
      description: 'Should be forbidden',
    });
    expect(stuCreateCategory.status, 'Student tạo danh mục Admin phải bị chặn 403').toBe(403);

    // Gateway InternalAccessBlockFilter chặn mọi truy cập từ ngoài vào /internal/**
    const internalRes = await request.get(`${GATEWAY_URL}/internal/courses/00000000-0000-0000-0000-000000000000`, {
      headers: { Authorization: `Bearer ${adminSession.accessToken}` },
    });
    expect([403, 404], `Gateway phải chặn /internal/** từ bên ngoài (thực tế: ${internalRes.status()})`).toContain(
      internalRes.status()
    );
  });

  test('TC-08.4: Biên phân trang, Review trùng (409), Rating ngoài 1..5 (400), Timestamp âm & Khóa chưa PUBLISHED (403)', async ({
    request,
  }) => {
    const tag = uniqueTag('NEG');
    let draftCourseId = null;
    let draftLessonId = null;
    let pubCourseId = null;
    let pubLessonId = null;

    try {
      // 1. Biên phân trang công khai
      const negPage = await gatewayApi(request, null, 'GET', '/api/v1/courses?page=-1&size=10');
      expect(negPage.status, 'GET /courses?page=-1 phải trả 400').toBe(400);

      const zeroSize = await gatewayApi(request, null, 'GET', '/api/v1/courses?page=0&size=0');
      expect(zeroSize.status, 'GET /courses?size=0 phải trả 400').toBe(400);

      // 2. Q&A / Review / Announcement trên khóa chưa PUBLISHED (DRAFT) -> 403
      const draftBuilt = await createDraftCourseWithCurriculum(request, instructorSession.accessToken, {
        tag: `${tag}-DRAFT`,
        title: `E2E Draft Community Block ${tag}`,
        categoryId,
      });
      draftCourseId = draftBuilt.courseId;
      draftLessonId = draftBuilt.lessons[0].id;

      const qaOnDraft = await gatewayApi(
        request,
        student1Session.accessToken,
        'POST',
        `/api/v1/lessons/${draftLessonId}/qa/threads`,
        { courseId: draftCourseId, title: 'QA on draft', content: 'Should fail', videoTimestampSeconds: 10 }
      );
      expect(qaOnDraft.status, 'Tạo Q&A trên khóa DRAFT phải bị chặn 403').toBe(403);

      const revOnDraft = await gatewayApi(
        request,
        student1Session.accessToken,
        'POST',
        `/api/v1/courses/${draftCourseId}/reviews`,
        { rating: 5, comment: 'Review on draft' }
      );
      expect(revOnDraft.status, 'Tạo Review trên khóa DRAFT phải bị chặn 403').toBe(403);

      const ancOnDraft = await gatewayApi(
        request,
        instructorSession.accessToken,
        'POST',
        `/api/v1/instructor/courses/${draftCourseId}/announcements`,
        { title: 'Anc on draft', content: 'Should fail' }
      );
      expect(ancOnDraft.status, 'Tạo Announcement trên khóa DRAFT phải bị chặn 403').toBe(403);

      // 3. Khóa PUBLISHED + student1 ghi danh: Rating 0 & 6 -> 400, Review trùng -> 409, videoTimestampSeconds = -5 -> 400
      const pub = await createDraftCourseWithCurriculum(request, instructorSession.accessToken, {
        tag: `${tag}-PUB2`,
        title: `E2E Negative Community ${tag}`,
        categoryId,
      });
      await publishCourseViaApi(request, instructorSession.accessToken, adminSession.accessToken, pub.courseId);
      pubCourseId = pub.courseId;
      pubLessonId = pub.lessons[0].id;
      await enrollStudentViaApi(request, student1Session.accessToken, pubCourseId);

      const rating0 = await gatewayApi(
        request,
        student1Session.accessToken,
        'POST',
        `/api/v1/courses/${pubCourseId}/reviews`,
        { rating: 0, comment: 'Invalid 0 star' }
      );
      expect(rating0.status, 'Rating = 0 phải trả 400').toBe(400);

      const rating6 = await gatewayApi(
        request,
        student1Session.accessToken,
        'POST',
        `/api/v1/courses/${pubCourseId}/reviews`,
        { rating: 6, comment: 'Invalid 6 star' }
      );
      expect(rating6.status, 'Rating = 6 phải trả 400').toBe(400);

      const rev1 = await gatewayApi(
        request,
        student1Session.accessToken,
        'POST',
        `/api/v1/courses/${pubCourseId}/reviews`,
        { rating: 5, comment: 'First valid review' }
      );
      expect(rev1.ok).toBeTruthy();

      const revDup = await gatewayApi(
        request,
        student1Session.accessToken,
        'POST',
        `/api/v1/courses/${pubCourseId}/reviews`,
        { rating: 4, comment: 'Duplicate review should 409' }
      );
      expect(revDup.status, 'Gửi review thứ 2 khi đã có review active phải trả 409').toBe(409);

      const negTimestamp = await gatewayApi(
        request,
        student1Session.accessToken,
        'POST',
        `/api/v1/lessons/${pubLessonId}/qa/threads`,
        { courseId: pubCourseId, title: 'Neg timestamp', content: 'Should 400', videoTimestampSeconds: -5 }
      );
      expect(negTimestamp.status, 'videoTimestampSeconds = -5 phải trả 400').toBe(400);
    } finally {
      if (pubCourseId) {
        await gatewayApi(request, student1Session.accessToken, 'DELETE', `/api/v1/courses/${pubCourseId}/reviews/me`).catch(
          () => {}
        );
      }
      await cleanupCourseSafe(request, adminSession.accessToken, pubCourseId);
      await cleanupCourseSafe(request, adminSession.accessToken, draftCourseId);
    }
  });
});
