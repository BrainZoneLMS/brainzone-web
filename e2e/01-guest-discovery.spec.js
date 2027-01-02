import { test, expect } from '@playwright/test';
import {
  ACCOUNTS,
  attachRuntimeErrorGuard,
  gatewayApi,
  gotoReady,
  loginViaApi,
} from './helpers/auth.js';
import { createDraftCourseWithCurriculum, uniqueTag } from './helpers/api-factory.js';
import { CoursesPage } from './pages/CoursesPage.po.js';
import { CourseDetailPage } from './pages/CourseDetailPage.po.js';

const DISCOVERY_ERROR_IGNORE = [
  /\/api\/v1\/recommendations\//i,
  /\/api\/v1\/notifications(\/|\?|$)/i,
];

test.describe('@smoke @guest Khám phá khóa học, Bộ lọc đa tiêu chí, Chi tiết & Học thử Free Preview', () => {
  test('TC-01.1: Trang chủ và /courses chỉ hiển thị khóa PUBLISHED thật (ẩn khóa DRAFT)', async ({ page, request }) => {
    const guard = attachRuntimeErrorGuard(page, { ignoreUrlPatterns: DISCOVERY_ERROR_IGNORE });
    const instructorSession = await loginViaApi(request, ACCOUNTS.instructor);
    const tag = uniqueTag('HIDDEN-DRAFT');
    let draftCourseId = null;

    try {
      const created = await createDraftCourseWithCurriculum(request, instructorSession.accessToken, {
        tag,
        title: `E2E Hidden Draft ${tag}`,
        includeReading: false,
      });
      draftCourseId = created.courseId;

      const apiRes = await gatewayApi(request, null, 'GET', '/api/v1/courses?page=0&size=20');
      expect(apiRes.ok, 'GET /api/v1/courses phải thành công').toBeTruthy();
      const publishedCourses = apiRes.data?.content || [];
      expect(publishedCourses.length, 'DB cần có ít nhất 1 khóa học PUBLISHED').toBeGreaterThan(0);

      const sampleCourse = publishedCourses[0];

      await gotoReady(page, '/');
      await expect(page.getByRole('img', { name: /BrainZone/i }).first()).toBeVisible({ timeout: 15_000 });
      await expect(page.getByRole('heading', { name: /BrainZone LMS/i }).first()).toBeVisible({ timeout: 15_000 });
      await expect(page.getByRole('link', { name: /Khám phá kho khóa học/i }).first()).toBeVisible();

      const coursesPage = new CoursesPage(page);
      await coursesPage.goto();
      await coursesPage.expectCourseVisible(sampleCourse.title);

      // BR-COURSE-03: Khóa DRAFT không được xuất hiện ở danh sách công khai
      await coursesPage.search(tag);
      await coursesPage.expectCourseHidden(created.title);

      const draftCheck = await gatewayApi(
        request,
        null,
        'GET',
        `/api/v1/courses?page=0&size=20&q=${encodeURIComponent(tag)}`
      );
      expect(draftCheck.ok).toBeTruthy();
      expect((draftCheck.data?.content || []).some((c) => c.id === draftCourseId)).toBe(false);

      expect(guard.pageErrors, 'Không có uncaught pageerror').toEqual([]);
      expect(guard.serverErrors, 'Không có lỗi HTTP 5xx từ API').toEqual([]);
    } finally {
      if (draftCourseId) {
        await gatewayApi(
          request,
          instructorSession.accessToken,
          'DELETE',
          `/api/v1/instructor/courses/${draftCourseId}`
        ).catch(() => {});
      }
    }
  });

  test('TC-01.2: Bộ lọc đa tiêu chí trên /courses (search, level, isFree, sort, suggested-keywords, reset)', async ({
    page,
    request,
  }) => {
    const guard = attachRuntimeErrorGuard(page, { ignoreUrlPatterns: DISCOVERY_ERROR_IGNORE });

    const kwRes = await gatewayApi(request, null, 'GET', '/api/v1/courses/suggested-keywords?limit=5');
    expect(kwRes.ok, 'GET /api/v1/courses/suggested-keywords phải thành công').toBeTruthy();

    const listRes = await gatewayApi(request, null, 'GET', '/api/v1/courses?page=0&size=20');
    expect(listRes.ok).toBeTruthy();
    const publishedCourses = listRes.data?.content || [];
    expect(publishedCourses.length).toBeGreaterThan(0);

    const coursesPage = new CoursesPage(page);
    await coursesPage.goto();

    await coursesPage.filterByLevel('beginner');
    await coursesPage.filterByPrice('free');
    await coursesPage.sortBy('newest');
    await coursesPage.sortBy('price_asc');

    const keyword = publishedCourses[0].title.split(' ').slice(0, 2).join(' ');
    await coursesPage.resetFilters();
    await coursesPage.search(keyword);
    await coursesPage.expectCourseVisible(publishedCourses[0].title);

    await coursesPage.resetFilters();
    await expect(coursesPage.searchInput).toHaveValue('');

    expect(guard.pageErrors, 'Không có uncaught pageerror').toEqual([]);
    expect(guard.serverErrors, 'Không có lỗi HTTP 5xx từ API').toEqual([]);
  });

  test('TC-01.3: Trang Chi tiết /course-detail hỗ trợ cả UUID lẫn SEO slug, thumbnail hợp lệ & FAQ accordion', async ({
    page,
    request,
  }) => {
    const guard = attachRuntimeErrorGuard(page, { ignoreUrlPatterns: DISCOVERY_ERROR_IGNORE });

    const listRes = await gatewayApi(request, null, 'GET', '/api/v1/courses?page=0&size=10');
    expect(listRes.ok).toBeTruthy();
    const sampleCourse = (listRes.data?.content || [])[0];
    expect(sampleCourse, 'Cần ít nhất 1 khóa PUBLISHED').toBeTruthy();

    const detailRes = await gatewayApi(request, null, 'GET', `/api/v1/courses/${sampleCourse.id}`);
    expect(detailRes.ok).toBeTruthy();
    const detail = detailRes.data;

    const detailPage = new CourseDetailPage(page);
    await detailPage.gotoByIdOrSlug(detail.id);
    await detailPage.expectLoaded(detail.title);
    await detailPage.expectThumbnailLoaded();
    await detailPage.toggleFirstFaq();

    if (detail.slug) {
      await detailPage.gotoByIdOrSlug(detail.slug);
      await detailPage.expectLoaded(detail.title);
    }

    expect(guard.pageErrors, 'Không có uncaught pageerror').toEqual([]);
    expect(guard.serverErrors, 'Không có lỗi HTTP 5xx từ API').toEqual([]);
  });

  test('TC-01.4: Khách chưa đăng nhập học thử Free Preview (MinIO/YouTube) & bài thường trả 403', async ({
    page,
    request,
  }) => {
    const guard = attachRuntimeErrorGuard(page, { ignoreUrlPatterns: DISCOVERY_ERROR_IGNORE });

    const listRes = await gatewayApi(request, null, 'GET', '/api/v1/courses?page=0&size=20');
    expect(listRes.ok).toBeTruthy();
    const courses = listRes.data?.content || [];
    expect(courses.length).toBeGreaterThan(0);

    let chosenCourse = null;
    let previewLesson = null;
    let lockedLesson = null;
    for (const c of courses) {
      const detailRes = await gatewayApi(request, null, 'GET', `/api/v1/courses/${c.id}`);
      if (!detailRes.ok) continue;
      for (const ch of detailRes.data?.chapters || detailRes.data?.curriculum || []) {
        for (const l of ch.lessons || []) {
          const isFree = Boolean(l.isFreePreview || l.freePreview || l.isPreview);
          const isVideo = String(l.lessonType || l.type || '').toUpperCase() === 'VIDEO';
          if (isFree && !previewLesson) {
            chosenCourse = detailRes.data;
            previewLesson = l;
          } else if (!isFree && isVideo && !lockedLesson) {
            lockedLesson = { courseId: detailRes.data.id, lessonId: l.id || l.lessonId };
          }
        }
      }
      if (chosenCourse && lockedLesson) break;
    }

    expect(chosenCourse, 'Cần có ít nhất 1 khóa học PUBLISHED có bài Free Preview').toBeTruthy();

    const detailPage = new CourseDetailPage(page);
    await detailPage.gotoByIdOrSlug(chosenCourse.id);
    await detailPage.expectLoaded(chosenCourse.title);
    await expect(page.getByText(previewLesson.title).first()).toBeVisible();

    await detailPage.openFreePreview();
    await expect(page.getByText(/chế độ Học thử miễn phí/i)).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/đồng bộ luồng video từ CSDL/i)).toHaveCount(0);

    const playerLocator = page.locator('video, iframe[src*="youtube"]').first();
    await expect(playerLocator).toBeVisible({ timeout: 20_000 });

    const playerSrc = await playerLocator.getAttribute('src');
    expect(playerSrc || '').not.toContain('http://minio:9000');

    // BR-STREAM-01: bài học không phải Free Preview phải bị chặn 403
    if (lockedLesson) {
      const blockedRes = await gatewayApi(
        request,
        null,
        'GET',
        `/api/v1/courses/${lockedLesson.courseId}/preview-lessons/${lockedLesson.lessonId}`
      );
      expect(blockedRes.status, 'Bài học không bật Free Preview phải trả HTTP 403').toBe(403);
    }

    expect(guard.pageErrors, 'Không có uncaught pageerror').toEqual([]);
    expect(guard.serverErrors, 'Không có lỗi HTTP 5xx từ API').toEqual([]);
  });
});
