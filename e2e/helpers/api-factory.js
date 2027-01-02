import { gatewayApi } from './auth.js';

export function uniqueTag(prefix = 'E2E') {
  const ts = Date.now().toString().slice(-6);
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${prefix}-${ts}-${rand}`;
}

export async function getFirstCategoryId(request) {
  const res = await gatewayApi(request, null, 'GET', '/api/v1/categories');
  if (!res.ok) {
    throw new Error(`Không lấy được danh mục: HTTP ${res.status} ${JSON.stringify(res.body)}`);
  }
  const list = Array.isArray(res.data) ? res.data : res.data?.content || [];
  if (list.length === 0) {
    throw new Error('course_db chưa có danh mục nào.');
  }
  return list[0].id || list[0].categoryId;
}

/**
 * Tạo khóa học DRAFT kèm 1 chương + bài học mẫu (Video YouTube Free Preview + Reading).
 */
export async function createDraftCourseWithCurriculum(
  request,
  instructorToken,
  {
    tag = uniqueTag('COURSE'),
    title = `E2E Course ${tag}`,
    isFree = true,
    price = 0,
    level = 'BEGINNER',
    categoryId = null,
    includeVideo = true,
    includeReading = true,
  } = {}
) {
  const resolvedCategoryId = categoryId || (await getFirstCategoryId(request));

  const createRes = await gatewayApi(request, instructorToken, 'POST', '/api/v1/instructor/courses', {
    title,
    categoryId: resolvedCategoryId,
    level,
    learningMode: isFree ? 'FREE' : 'SEQUENTIAL',
    price,
    isFree,
    shortDescription: `Mô tả ngắn kiểm thử tự động ${tag}`,
    description: `Mô tả đầy đủ kiểm thử E2E ${tag}.`,
    estimatedDurationHours: 4,
  });
  if (!createRes.ok) {
    throw new Error(`Tạo khóa học DRAFT thất bại: HTTP ${createRes.status} ${JSON.stringify(createRes.body)}`);
  }
  const courseId = createRes.data?.id || createRes.data?.courseId;

  const chapterRes = await gatewayApi(
    request,
    instructorToken,
    'POST',
    `/api/v1/instructor/courses/${courseId}/chapters`,
    {
      title: `Chương 1: Khởi tạo ${tag}`,
      description: 'Chương kiểm thử E2E tự động',
      sortOrder: 1,
    }
  );
  if (!chapterRes.ok) {
    throw new Error(`Tạo chương thất bại: HTTP ${chapterRes.status} ${JSON.stringify(chapterRes.body)}`);
  }
  const chapterId = chapterRes.data?.id || chapterRes.data?.chapterId;

  const lessons = [];
  if (includeVideo) {
    const vRes = await gatewayApi(
      request,
      instructorToken,
      'POST',
      `/api/v1/instructor/chapters/${chapterId}/lessons`,
      {
        title: `Bài 1: Video Preview ${tag}`,
        lessonType: 'VIDEO',
        isFreePreview: true,
        sortOrder: 1,
      }
    );
    if (!vRes.ok) {
      throw new Error(`Tạo bài VIDEO thất bại: HTTP ${vRes.status} ${JSON.stringify(vRes.body)}`);
    }
    const videoLessonId = vRes.data?.id || vRes.data?.lessonId;
    const ytRes = await gatewayApi(
      request,
      instructorToken,
      'PUT',
      `/api/v1/instructor/lessons/${videoLessonId}/video/youtube`,
      {
        youtubeUrl: 'https://www.youtube.com/watch?v=IcYpk-Kf4Fo',
        durationSeconds: 480,
      }
    );
    if (!ytRes.ok) {
      throw new Error(`Gán YouTube thất bại: HTTP ${ytRes.status} ${JSON.stringify(ytRes.body)}`);
    }
    lessons.push({ id: videoLessonId, type: 'VIDEO', title: `Bài 1: Video Preview ${tag}` });
  }

  if (includeReading) {
    const rRes = await gatewayApi(
      request,
      instructorToken,
      'POST',
      `/api/v1/instructor/chapters/${chapterId}/lessons`,
      {
        title: `Bài 2: Reading ${tag}`,
        lessonType: 'READING',
        isFreePreview: !includeVideo,
        sortOrder: lessons.length + 1,
        readingContent: `Nội dung bài đọc E2E ${tag}.`,
        readingEstimatedMinutes: 5,
      }
    );
    if (!rRes.ok) {
      throw new Error(`Tạo bài READING thất bại: HTTP ${rRes.status} ${JSON.stringify(rRes.body)}`);
    }
    const readingLessonId = rRes.data?.id || rRes.data?.lessonId;
    lessons.push({ id: readingLessonId, type: 'READING', title: `Bài 2: Reading ${tag}` });
  }

  return { courseId, title, categoryId: resolvedCategoryId, chapterId, lessons };
}

export async function publishCourseViaApi(request, instructorToken, adminToken, courseId) {
  const submitRes = await gatewayApi(
    request,
    instructorToken,
    'POST',
    `/api/v1/instructor/courses/${courseId}/submit-review`
  );
  if (!submitRes.ok) {
    throw new Error(`Submit review thất bại: HTTP ${submitRes.status} ${JSON.stringify(submitRes.body)}`);
  }

  const approveRes = await gatewayApi(
    request,
    adminToken,
    'POST',
    `/api/v1/admin/courses/${courseId}/approve`
  );
  if (!approveRes.ok) {
    throw new Error(`Admin approve thất bại: HTTP ${approveRes.status} ${JSON.stringify(approveRes.body)}`);
  }
  return approveRes.data;
}

export async function enrollStudentViaApi(request, studentToken, courseId) {
  const res = await gatewayApi(request, studentToken, 'POST', `/api/v1/courses/${courseId}/enroll`);
  if (!res.ok && res.status !== 409) {
    throw new Error(`Ghi danh thất bại: HTTP ${res.status} ${JSON.stringify(res.body)}`);
  }
  return res;
}

export async function cleanupCourseSafe(request, adminToken, courseId) {
  if (!courseId || !adminToken) return;
  await gatewayApi(request, adminToken, 'POST', `/api/v1/admin/courses/${courseId}/suspend`, {
    reason: 'E2E automated cleanup',
  }).catch(() => {});
}
