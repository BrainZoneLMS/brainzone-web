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
import { cleanupNotesByPrefix } from './helpers/db-cleanup.js';
import { LearnPlayerPage } from './pages/LearnPlayerPage.po.js';

const IGNORE_OPTIONAL_503 = [
  /\/api\/v1\/notifications/i,
  /\/api\/v1\/recommendations/i,
  /\/api\/v1\/quizzes/i,
];

test.describe('@p0 @notes Ghi chú bài học dài hạn (Video vs Bài đọc, Cô lập bài, CRUD & Đồng bộ Dashboard)', () => {
  let student1Session;
  let student2Session;
  let courseId;
  let videoLesson;
  let readingLesson;
  const runTag = uniqueTag('NOTE');
  const notePrefix = `[E2E-${runTag}]`;
  const createdNoteIds = [];

  test.beforeAll(async ({ request }) => {
    student1Session = await loginViaApi(request, ACCOUNTS.student1);
    student2Session = await loginViaApi(request, ACCOUNTS.student2);

    // Chọn khóa seed Java Core 21 (có đủ cả bài VIDEO lẫn bài READING)
    const coursesRes = await gatewayApi(request, null, 'GET', '/api/v1/courses?page=0&size=20');
    expect(coursesRes.ok).toBeTruthy();
    const list = coursesRes.data?.content || [];
    const targetCourse =
      list.find((c) => String(c.title || '').toLowerCase().includes('java core 21')) || list[0];
    expect(targetCourse, 'Cần có ít nhất 1 khóa PUBLISHED seed').toBeTruthy();
    courseId = targetCourse.id || targetCourse.courseId;

    const detailRes = await gatewayApi(request, null, 'GET', `/api/v1/courses/${courseId}`);
    expect(detailRes.ok).toBeTruthy();
    const lessons = (detailRes.data?.chapters || []).flatMap((ch) => ch.lessons || []);
    videoLesson = lessons.find((l) => String(l.lessonType).toUpperCase() === 'VIDEO');
    readingLesson = lessons.find((l) => String(l.lessonType).toUpperCase() === 'READING');
    expect(videoLesson, 'Khóa seed phải có ít nhất 1 bài VIDEO').toBeTruthy();
    expect(readingLesson, 'Khóa seed phải có ít nhất 1 bài READING').toBeTruthy();

    // Đảm bảo student1 đã ghi danh khóa học
    await gatewayApi(request, student1Session.accessToken, 'POST', `/api/v1/courses/${courseId}/enroll`);
  });

  test.afterAll(async ({ request }) => {
    for (const nid of createdNoteIds) {
      await gatewayApi(request, student1Session.accessToken, 'DELETE', `/api/v1/me/notes/${nid}`).catch(() => {});
    }
    cleanupNotesByPrefix(notePrefix);
  });

  test('TC-09.1..09.6: Ghi chú Video có mốc thời gian, Bài đọc không có 00:00, cô lập bài, sửa/xóa, IDOR 403 & đồng bộ Dashboard', async ({
    page,
    request,
  }) => {
    const guard = attachRuntimeErrorGuard(page, { ignoreUrlPatterns: IGNORE_OPTIONAL_503 });
    await injectAuthSession(page, student1Session);

    const learnPage = new LearnPlayerPage(page);
    const videoNoteText = `${notePrefix} Ghi chú Video OOP tại mốc thực tế`;
    const readingNoteText = `${notePrefix} Ghi chú Bài đọc 4 tính chất OOP & SOLID`;
    const readingNoteUpdated = `${notePrefix} Ghi chú Bài đọc đã chỉnh sửa`;

    // ------------------------------------------------------------------
    // TC-09.1: Mở bài VIDEO -> tạo ghi chú -> có mốc thời gian MM:SS & nút play_circle
    // ------------------------------------------------------------------
    await learnPage.goto(courseId, videoLesson.id);
    await expect(page.getByText(videoLesson.title).first()).toBeVisible({ timeout: 20_000 });
    await learnPage.openNotesTab();

    // Placeholder bài VIDEO phải có mốc thời gian
    const videoPlaceholder = await learnPage.noteInput.getAttribute('placeholder');
    expect(videoPlaceholder).toMatch(/mốc\s+\d{2}:\d{2}/i);

    const createdVideoNote = await learnPage.addNote(videoNoteText);
    expect(createdVideoNote?.id).toBeTruthy();
    expect(createdVideoNote?.lessonType).toBe('VIDEO');
    expect(createdVideoNote?.lessonId).toBe(videoLesson.id);
    expect(typeof createdVideoNote?.timestampSeconds).toBe('number');
    createdNoteIds.push(createdVideoNote.id);

    const videoCard = learnPage.noteCardByText(videoNoteText);
    await expect(videoCard).toHaveAttribute('data-lesson-type', 'VIDEO');
    await expect(videoCard.getByTestId('note-timestamp-btn')).toBeVisible();
    await expect(videoCard.getByTestId('note-reading-badge')).toHaveCount(0);

    // ------------------------------------------------------------------
    // TC-09.2 & TC-09.3: Chuyển sang bài READING -> cô lập bài hiện tại & KHÔNG còn mốc 00:00
    // ------------------------------------------------------------------
    await learnPage.goto(courseId, readingLesson.id);
    await expect(page.getByText(readingLesson.title).first()).toBeVisible({ timeout: 20_000 });
    await learnPage.openNotesTab();

    // Cô lập bài học: ở tab mặc định "Bài hiện tại", ghi chú của bài VIDEO không được lẫn vào bài READING
    await expect(learnPage.noteCardByText(videoNoteText)).toHaveCount(0);

    // Placeholder ở bài READING tuyệt đối KHÔNG chứa 00:00
    const readingPlaceholder = await learnPage.noteInput.getAttribute('placeholder');
    expect(readingPlaceholder).not.toContain('00:00');
    expect(readingPlaceholder).toMatch(/bài đọc/i);

    const createdReadingNote = await learnPage.addNote(readingNoteText);
    expect(createdReadingNote?.id).toBeTruthy();
    expect(createdReadingNote?.lessonType).toBe('READING');
    expect(createdReadingNote?.lessonId).toBe(readingLesson.id);
    expect(createdReadingNote?.timestampSeconds).toBeNull();
    createdNoteIds.push(createdReadingNote.id);

    const readingCard = learnPage.noteCardByText(readingNoteText);
    await expect(readingCard).toHaveAttribute('data-lesson-type', 'READING');
    await expect(readingCard.getByTestId('note-reading-badge')).toBeVisible();
    await expect(readingCard.getByTestId('note-timestamp-btn')).toHaveCount(0);
    await expect(readingCard).not.toContainText('00:00');

    // ------------------------------------------------------------------
    // TC-09.4: Chế độ "Tất cả bài trong khóa" + Lọc Video / Bài đọc + Nhảy đúng bài
    // ------------------------------------------------------------------
    await learnPage.notesScopeAllBtn.click();
    await expect(learnPage.noteCardByText(videoNoteText)).toBeVisible();
    await expect(learnPage.noteCardByText(readingNoteText)).toBeVisible();

    await learnPage.notesFilterVideoBtn.click();
    await expect(learnPage.noteCardByText(videoNoteText)).toBeVisible();
    await expect(learnPage.noteCardByText(readingNoteText)).toHaveCount(0);

    await learnPage.notesFilterReadingBtn.click();
    await expect(learnPage.noteCardByText(readingNoteText)).toBeVisible();
    await expect(learnPage.noteCardByText(videoNoteText)).toHaveCount(0);

    await learnPage.notesFilterAllBtn.click();
    // Đang ở bài READING -> click nút mốc của ghi chú VIDEO -> tự chuyển sang bài VIDEO
    await learnPage.noteCardByText(videoNoteText).getByTestId('note-timestamp-btn').click();
    await expect(page).toHaveURL(new RegExp(`lessonId=${videoLesson.id}`));

    // Quay lại bài READING để kiểm tra sửa/xóa & reload bền vững
    await learnPage.goto(courseId, readingLesson.id);
    await learnPage.openNotesTab();

    // ------------------------------------------------------------------
    // TC-09.5: Sửa inline (PUT), Reload (F5) vẫn bền vững & IDOR 403 với student2
    // ------------------------------------------------------------------
    const cardToEdit = learnPage.noteCardByText(readingNoteText);
    await cardToEdit.getByTestId('note-edit-btn').click();
    const editInput = page.getByTestId('note-edit-input');
    await expect(editInput).toBeVisible({ timeout: 10_000 });
    await editInput.fill(readingNoteUpdated);
    const updateRespPromise = page.waitForResponse(
      (res) => res.request().method() === 'PUT' && /\/api\/v1\/me\/notes\/[^/]+$/i.test(res.url()),
      { timeout: 15_000 }
    );
    await page.getByTestId('note-edit-save-btn').click();
    const updateRes = await updateRespPromise;
    expect(updateRes.ok()).toBeTruthy();
    await expect(learnPage.noteCardByText(readingNoteUpdated)).toBeVisible();

    // Reload F5 -> xác nhận lưu thật dưới PostgreSQL và vẫn không có 00:00
    await page.reload({ waitUntil: 'domcontentloaded' });
    await learnPage.openNotesTab();
    const reloadedCard = learnPage.noteCardByText(readingNoteUpdated);
    await expect(reloadedCard).toBeVisible({ timeout: 15_000 });
    await expect(reloadedCard.getByTestId('note-reading-badge')).toBeVisible();
    await expect(reloadedCard).not.toContainText('00:00');

    // Bảo mật cô lập tài khoản (IDOR): student2 không thấy và không sửa/xóa được ghi chú của student1
    const s2List = await gatewayApi(request, student2Session.accessToken, 'GET', `/api/v1/me/notes?courseId=${courseId}`);
    expect(s2List.ok).toBeTruthy();
    const s2Found = (s2List.data || []).some((n) => n.id === createdReadingNote.id);
    expect(s2Found, 'student2 tuyệt đối không được thấy ghi chú của student1').toBe(false);

    const s2Put = await gatewayApi(
      request,
      student2Session.accessToken,
      'PUT',
      `/api/v1/me/notes/${createdReadingNote.id}`,
      { content: 'IDOR attempt' }
    );
    expect(s2Put.status).toBe(403);

    const s2Del = await gatewayApi(
      request,
      student2Session.accessToken,
      'DELETE',
      `/api/v1/me/notes/${createdReadingNote.id}`
    );
    expect(s2Del.status).toBe(403);

    // ------------------------------------------------------------------
    // TC-09.6: Đồng bộ Sổ tay Ghi chú trên StudentDashboardPage (Video vs Reading)
    // ------------------------------------------------------------------
    await gotoReady(page, '/student-dashboard');
    await page.getByRole('button', { name: /Ghi chú tổng hợp/i }).click();

    const dashVideoCard = page.getByTestId('dashboard-note-card').filter({ hasText: videoNoteText }).first();
    const dashReadingCard = page.getByTestId('dashboard-note-card').filter({ hasText: readingNoteUpdated }).first();

    await expect(dashVideoCard).toBeVisible({ timeout: 15_000 });
    await expect(dashVideoCard).toHaveAttribute('data-lesson-type', 'VIDEO');
    await expect(dashVideoCard.getByRole('link', { name: /Mở tại mốc/i })).toBeVisible();

    await expect(dashReadingCard).toBeVisible({ timeout: 15_000 });
    await expect(dashReadingCard).toHaveAttribute('data-lesson-type', 'READING');
    await expect(dashReadingCard.getByRole('link', { name: /Mở bài đọc/i })).toBeVisible();
    await expect(dashReadingCard).not.toContainText('00:00');

    // Click "Mở bài đọc" từ Dashboard nhảy thẳng vào đúng lessonId bài đọc
    await dashReadingCard.getByRole('link', { name: /Mở bài đọc/i }).click();
    await expect(page).toHaveURL(new RegExp(`/learn-player\\?courseId=${courseId}&lessonId=${readingLesson.id}`));

    // Xóa 2 ghi chú vừa tạo ngay qua UI để verify DELETE
    await learnPage.openNotesTab();
    const delPromise = page.waitForResponse(
      (res) => res.request().method() === 'DELETE' && /\/api\/v1\/me\/notes\/[^/]+$/i.test(res.url()),
      { timeout: 15_000 }
    );
    await learnPage.noteCardByText(readingNoteUpdated).getByTestId('note-delete-btn').click();
    expect((await delPromise).ok()).toBeTruthy();
    await expect(learnPage.noteCardByText(readingNoteUpdated)).toHaveCount(0);

    expect(guard.pageErrors, `Page errors: ${guard.pageErrors.join(' | ')}`).toEqual([]);
    expect(guard.serverErrors, `Server 5xx errors: ${guard.serverErrors.join(' | ')}`).toEqual([]);
  });
});
