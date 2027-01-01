import { test, expect } from '@playwright/test';
import {
  ACCOUNTS,
  attachRuntimeErrorGuard,
  gatewayApi,
  injectAuthSession,
  loginViaApi,
} from './helpers/auth.js';

async function findFreeCourseWithTwoLessons(request) {
  const listRes = await gatewayApi(request, null, 'GET', '/api/v1/courses?page=0&size=20');
  expect(listRes.ok).toBeTruthy();
  const courses = (listRes.data?.content || []).filter((c) => c.isFree || Number(c.price || 0) === 0);
  expect(courses.length, 'Cần ít nhất 1 khóa miễn phí PUBLISHED').toBeGreaterThan(0);

  for (const c of courses) {
    const detail = await gatewayApi(request, null, 'GET', `/api/v1/courses/${c.id}`);
    if (!detail.ok) continue;
    const flat = [];
    for (const ch of detail.data?.chapters || detail.data?.curriculum || []) {
      for (const l of ch.lessons || []) flat.push(l);
    }
    if (flat.length >= 2) {
      return { course: detail.data, lessons: flat };
    }
  }
  throw new Error('Cần khóa miễn phí PUBLISHED có ít nhất 2 bài học');
}

test.describe('@critical @community Học viên học bài, Q&A lồng nhau & Review', () => {
  test('Chuyển bài không gọi double API threads, Q&A hỏi-đáp-pin-resolve, và Review hiển thị trên /course-detail', async ({
    page,
    request,
  }) => {
    const guard = attachRuntimeErrorGuard(page);
    const studentSession = await loginViaApi(request, ACCOUNTS.student1);
    const instructorSession = await loginViaApi(request, ACCOUNTS.instructor);
    const { course: targetCourse, lessons } = await findFreeCourseWithTwoLessons(request);

    const courseId = targetCourse.id;
    const lesson1 = lessons[0];
    const lesson2 = lessons[1];
    const lesson1Id = lesson1.id || lesson1.lessonId;
    const lesson2Id = lesson2.id || lesson2.lessonId;

    const enrollRes = await gatewayApi(request, studentSession.accessToken, 'POST', `/api/v1/courses/${courseId}/enroll`);
    expect(
      enrollRes.ok || enrollRes.status === 409,
      `Ghi danh student1 thất bại: HTTP ${enrollRes.status} ${JSON.stringify(enrollRes.body)}`
    ).toBeTruthy();
    await gatewayApi(request, studentSession.accessToken, 'DELETE', `/api/v1/courses/${courseId}/reviews/me`);

    let createdThreadId = null;
    let reviewCreated = false;

    try {
      // PHẦN A: Kiểm tra chuyển bài trên LearnPlayerPage không spam API threads
      const threadCallsByLesson = new Map();
      page.on('request', (req) => {
        const match = req.url().match(/\/api\/v1\/lessons\/([0-9a-f-]+)\/qa\/threads/i);
        if (match && req.method() === 'GET') {
          const lid = match[1];
          threadCallsByLesson.set(lid, (threadCallsByLesson.get(lid) || 0) + 1);
        }
      });

      await injectAuthSession(page, studentSession);
      await page.goto(`/learn-player?courseId=${courseId}&lessonId=${lesson1Id}`);
      await expect(page.getByText(lesson1.title).first()).toBeVisible({ timeout: 20_000 });

      await page.waitForTimeout(1000);
      await page.getByText(lesson2.title).last().click();
      await expect(page).toHaveURL(new RegExp(`lessonId=${lesson2Id}`), { timeout: 10_000 });
      await page.waitForTimeout(800);

      await page.getByText(lesson1.title).last().click();
      await expect(page).toHaveURL(new RegExp(`lessonId=${lesson1Id}`), { timeout: 10_000 });
      await page.waitForTimeout(800);

      expect(
        threadCallsByLesson.get(lesson1Id) || 0,
        `API threads cho bài 1 chỉ được gọi 1 lần (thực tế: ${threadCallsByLesson.get(lesson1Id)})`
      ).toBeLessThanOrEqual(1);
      expect(
        threadCallsByLesson.get(lesson2Id) || 0,
        `API threads cho bài 2 chỉ được gọi 1 lần (thực tế: ${threadCallsByLesson.get(lesson2Id)})`
      ).toBeLessThanOrEqual(1);

      // PHẦN B: Student đặt câu hỏi Q&A → Instructor trả lời, Pin & Resolve → Student thấy phản hồi
      const suffix = Date.now().toString().slice(-6);
      const questionTitle = `Câu hỏi E2E ${suffix}`;
      const instructorReply = `Phản hồi chính thức từ giảng viên E2E ${suffix}`;

      const createQaRes = await gatewayApi(
        request,
        studentSession.accessToken,
        'POST',
        `/api/v1/lessons/${lesson1Id}/qa/threads`,
        {
          courseId,
          title: questionTitle,
          content: `Nội dung chi tiết câu hỏi kiểm thử E2E ${suffix}.`,
          videoTimestampSeconds: 30,
        }
      );
      expect(createQaRes.ok, `Tạo Q&A thất bại: ${JSON.stringify(createQaRes.body)}`).toBeTruthy();
      createdThreadId = createQaRes.data?.id || createQaRes.data?.threadId;
      expect(createdThreadId).toBeTruthy();

      const answerRes = await gatewayApi(
        request,
        instructorSession.accessToken,
        'POST',
        `/api/v1/qa/threads/${createdThreadId}/answers`,
        { content: instructorReply }
      );
      expect(answerRes.ok, `Giảng viên trả lời Q&A thất bại: ${JSON.stringify(answerRes.body)}`).toBeTruthy();

      const pinRes = await gatewayApi(
        request,
        instructorSession.accessToken,
        'PATCH',
        `/api/v1/instructor/qa/threads/${createdThreadId}/pin`,
        { isPinned: true }
      );
      expect(pinRes.ok, `Ghim Q&A thất bại: ${JSON.stringify(pinRes.body)}`).toBeTruthy();

      const resolveRes = await gatewayApi(
        request,
        instructorSession.accessToken,
        'PATCH',
        `/api/v1/qa/threads/${createdThreadId}/resolve`,
        { isResolved: true }
      );
      expect(resolveRes.ok, `Resolve Q&A thất bại: ${JSON.stringify(resolveRes.body)}`).toBeTruthy();

      await page.reload();
      await page.getByRole('button', { name: /Hỏi đáp Q&A/i }).click();
      await expect(page.getByText(questionTitle)).toBeVisible({ timeout: 15_000 });
      await expect(page.getByText(instructorReply)).toBeVisible({ timeout: 15_000 });

      // PHẦN C: Student gửi đánh giá 5 sao → hiển thị trên /course-detail (từ community-service)
      const reviewComment = `Khóa học rất chất lượng, kiểm thử E2E UI ${suffix}`;
      const reviewRes = await gatewayApi(
        request,
        studentSession.accessToken,
        'POST',
        `/api/v1/courses/${courseId}/reviews`,
        {
          rating: 5,
          comment: reviewComment,
        }
      );
      expect(reviewRes.ok, `Gửi đánh giá sao thất bại: ${JSON.stringify(reviewRes.body)}`).toBeTruthy();
      reviewCreated = true;

      await page.goto(`/course-detail?id=${courseId}`);
      await expect(page.getByText(reviewComment)).toBeVisible({ timeout: 15_000 });

      expect(guard.pageErrors, 'Không có pageerror').toEqual([]);
      expect(guard.serverErrors, 'Không có lỗi 5xx').toEqual([]);
    } finally {
      if (createdThreadId) {
        await gatewayApi(
          request,
          studentSession.accessToken,
          'DELETE',
          `/api/v1/qa/threads/${createdThreadId}`
        ).catch(() => {});
      }
      if (reviewCreated) {
        await gatewayApi(
          request,
          studentSession.accessToken,
          'DELETE',
          `/api/v1/courses/${courseId}/reviews/me`
        ).catch(() => {});
      }
    }
  });

  test('@rabbitmq Review từ community-service đồng bộ ratingAvg & ratingCount sang course-service', async ({
    request,
  }) => {
    const studentSession = await loginViaApi(request, ACCOUNTS.student1);
    const { course: targetCourse } = await findFreeCourseWithTwoLessons(request);
    const courseId = targetCourse.id;

    const enrollRes = await gatewayApi(request, studentSession.accessToken, 'POST', `/api/v1/courses/${courseId}/enroll`);
    expect(enrollRes.ok || enrollRes.status === 409).toBeTruthy();
    await gatewayApi(request, studentSession.accessToken, 'DELETE', `/api/v1/courses/${courseId}/reviews/me`);
    await new Promise((r) => setTimeout(r, 800));

    const beforeCourseRes = await gatewayApi(request, null, 'GET', `/api/v1/courses/${courseId}`);
    const beforeCount = Number(beforeCourseRes.data?.ratingCount ?? beforeCourseRes.data?.totalReviews ?? 0);

    let reviewCreated = false;
    try {
      const reviewRes = await gatewayApi(
        request,
        studentSession.accessToken,
        'POST',
        `/api/v1/courses/${courseId}/reviews`,
        {
          rating: 5,
          comment: `Kiểm thử đồng bộ RabbitMQ ${Date.now().toString().slice(-6)}`,
        }
      );
      expect(reviewRes.ok, `Gửi đánh giá sao thất bại: ${JSON.stringify(reviewRes.body)}`).toBeTruthy();
      reviewCreated = true;

      await expect
        .poll(
          async () => {
            const afterRes = await gatewayApi(request, null, 'GET', `/api/v1/courses/${courseId}`);
            return {
              ratingCount: Number(afterRes.data?.ratingCount ?? afterRes.data?.totalReviews ?? 0),
              ratingAvg: Number(afterRes.data?.ratingAvg ?? afterRes.data?.rating ?? 0),
            };
          },
          {
            timeout: 15_000,
            intervals: [500, 1000, 1500],
            message: 'RabbitMQ event community.review.posted phải đồng bộ ratingAvg & ratingCount sang course-service',
          }
        )
        .toMatchObject({
          ratingCount: beforeCount + 1,
        });
    } finally {
      if (reviewCreated) {
        await gatewayApi(
          request,
          studentSession.accessToken,
          'DELETE',
          `/api/v1/courses/${courseId}/reviews/me`
        ).catch(() => {});
      }
    }
  });
});
