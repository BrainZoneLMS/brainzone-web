import { test, expect } from '@playwright/test';
import {
  ACCOUNTS,
  attachRuntimeErrorGuard,
  gatewayApi,
  gotoReady,
  injectAuthSession,
  loginViaApi,
} from './helpers/auth.js';
import { uniqueTag } from './helpers/api-factory.js';

const IGNORE_OPTIONAL_503 = [
  /\/api\/v1\/notifications/i,
  /\/api\/v1\/recommendations/i,
  /\/api\/v1\/quizzes/i,
];

test.describe('@p0 @notes Sổ tay Ghi chú theo Khóa học (2 cột: Course Rail -> Chapter -> Lesson -> Note)', () => {
  let student1Session;
  const createdNoteIds = [];
  let courseA;
  let courseB;
  let lessonAVideo;
  let lessonAReading;
  let lessonB;
  const tag = uniqueTag('NBK');

  test.beforeAll(async ({ request }) => {
    student1Session = await loginViaApi(request, ACCOUNTS.student1);

    // Lấy 2 khóa học thật khác nhau mà student1 đã ghi danh (hoặc từ danh sách khóa PUBLISHED)
    const enrollRes = await gatewayApi(request, student1Session.accessToken, 'GET', '/api/v1/me/enrollments?page=0&size=10');
    expect(enrollRes.ok).toBeTruthy();
    const enrollments = enrollRes.data?.content || enrollRes.data || [];
    expect(enrollments.length).toBeGreaterThanOrEqual(2);

    courseA = { id: enrollments[0].courseId, title: enrollments[0].courseTitle };
    courseB = { id: enrollments[1].courseId, title: enrollments[1].courseTitle };

    const detailA = (await gatewayApi(request, student1Session.accessToken, 'GET', `/api/v1/courses/${courseA.id}`)).data;
    const lessonsA = (detailA?.chapters || []).flatMap((ch) => ch.lessons || []);
    lessonAVideo = lessonsA.find((l) => String(l.lessonType || '').toUpperCase() === 'VIDEO') || lessonsA[0];
    lessonAReading = lessonsA.find((l) => String(l.lessonType || '').toUpperCase() === 'READING') || lessonsA[lessonsA.length - 1];

    const detailB = (await gatewayApi(request, student1Session.accessToken, 'GET', `/api/v1/courses/${courseB.id}`)).data;
    const lessonsB = (detailB?.chapters || []).flatMap((ch) => ch.lessons || []);
    lessonB = lessonsB[0];
    expect(lessonAVideo && lessonB).toBeTruthy();

    // Tạo 3 ghi chú thật trên 2 khóa học khác nhau qua API
    const payloads = [
      {
        courseId: courseA.id,
        lessonId: lessonAVideo.id,
        lessonType: 'VIDEO',
        timestampSeconds: 95,
        content: `[${tag}] Ghi chú Video Khóa A tại 01:35`,
        courseTitle: courseA.title,
        lessonTitle: lessonAVideo.title,
      },
      {
        courseId: courseA.id,
        lessonId: lessonAReading.id,
        lessonType: 'READING',
        timestampSeconds: null,
        content: `[${tag}] Ghi chú Bài đọc Khóa A không mốc giờ`,
        courseTitle: courseA.title,
        lessonTitle: lessonAReading.title,
      },
      {
        courseId: courseB.id,
        lessonId: lessonB.id,
        lessonType: String(lessonB.lessonType || 'VIDEO').toUpperCase(),
        timestampSeconds: String(lessonB.lessonType || 'VIDEO').toUpperCase() === 'READING' ? null : 42,
        content: `[${tag}] Ghi chú riêng của Khóa B`,
        courseTitle: courseB.title,
        lessonTitle: lessonB.title,
      },
    ];

    for (const body of payloads) {
      const res = await gatewayApi(request, student1Session.accessToken, 'POST', '/api/v1/me/notes', body);
      expect([200, 201]).toContain(res.status);
      if (res.data?.id) createdNoteIds.push(res.data.id);
    }
  });

  test.afterAll(async ({ request }) => {
    for (const id of createdNoteIds) {
      await gatewayApi(request, student1Session.accessToken, 'DELETE', `/api/v1/me/notes/${id}`).catch(() => {});
    }
  });

  test('TC-19.1: API /api/v1/me/notes enrich đủ chapterId, chapterTitle, chapterOrder, lessonOrder, inCurriculum=true', async ({
    request,
  }) => {
    const res = await gatewayApi(request, student1Session.accessToken, 'GET', `/api/v1/me/notes?courseId=${courseA.id}`);
    expect(res.ok).toBeTruthy();
    const list = Array.isArray(res.data) ? res.data : [];
    const target = list.find((n) => String(n.content || '').includes(`[${tag}] Ghi chú Video Khóa A`));
    expect(target).toBeTruthy();
    expect(target.chapterId).toBeTruthy();
    expect(target.chapterTitle).toBeTruthy();
    expect(typeof target.chapterOrder).toBe('number');
    expect(typeof target.lessonOrder).toBe('number');
    expect(target.inCurriculum).toBe(true);
  });

  test('TC-19.2: UI Sổ tay 2 cột — Chọn khóa trên Rail, Nhóm Chương/Bài, Tìm kiếm, Sửa inline, Xóa + Hoàn tác, F5 giữ bộ lọc URL', async ({
    page,
  }) => {
    const guard = attachRuntimeErrorGuard(page, { ignoreUrlPatterns: IGNORE_OPTIONAL_503 });
    await injectAuthSession(page, student1Session);

    await gotoReady(page, '/student-dashboard?tab=notes');
    await expect(page.getByTestId('notebook-panel')).toBeVisible({ timeout: 20_000 });

    // 1. Rail khóa học hiển thị cả Khóa A và Khóa B; click Khóa A chỉ hiển thị ghi chú của Khóa A
    const railCourseA = page.getByTestId(`notebook-rail-course-${courseA.id}`);
    const railCourseB = page.getByTestId(`notebook-rail-course-${courseB.id}`);
    await expect(railCourseA).toBeVisible({ timeout: 15_000 });
    await expect(railCourseB).toBeVisible();

    await railCourseA.click();
    await expect(page).toHaveURL(new RegExp(`course=${courseA.id}`));
    await expect(page.getByText(`[${tag}] Ghi chú Video Khóa A tại 01:35`)).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText(`[${tag}] Ghi chú riêng của Khóa B`)).toHaveCount(0);

    // Xác nhận có nhóm Chương (accordion) và nhóm Bài học bên trong
    await expect(page.getByTestId('notebook-chapter-group').first()).toBeVisible();
    await expect(page.getByTestId('notebook-lesson-group').first()).toBeVisible();

    // 2. Chuyển sang Khóa B -> chỉ thấy ghi chú của Khóa B
    await railCourseB.click();
    await expect(page.getByText(`[${tag}] Ghi chú riêng của Khóa B`)).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText(`[${tag}] Ghi chú Video Khóa A tại 01:35`)).toHaveCount(0);

    // 3. Tìm kiếm từ khóa & F5 tải lại vẫn giữ nguyên bộ lọc trên URL (?tab=notes&course=...&q=...)
    const searchInput = page.getByTestId('notebook-search-input');
    await searchInput.fill(`${tag}`);
    await expect(page).toHaveURL(new RegExp(`q=${tag}`));

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('notebook-panel')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId('notebook-search-input')).toHaveValue(tag);
    await expect(page.getByText(`[${tag}] Ghi chú riêng của Khóa B`)).toBeVisible({ timeout: 10_000 });

    // 4. Sửa inline ghi chú trên Dashboard -> gọi PUT /api/v1/me/notes/{id}
    const noteCardB = page
      .getByTestId('dashboard-note-card')
      .filter({ hasText: `[${tag}] Ghi chú riêng của Khóa B` })
      .first();
    await noteCardB.getByTestId('notebook-edit-btn').click();
    const updatedText = `[${tag}] Ghi chú Khóa B đã sửa inline`;
    await page.getByTestId('notebook-edit-textarea').fill(updatedText);

    const putPromise = page.waitForResponse(
      (res) => res.request().method() === 'PUT' && /\/api\/v1\/me\/notes\//i.test(res.url()),
      { timeout: 15_000 }
    );
    await page.getByTestId('notebook-edit-save').click();
    expect((await putPromise).ok()).toBeTruthy();
    await expect(page.getByText(updatedText)).toBeVisible({ timeout: 10_000 });

    // 5. Xóa an toàn -> hiện banner Hoàn tác -> bấm Hoàn tác khôi phục ghi chú ngay lập tức
    const editedCard = page.getByTestId('dashboard-note-card').filter({ hasText: updatedText }).first();
    await editedCard.getByTestId('notebook-delete-btn').click();
    await expect(page.getByTestId('notebook-undo-banner')).toBeVisible({ timeout: 5_000 });
    await expect(page.getByText(updatedText)).toHaveCount(0);

    await page.getByTestId('notebook-undo-btn').click();
    await expect(page.getByTestId('notebook-undo-banner')).toHaveCount(0);
    await expect(page.getByText(updatedText)).toBeVisible({ timeout: 5_000 });

    // 6. Quay lại Tất cả khóa + kiểm tra deep-link của Video Khóa A chứa đúng lessonId & t=95
    await page.getByTestId('notebook-rail-all').click();
    const videoCardA = page
      .getByTestId('dashboard-note-card')
      .filter({ hasText: `[${tag}] Ghi chú Video Khóa A tại 01:35` })
      .first();
    await expect(videoCardA).toBeVisible({ timeout: 10_000 });
    const href = await videoCardA.locator('a[href*="/learn-player"]').first().getAttribute('href');
    expect(href).toContain(`courseId=${courseA.id}`);
    expect(href).toContain(`lessonId=${lessonAVideo.id}`);
    expect(href).toContain('t=95');

    expect(guard.pageErrors).toEqual([]);
    expect(guard.serverErrors).toEqual([]);
  });
});
