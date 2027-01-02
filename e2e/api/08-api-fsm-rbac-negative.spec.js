import { test, expect } from '@playwright/test';
import {
  ACCOUNTS,
  GATEWAY_URL,
  deleteTempE2EUser,
  gatewayApi,
  loginViaApi,
  seedTempE2EUser,
} from '../helpers/auth.js';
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

  test('TC-08.5: BR-COURSE-03 Reading Content Guard — Guest bị 403 với bài READING khóa, 200 với bài Free Preview & Student đã ghi danh', async ({
    request,
  }) => {
    const tag = uniqueTag('READG');
    let courseId = null;

    try {
      const built = await createDraftCourseWithCurriculum(request, instructorSession.accessToken, {
        tag,
        title: `E2E Reading Guard ${tag}`,
        categoryId,
        includeVideo: true,
        includeReading: true,
      });
      courseId = built.courseId;
      const lockedReadingId = built.lessons.find((l) => l.type === 'READING').id;

      const freeReadRes = await gatewayApi(
        request,
        instructorSession.accessToken,
        'POST',
        `/api/v1/instructor/chapters/${built.chapterId}/lessons`,
        {
          title: `Bài 3: Free Reading ${tag}`,
          lessonType: 'READING',
          isFreePreview: true,
          sortOrder: 3,
          readingContent: `Nội dung đọc thử công khai ${tag} dài hơn hai mươi ký tự.`,
          readingEstimatedMinutes: 4,
        }
      );
      expect(freeReadRes.ok).toBeTruthy();
      const freeReadingId = freeReadRes.data?.id || freeReadRes.data?.lessonId;

      // Gán readingContent qua PUT /api/v1/instructor/lessons/{id} cho cả 2 bài READING
      const putLockedRead = await gatewayApi(
        request,
        instructorSession.accessToken,
        'PUT',
        `/api/v1/instructor/lessons/${lockedReadingId}`,
        {
          title: `Bài 2: Reading ${tag}`,
          readingContent: `Nội dung bài đọc khóa cần ghi danh ${tag} dài hơn hai mươi ký tự.`,
          isFreePreview: false,
        }
      );
      expect(putLockedRead.ok).toBeTruthy();

      const putFreeRead = await gatewayApi(
        request,
        instructorSession.accessToken,
        'PUT',
        `/api/v1/instructor/lessons/${freeReadingId}`,
        {
          title: `Bài 3: Free Reading ${tag}`,
          readingContent: `Nội dung đọc thử công khai ${tag} dài hơn hai mươi ký tự.`,
          isFreePreview: true,
        }
      );
      expect(putFreeRead.ok).toBeTruthy();

      await publishCourseViaApi(request, instructorSession.accessToken, adminSession.accessToken, courseId);

      // 1. Guest gọi bài READING khóa -> 403
      const guestLocked = await gatewayApi(
        request,
        null,
        'GET',
        `/api/v1/courses/${courseId}/lessons/${lockedReadingId}/content`
      );
      expect([401, 403], `Guest gọi bài READING khóa phải bị chặn 401/403, thực tế HTTP ${guestLocked.status}`).toContain(
        guestLocked.status
      );

      // 2. Guest gọi bài READING Free Preview -> 200 kèm readingContent thật
      const guestFree = await gatewayApi(
        request,
        null,
        'GET',
        `/api/v1/courses/${courseId}/lessons/${freeReadingId}/content`
      );
      expect(guestFree.status, 'Guest gọi bài READING Free Preview phải trả 200').toBe(200);
      expect(String(guestFree.data?.readingContent || '')).toContain(tag);

      // 3. Student1 đã ghi danh gọi bài READING khóa -> 200 kèm readingContent thật
      await enrollStudentViaApi(request, student1Session.accessToken, courseId);
      const enrolledRead = await gatewayApi(
        request,
        student1Session.accessToken,
        'GET',
        `/api/v1/courses/${courseId}/lessons/${lockedReadingId}/content`
      );
      expect(enrolledRead.status, 'Student đã ghi danh gọi bài READING khóa phải trả 200').toBe(200);
      expect(String(enrolledRead.data?.readingContent || '')).toContain(tag);
    } finally {
      await cleanupCourseSafe(request, adminSession.accessToken, courseId);
    }
  });

  test('TC-08.6: Cross-Instructor IDOR — Giảng viên B bị chặn 403 khi thao tác trên khóa học, Shadow Draft, Announcement & Q&A của Giảng viên A', async ({
    request,
  }) => {
    const tag = uniqueTag('IDORI').toLowerCase();
    const otherInstructorEmail = `e2e-inst-${tag}@brainzone.vn`;
    let courseId = null;
    let lessonId = null;
    let threadId = null;

    const seededInstB = seedTempE2EUser({
      email: otherInstructorEmail,
      fullName: `E2E Instructor B ${tag}`,
      roleCode: 'ROLE_INSTRUCTOR',
    });

    try {
      const instBSession = await loginViaApi(request, {
        email: seededInstB.email,
        password: seededInstB.password,
      });

      const built = await createDraftCourseWithCurriculum(request, instructorSession.accessToken, {
        tag: tag.toUpperCase(),
        title: `E2E Instructor A Course ${tag}`,
        categoryId,
      });
      courseId = built.courseId;
      lessonId = built.lessons[0].id;
      await publishCourseViaApi(request, instructorSession.accessToken, adminSession.accessToken, courseId);
      await enrollStudentViaApi(request, student1Session.accessToken, courseId);

      const qaRes = await gatewayApi(
        request,
        student1Session.accessToken,
        'POST',
        `/api/v1/lessons/${lessonId}/qa/threads`,
        { courseId, title: `Q&A IDOR ${tag}`, content: 'Nội dung câu hỏi kiểm thử IDOR giảng viên', videoTimestampSeconds: 5 }
      );
      expect(qaRes.ok).toBeTruthy();
      threadId = qaRes.data?.id || qaRes.data?.threadId;

      const putCourse = await gatewayApi(
        request,
        instBSession.accessToken,
        'PUT',
        `/api/v1/instructor/courses/${courseId}`,
        { title: 'Hacked by Inst B', categoryId, level: 'BEGINNER', isFree: true, price: 0 }
      );
      expect(putCourse.status, 'Instructor B sửa khóa của Instructor A phải bị chặn 403').toBe(403);

      const shadowB = await gatewayApi(
        request,
        instBSession.accessToken,
        'POST',
        `/api/v1/instructor/courses/${courseId}/shadow-draft`
      );
      expect(shadowB.status, 'Instructor B tạo Shadow Draft khóa của Instructor A phải bị chặn 403').toBe(403);

      const ancB = await gatewayApi(
        request,
        instBSession.accessToken,
        'POST',
        `/api/v1/instructor/courses/${courseId}/announcements`,
        { title: 'Fake Announcement', content: 'Should be forbidden' }
      );
      expect(ancB.status, 'Instructor B đăng Announcement khóa người khác phải bị chặn 403').toBe(403);

      const pinB = await gatewayApi(
        request,
        instBSession.accessToken,
        'PATCH',
        `/api/v1/instructor/qa/threads/${threadId}/pin`,
        { isPinned: true }
      );
      expect(pinB.status, 'Instructor B ghim Q&A khóa người khác phải bị chặn 403').toBe(403);

      const resolveB = await gatewayApi(
        request,
        instBSession.accessToken,
        'PATCH',
        `/api/v1/qa/threads/${threadId}/resolve`,
        { isResolved: true }
      );
      expect(resolveB.status, 'Instructor B resolve Q&A khóa người khác phải bị chặn 403').toBe(403);
    } finally {
      await cleanupCourseSafe(request, adminSession.accessToken, courseId);
      deleteTempE2EUser(otherInstructorEmail);
    }
  });

  test('TC-08.7 & TC-08.8: Cross-Student Q&A IDOR (403) + Negative Boundaries (YouTube URL sai, Review khóa SUSPENDED, Reorder rỗng)', async ({
    request,
  }) => {
    const tag = uniqueTag('IDORS');
    const student2Session = await loginViaApi(request, ACCOUNTS.student2);
    let courseId = null;

    try {
      const built = await createDraftCourseWithCurriculum(request, instructorSession.accessToken, {
        tag,
        title: `E2E Student IDOR & Neg ${tag}`,
        categoryId,
      });
      courseId = built.courseId;
      const videoLessonId = built.lessons[0].id;

      const badYt = await gatewayApi(
        request,
        instructorSession.accessToken,
        'PUT',
        `/api/v1/instructor/lessons/${videoLessonId}/video/youtube`,
        { youtubeUrl: 'https://invalid-domain.example/not-youtube', durationSeconds: 120 }
      );
      expect(badYt.status, 'YouTube URL không hợp lệ phải trả 400').toBe(400);

      const emptyReorder = await gatewayApi(
        request,
        adminSession.accessToken,
        'PUT',
        '/api/v1/admin/categories/reorder',
        { orderedCategoryIds: [] }
      );
      expect(emptyReorder.status, 'PUT /admin/categories/reorder với mảng rỗng phải trả 400').toBe(400);

      await publishCourseViaApi(request, instructorSession.accessToken, adminSession.accessToken, courseId);
      await enrollStudentViaApi(request, student1Session.accessToken, courseId);
      await enrollStudentViaApi(request, student2Session.accessToken, courseId);

      const threadRes = await gatewayApi(
        request,
        student1Session.accessToken,
        'POST',
        `/api/v1/lessons/${videoLessonId}/qa/threads`,
        { courseId, title: `Student1 Thread ${tag}`, content: 'Câu hỏi của học viên 1', videoTimestampSeconds: 15 }
      );
      expect(threadRes.ok).toBeTruthy();
      const threadId = threadRes.data?.id || threadRes.data?.threadId;

      const ansRes = await gatewayApi(
        request,
        student1Session.accessToken,
        'POST',
        `/api/v1/qa/threads/${threadId}/answers`,
        { content: 'Bình luận bổ sung của học viên 1' }
      );
      expect(ansRes.ok).toBeTruthy();
      const answerId = ansRes.data?.id || ansRes.data?.answerId;

      const putThreadByS2 = await gatewayApi(
        request,
        student2Session.accessToken,
        'PUT',
        `/api/v1/qa/threads/${threadId}`,
        { title: 'Hacked title', content: 'Hacked body' }
      );
      expect(putThreadByS2.status, 'Student2 sửa Q&A thread của Student1 phải bị 403').toBe(403);

      const delThreadByS2 = await gatewayApi(
        request,
        student2Session.accessToken,
        'DELETE',
        `/api/v1/qa/threads/${threadId}`
      );
      expect(delThreadByS2.status, 'Student2 xóa Q&A thread của Student1 phải bị 403').toBe(403);

      const putAnsByS2 = await gatewayApi(
        request,
        student2Session.accessToken,
        'PUT',
        `/api/v1/qa/answers/${answerId}`,
        { content: 'Hacked answer' }
      );
      expect(putAnsByS2.status, 'Student2 sửa Q&A answer của Student1 phải bị 403').toBe(403);

      const delAnsByS2 = await gatewayApi(
        request,
        student2Session.accessToken,
        'DELETE',
        `/api/v1/qa/answers/${answerId}`
      );
      expect(delAnsByS2.status, 'Student2 xóa Q&A answer của Student1 phải bị 403').toBe(403);

      const suspendRes = await gatewayApi(
        request,
        adminSession.accessToken,
        'POST',
        `/api/v1/admin/courses/${courseId}/suspend`,
        { reason: 'E2E test review block on suspended course' }
      );
      expect(suspendRes.ok).toBeTruthy();

      const revOnSuspended = await gatewayApi(
        request,
        student2Session.accessToken,
        'POST',
        `/api/v1/courses/${courseId}/reviews`,
        { rating: 4, comment: 'Should be blocked on suspended course' }
      );
      expect([400, 403], `Review trên khóa SUSPENDED phải bị chặn 400/403, thực tế HTTP ${revOnSuspended.status}`).toContain(
        revOnSuspended.status
      );
    } finally {
      await cleanupCourseSafe(request, adminSession.accessToken, courseId);
    }
  });
});
