import { createServiceClient, resolveSessionIdentity } from './axiosClientApi';

/**
 * =========================================================================
 * Course Service API Client (`DES-SRV-02` — Course & Content Service)
 * Điều hướng qua LMS API Gateway (Cổng 8080)
 * Tuân thủ mục 5.1 Đặc tả Kỹ thuật Chi tiết: CONTEXT_SPECIFICATION.md
 * =========================================================================
 */

const COURSE_SERVICE_BASE_URL = import.meta.env.DEV
  ? ''
  : (import.meta.env.VITE_COURSE_SERVICE_URL || import.meta.env.VITE_API_GATEWAY_URL || import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080');

export const courseClient = createServiceClient(COURSE_SERVICE_BASE_URL, {
  unwrapData: true,
  attachIdentityHeaders: true,
  enableAuthRefresh: true
});

// Interceptor xử lý tương thích: Chống lỗi 405 Method Not Allowed khi gọi GET /chapters hoặc /curriculum
// Backend chỉ hỗ trợ GET /api/v1/courses/{id} công khai chứa chapters, không hỗ trợ GET riêng /chapters hay /curriculum.
const defaultCourseClientGet = courseClient.get.bind(courseClient);
courseClient.get = (url, config) => {
  if (typeof url === 'string') {
    const chaptersMatch = url.match(/^\/api\/v1\/(?:instructor\/)?courses\/([^/]+)\/(?:chapters|curriculum)\/?$/);
    if (chaptersMatch) {
      const courseId = chaptersMatch[1];
      return defaultCourseClientGet(`/api/v1/courses/${courseId}`, config).then((res) => {
        const data = res?.data || res;
        return data?.chapters || data?.modules || (Array.isArray(data) ? data : []);
      });
    }
  }
  return defaultCourseClientGet(url, config);
};

courseClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error?.config;
    if (
      error?.response?.status === 405 &&
      originalRequest?.method?.toLowerCase() === 'get' &&
      typeof originalRequest?.url === 'string' &&
      originalRequest.url.includes('/chapters')
    ) {
      const match = originalRequest.url.match(/\/courses\/([^/]+)\/chapters/);
      if (match && match[1]) {
        try {
          const course = await defaultCourseClientGet(`/api/v1/instructor/courses/${match[1]}`);
          const data = course?.data || course;
          return data?.chapters || data?.modules || (Array.isArray(data) ? data : []);
        } catch {
          // Bỏ qua nếu fallback cũng lỗi
        }
      }
    }
    return Promise.reject(error);
  }
);

const courseService = {
  // =======================================================================
  // 1. Nhóm API Cây Danh mục Khóa học (Categories)
  // =======================================================================

  /**
   * 1. Lấy cây danh mục phân cấp (Redis Cache 24h)
   * GET /api/v1/categories (Public)
   */
  getCategories: () => {
    return courseClient.get('/api/v1/categories');
  },

  /**
   * 2. Lấy chi tiết một danh mục theo UUID
   * GET /api/v1/categories/{id} (Public)
   * @param {string} id
   */
  getCategoryById: (id) => {
    return courseClient.get(`/api/v1/categories/${id}`);
  },

  /**
   * 3. Tạo danh mục mới trong cây phân cấp
   * POST /api/v1/admin/categories (ROLE_ADMIN)
   * @param {{ name: string, parentId?: string, description?: string, iconUrl?: string, sortOrder?: number }} data
   */
  createCategory: async (data) => {
    try {
      return await courseClient.post('/api/v1/admin/categories', data);
    } catch (err) {
      if (err?.response?.status === 404 || err?.response?.status === 405) {
        return await courseClient.post('/api/v1/categories', data);
      }
      throw err;
    }
  },

  /**
   * 4. Cập nhật thông tin danh mục, đổi danh mục cha
   * PUT /api/v1/admin/categories/{id} (ROLE_ADMIN)
   * @param {string} id
   * @param {{ name: string, parentId?: string, description?: string, iconUrl?: string, sortOrder?: number, isActive?: boolean }} data
   */
  updateCategory: async (id, data) => {
    try {
      return await courseClient.put(`/api/v1/admin/categories/${id}`, data);
    } catch (err) {
      if (err?.response?.status === 404 || err?.response?.status === 405) {
        return await courseClient.put(`/api/v1/categories/${id}`, data);
      }
      throw err;
    }
  },

  /**
   * 5. Xóa danh mục (bị chặn nếu có khóa học hoặc danh mục con - 409 Conflict)
   * DELETE /api/v1/admin/categories/{id} (ROLE_ADMIN)
   * @param {string} id
   */
  deleteCategory: async (id) => {
    try {
      return await courseClient.delete(`/api/v1/admin/categories/${id}`);
    } catch (err) {
      if (err?.response?.status === 404 || err?.response?.status === 405) {
        return await courseClient.delete(`/api/v1/categories/${id}`);
      }
      throw err;
    }
  },

  /**
   * 6. Sắp xếp lại thứ tự các danh mục
   * PUT /api/v1/admin/categories/reorder (ROLE_ADMIN)
   * @param {Array<{ categoryId: string, sortOrder: number }>} data
   */
  reorderCategories: (data) => {
    return courseClient.put('/api/v1/admin/categories/reorder', data);
  },

  // =======================================================================
  // 2. Nhóm API Khám phá & Chi tiết Khóa học Công khai (Courses Public)
  // =======================================================================

  /**
   * 7. Tìm kiếm, lọc khóa học đa tiêu chí (danh mục, level, price, search, page, size, sort)
   * GET /api/v1/courses (Public)
   * @param {{ page?: number, size?: number, categoryId?: string, category?: string, level?: string, difficulty?: string, isFree?: boolean, search?: string, sort?: string }} params
   */
  getCourses: (params = {}, config = {}) => {
    return courseClient.get('/api/v1/courses', { params, ...config });
  },

  /**
   * 7b. Lấy danh sách từ khóa gợi ý tìm kiếm từ các khóa học PUBLISHED
   * @param {number} limit
   */
  getSuggestedKeywords: (limit = 5) => {
    return courseClient.get('/api/v1/courses/suggested-keywords', { params: { limit } });
  },

  /**
   * 8. Chi tiết khóa học, đề cương tổng hợp, trailer, FAQ (UC-GUEST-02)
   * GET /api/v1/courses/{id} (Public)
   * @param {string} id - UUID hoặc Slug khóa học
   */
  getCourseById: (id) => {
    return courseClient.get(`/api/v1/courses/${id}`);
  },

  getCourseDetail: (id) => {
    return courseClient.get(`/api/v1/courses/${id}`);
  },

  /**
   * 8b. Lấy nội dung bài đọc (readingContent) và danh sách tài liệu đính kèm (attachments)
   * GET /api/v1/courses/{courseId}/lessons/{lessonId}/content
   */
  getLessonContent: (courseId, lessonId) => {
    return courseClient.get(`/api/v1/courses/${courseId}/lessons/${lessonId}/content`);
  },

  /**
   * 8c. Lấy số liệu thống kê công khai thực tế cho Trang chủ (HomePage)
   * GET /api/v1/courses/public-stats
   */
  getPublicStats: () => {
    return courseClient.get('/api/v1/courses/public-stats');
  },

  /**
   * 9. Học thử bài học Free Preview (khách vãng lai / học viên chưa ghi danh)
   * GET /api/v1/courses/{courseId}/preview-lessons/{lessonId} (Public)
   * @param {string} courseId
   * @param {string} lessonId
   */
  getPreviewLesson: (courseId, lessonId) => {
    return courseClient.get(`/api/v1/courses/${courseId}/preview-lessons/${lessonId}`);
  },

  /**
   * Lấy danh sách bài thi trắc nghiệm (Quiz) theo Chapter ID từ Course Service (BFF sang Assessment Service)
   * GET /api/v1/courses/chapters/{chapterId}/quizzes
   * @param {string} chapterId
   */
  getChapterQuizzes: (chapterId) => {
    return courseClient.get(`/api/v1/courses/chapters/${chapterId}/quizzes`);
  },

  // =======================================================================
  // 3. Nhóm API Giảng viên Quản lý Khóa học & Đề cương (ROLE_INSTRUCTOR)
  // =======================================================================

  /**
   * 10. Khởi tạo khóa học nháp (DRAFT) (UC-INS-01)
   * POST /api/v1/instructor/courses (ROLE_INSTRUCTOR)
   * @param {{ title: string, categoryId: string, level?: string, shortDescription?: string, description?: string, price?: number, isFree?: boolean, learningMode?: string, thumbnailUrl?: string }} data
   */
  createCourse: (data) => {
    return courseClient.post('/api/v1/instructor/courses', data).catch((err) => {
      if (err?.response?.status === 404) {
        return courseClient.post('/api/v1/courses', data);
      }
      return Promise.reject(err);
    });
  },

  /**
   * 11. Danh sách khóa học do giảng viên sở hữu
   * GET /api/v1/instructor/courses (ROLE_INSTRUCTOR)
   * @param {{ page?: number, size?: number, status?: string }} [params]
   */
  getInstructorCourses: (params = {}) => {
    return courseClient.get('/api/v1/instructor/courses', { params }).catch((err) => {
      if (err?.response?.status === 404 || err?.response?.status === 403) {
        return courseClient.get('/api/v1/courses', { params });
      }
      return Promise.reject(err);
    });
  },

  /**
   * 12. Chi tiết khóa học để giảng viên biên tập
   * GET /api/v1/instructor/courses/{id} (ROLE_INSTRUCTOR)
   * @param {string} id
   * @param {object} [config]
   */
  getInstructorCourseById: (id, config = {}) => {
    return courseClient.get(`/api/v1/instructor/courses/${id}`, config);
  },

  /**
   * 13. Cập nhật metadata khóa học (tiêu đề, giá, mô tả,...)
   * PUT /api/v1/instructor/courses/{id} (ROLE_INSTRUCTOR)
   * @param {string} id
   * @param {object} data
   */
  updateCourse: (id, data) => {
    return courseClient.put(`/api/v1/instructor/courses/${id}`, data);
  },

  /**
   * 14. Thêm chương mục mới vào đề cương (UC-INS-02)
   * POST /api/v1/instructor/courses/{id}/chapters (ROLE_INSTRUCTOR)
   * @param {string} courseId
   * @param {{ title: string, description?: string, sortOrder?: number }} data
   */
  addChapter: (courseId, data) => {
    return courseClient.post(`/api/v1/instructor/courses/${courseId}/chapters`, data);
  },

  /**
   * 15. Cập nhật tiêu đề, mô tả chương mục
   * PUT /api/v1/instructor/chapters/{id} (ROLE_INSTRUCTOR)
   * @param {string} chapterId
   * @param {{ title: string, description?: string }} data
   */
  updateChapter: (chapterId, data) => {
    return courseClient.put(`/api/v1/instructor/chapters/${chapterId}`, data);
  },

  /**
   * 16. Xóa chương mục và các bài học trực thuộc
   * DELETE /api/v1/instructor/chapters/{id} (ROLE_INSTRUCTOR)
   * @param {string} chapterId
   */
  deleteChapter: (chapterId) => {
    return courseClient.delete(`/api/v1/instructor/chapters/${chapterId}`);
  },

  /**
   * 17. Sắp xếp lại thứ tự các chương mục trong khóa học
   * PUT /api/v1/instructor/courses/{id}/chapters/reorder (ROLE_INSTRUCTOR)
   * @param {string} courseId
   * @param {Array<string> | { orderedChapterIds: Array<string> } | { chapterIds: Array<string> }} data
   */
  reorderChapters: (courseId, data) => {
    const orderedChapterIds = Array.isArray(data)
      ? data.map((d) => d?.chapterId || d)
      : (data?.orderedChapterIds || data?.chapterIds || []);
    return courseClient.put(`/api/v1/instructor/courses/${courseId}/chapters/reorder`, { orderedChapterIds });
  },

  /**
   * 18. Thêm bài học mới vào chương (UC-INS-02)
   * POST /api/v1/instructor/chapters/{id}/lessons (ROLE_INSTRUCTOR)
   * @param {string} chapterId
   * @param {{ title: string, lessonType: 'VIDEO' | 'READING', isFreePreview?: boolean, sortOrder?: number, readingContent?: string, readingEstimatedMinutes?: number }} data
   */
  addLesson: (chapterId, data) => {
    return courseClient.post(`/api/v1/instructor/chapters/${chapterId}/lessons`, data);
  },

  /**
   * 19. Cập nhật thông tin bài học
   * PUT /api/v1/instructor/lessons/{id} (ROLE_INSTRUCTOR)
   * @param {string} lessonId
   * @param {object} data
   */
  updateLesson: (lessonId, data) => {
    return courseClient.put(`/api/v1/instructor/lessons/${lessonId}`, data);
  },

  /**
   * 20. Xóa bài học khỏi đề cương
   * DELETE /api/v1/instructor/lessons/{id} (ROLE_INSTRUCTOR)
   * @param {string} lessonId
   */
  deleteLesson: (lessonId) => {
    return courseClient.delete(`/api/v1/instructor/lessons/${lessonId}`);
  },

  /**
   * 21. Lấy Pre-signed URL tải video lên MinIO S3 (UC-INS-03)
   * POST /api/v1/instructor/lessons/{id}/video/upload-url (ROLE_INSTRUCTOR)
   * @param {string} lessonId
   * @param {{ fileName: string, fileSize: number, contentType?: string }} data
   */
  getVideoUploadUrl: (lessonId, data) => {
    const payload = {
      fileName: data?.fileName || 'lesson-video.mp4',
      fileSizeBytes: Number(data?.fileSizeBytes || data?.fileSize || 104857600)
    };
    return courseClient.post(`/api/v1/instructor/lessons/${lessonId}/video/upload-url`, payload);
  },

  // Alias tương thích ngược cho hàm upload video
  initiateVideoUpload: (lessonId, data) => {
    return courseService.getVideoUploadUrl(lessonId, data);
  },

  /**
   * 22. Xác nhận tải video lên MinIO thành công & kích hoạt cuộn thời lượng
   * POST /api/v1/instructor/lessons/{id}/video/confirm (ROLE_INSTRUCTOR)
   * @param {string} lessonId
   * @param {{ storageKey: string, durationSeconds: number }} data
   */
  confirmVideoUpload: (lessonId, data) => {
    const payload = {
      storageKey: data?.storageKey || data?.storagePath || 'videos/lesson-video.mp4',
      durationSeconds: Number(data?.durationSeconds !== undefined ? data.durationSeconds : 900)
    };
    return courseClient.post(`/api/v1/instructor/lessons/${lessonId}/video/confirm`, payload);
  },

  /**
   * 23. Gán nguồn video bài giảng từ YouTube
   * PUT /api/v1/instructor/lessons/{id}/video/youtube (ROLE_INSTRUCTOR)
   * @param {string} lessonId
   * @param {{ youtubeUrl: string, durationSeconds?: number }} data
   */
  assignYouTubeVideo: (lessonId, data) => {
    const payload = {
      youtubeUrl: data?.youtubeUrl || '',
      durationSeconds: Number(data?.durationSeconds !== undefined ? data.durationSeconds : 900)
    };
    return courseClient.put(`/api/v1/instructor/lessons/${lessonId}/video/youtube`, payload);
  },

  /**
   * 24. Lấy Pre-signed URL tải tài liệu đính kèm (UC-INS-04)
   * POST /api/v1/instructor/lessons/{id}/attachments/upload-url (ROLE_INSTRUCTOR)
   * @param {string} lessonId
   * @param {{ fileName: string, fileSize?: number, fileSizeBytes?: number, contentType?: string, fileType?: string }} data
   */
  getAttachmentUploadUrl: async (lessonId, data) => {
    const payload = {
      fileName: data?.fileName || 'document.pdf',
      fileSizeBytes: Number(data?.fileSizeBytes || data?.fileSize || 5242880),
      fileType: data?.fileType || data?.contentType || 'application/pdf'
    };
    try {
      return await courseClient.post(`/api/v1/instructor/lessons/${lessonId}/attachments/upload-url`, payload);
    } catch (err) {
      if (err?.response?.status === 404 || err?.response?.status === 405) {
        try {
          return await courseClient.post(`/api/v1/instructor/lessons/${lessonId}/attachments/upload_url`, payload);
        } catch (err2) {
          if (err2?.response?.status === 404 || err2?.response?.status === 405) {
            try {
              return await courseClient.post(`/api/v1/instructor/attachments/upload-url`, { ...payload, lessonId });
            } catch (err3) {
              if (err3?.response?.status === 404 || err3?.response?.status === 405) {
                return await courseClient.post(`/api/v1/instructor/attachments/upload_url`, { ...payload, lessonId });
              }
              throw err3;
            }
          }
          throw err2;
        }
      }
      throw err;
    }
  },

  /**
   * 25. Lưu bản ghi tài liệu đính kèm sau khi tải lên
   * POST /api/v1/instructor/lessons/{id}/attachments (ROLE_INSTRUCTOR)
   * @param {string} lessonId
   * @param {{ fileName: string, fileType: string, fileSizeBytes: number, storagePath: string, storageKey?: string, sortOrder?: number }} data
   */
  createAttachment: async (lessonId, data) => {
    const payload = {
      fileName: data?.fileName || 'document.pdf',
      fileType: data?.fileType || 'application/pdf',
      fileSizeBytes: Number(data?.fileSizeBytes || data?.fileSize || 5242880),
      storagePath: data?.storagePath || data?.storageKey || `attachments/${lessonId}/${data?.fileName || 'document.pdf'}`
    };
    try {
      return await courseClient.post(`/api/v1/instructor/lessons/${lessonId}/attachments`, payload);
    } catch (err) {
      if (err?.response?.status === 404 || err?.response?.status === 405) {
        try {
          return await courseClient.post(`/api/v1/instructor/attachments`, { ...payload, lessonId });
        } catch (err2) {
          if (err2?.response?.status === 404 || err2?.response?.status === 405) {
            try {
              return await courseClient.post(`/api/v1/lessons/${lessonId}/attachments`, payload);
            } catch (err3) {
              if (err3?.response?.status === 404 || err3?.response?.status === 405) {
                return await courseClient.post(`/api/v1/lesson/${lessonId}/attachments`, payload);
              }
              throw err3;
            }
          }
          throw err2;
        }
      }
      throw err;
    }
  },

  /**
   * 26. Xóa tài liệu đính kèm
   * DELETE /api/v1/instructor/attachments/{id} (ROLE_INSTRUCTOR)
   * @param {string} attachmentId
   */
  deleteAttachment: (attachmentId) => {
    return courseClient.delete(`/api/v1/instructor/attachments/${attachmentId}`);
  },

  /**
   * 26b. Lấy danh sách tài liệu đính kèm của bài học
   * GET /api/v1/instructor/lessons/{id}/attachments (ROLE_INSTRUCTOR)
   * @param {string} lessonId
   */
  getLessonAttachments: (lessonId) => {
    return courseClient.get(`/api/v1/instructor/lessons/${lessonId}/attachments`);
  },

  /**
   * 27. Nộp khóa học nháp chờ Admin duyệt (BR-COURSE-01 / UC-INS-07)
   * POST /api/v1/instructor/courses/{id}/submit-review (ROLE_INSTRUCTOR)
   * @param {string} courseId
   */
  submitReview: (courseId) => {
    return courseClient.post(`/api/v1/instructor/courses/${courseId}/submit-review`);
  },

  // =======================================================================
  // 4. Nhóm API Vòng đời Bản nháp Song song Shadow Draft (ROLE_INSTRUCTOR)
  // =======================================================================

  /**
   * 28. Tạo bản nháp Shadow Draft từ khóa học đã xuất bản (BR-COURSE-04 / UC-INS-11)
   * POST /api/v1/instructor/courses/{id}/shadow-draft (ROLE_INSTRUCTOR)
   * @param {string} courseId
   */
  createShadowDraft: (courseId) => {
    return courseClient.post(`/api/v1/instructor/courses/${courseId}/shadow-draft`);
  },

  /**
   * 29. Lấy nội dung bản nháp Shadow Draft
   * GET /api/v1/instructor/courses/{id}/shadow-draft (ROLE_INSTRUCTOR)
   * @param {string} courseId
   */
  getShadowDraft: (courseId) => {
    return courseClient.get(`/api/v1/instructor/courses/${courseId}/shadow-draft`);
  },

  /**
   * 30. Lưu nội dung sửa đổi vào bản nháp Shadow Draft
   * PUT /api/v1/instructor/courses/{id}/shadow-draft (ROLE_INSTRUCTOR)
   * @param {string} courseId
   * @param {{ changeSummary?: string, contentPayload: object }} data
   */
  updateShadowDraft: (courseId, data) => {
    return courseClient.put(`/api/v1/instructor/courses/${courseId}/shadow-draft`, data);
  },

  /**
   * 31. Hủy bỏ bản nháp Shadow Draft
   * DELETE /api/v1/instructor/courses/{id}/shadow-draft (ROLE_INSTRUCTOR)
   * @param {string} courseId
   */
  discardShadowDraft: (courseId) => {
    return courseClient.delete(`/api/v1/instructor/courses/${courseId}/shadow-draft`);
  },

  /**
   * 32. Nộp yêu cầu duyệt cập nhật Shadow Draft (UC-INS-11)
   * POST /api/v1/instructor/courses/{id}/shadow-draft/submit-review (ROLE_INSTRUCTOR)
   * @param {string} courseId
   * @param {{ changeSummary?: string }} [data]
   */
  submitShadowDraftReview: (courseId, data = {}) => {
    return courseClient.post(`/api/v1/instructor/courses/${courseId}/shadow-draft/submit-review`, data);
  },

  // =======================================================================
  // 5. Nhóm API Quản trị viên Kiểm duyệt & Điều hành (ROLE_ADMIN)
  // =======================================================================

  /**
   * 33. Danh sách khóa học mới nộp chờ duyệt (UC-ADM-01)
   * GET /api/v1/admin/courses/pending-review (ROLE_ADMIN)
   * @param {{ page?: number, size?: number }} [params]
   */
  getPendingReviewCourses: (params = {}) => {
    return courseClient.get('/api/v1/admin/courses/pending-review', { params });
  },

  /**
   * 34. Phê duyệt xuất bản khóa học mới (UC-ADM-01)
   * POST /api/v1/admin/courses/{id}/approve (ROLE_ADMIN)
   * @param {string} courseId
   */
  approveCourse: (courseId) => {
    return courseClient.post(`/api/v1/admin/courses/${courseId}/approve`);
  },

  /**
   * 35. Từ chối xuất bản khóa học mới kèm lý do (UC-ADM-01)
   * POST /api/v1/admin/courses/{id}/reject (ROLE_ADMIN)
   * @param {string} courseId
   * @param {{ reason: string }} data
   */
  rejectCourse: (courseId, data) => {
    return courseClient.post(`/api/v1/admin/courses/${courseId}/reject`, data);
  },

  /**
   * 36. Danh sách yêu cầu cập nhật Shadow Draft (UC-ADM-02)
   * GET /api/v1/admin/courses/pending-updates (ROLE_ADMIN)
   * @param {{ page?: number, size?: number }} [params]
   */
  getPendingUpdatesCourses: (params = {}) => {
    return courseClient.get('/api/v1/admin/courses/pending-updates', { params });
  },

  /**
   * 37. Xem so sánh sai khác (Diff) Side-by-side giữa Live và Shadow Draft (UC-ADM-02)
   * GET /api/v1/admin/courses/{id}/shadow-draft/diff (ROLE_ADMIN)
   * @param {string} courseId
   */
  getShadowDraftDiff: (courseId) => {
    return courseClient.get(`/api/v1/admin/courses/${courseId}/shadow-draft/diff`);
  },

  /**
   * 38. Duyệt cập nhật Shadow Draft (thực thi giao dịch Atomic Swap) (UC-ADM-02)
   * POST /api/v1/admin/courses/{id}/shadow-draft/approve (ROLE_ADMIN)
   * @param {string} courseId
   */
  approveShadowDraft: (courseId) => {
    return courseClient.post(`/api/v1/admin/courses/${courseId}/shadow-draft/approve`);
  },

  /**
   * 39. Từ chối duyệt cập nhật kèm lý do (UC-ADM-02)
   * POST /api/v1/admin/courses/{id}/shadow-draft/reject (ROLE_ADMIN)
   * @param {string} courseId
   * @param {{ reason: string }} data
   */
  rejectShadowDraft: (courseId, data) => {
    return courseClient.post(`/api/v1/admin/courses/${courseId}/shadow-draft/reject`, data);
  },

  /**
   * 40. Tạm ẩn khóa học vi phạm chính sách (UC-ADM-03)
   * POST /api/v1/admin/courses/{id}/suspend (ROLE_ADMIN)
   * @param {string} courseId
   * @param {{ reason: string }} data
   */
  suspendCourse: (courseId, data) => {
    return courseClient.post(`/api/v1/admin/courses/${courseId}/suspend`, data);
  },

  /**
   * 41. Phục hồi trạng thái xuất bản cho khóa học (UC-ADM-03)
   * POST /api/v1/admin/courses/{id}/unsuspend (ROLE_ADMIN)
   * @param {string} courseId
   */
  unsuspendCourse: (courseId) => {
    return courseClient.post(`/api/v1/admin/courses/${courseId}/unsuspend`);
  },

  // =======================================================================
  // 6. Backward-Compatibility & Tiện ích Tương thích Ngược
  // =======================================================================

  /**
   * Lấy danh sách chương mục (chapters / modules) của khóa học
   * Lưu ý: Backend không có GET /api/v1/instructor/courses/{id}/chapters (chỉ có POST để tạo mới - 405 Method Not Allowed).
   * Hàm này tự động trích xuất chapters từ chi tiết khóa học:
   * GET /api/v1/instructor/courses/{id} -> fallback GET /api/v1/courses/{id}
   * @param {string} courseId
   */
  getChapters: async (courseId) => {
    if (!courseId) return [];
    try {
      const insCourse = await courseService.getInstructorCourseById(courseId);
      const data = insCourse?.data || insCourse;
      const chapters = data?.chapters || data?.modules || (Array.isArray(data) ? data : null);
      if (Array.isArray(chapters)) return chapters;
    } catch {
      // Tiếp tục fallback công khai
    }

    try {
      const publicCourse = await courseService.getCourseById(courseId);
      const data = publicCourse?.data || publicCourse;
      return data?.chapters || data?.modules || (Array.isArray(data) ? data : []);
    } catch {
      return [];
    }
  },

  /**
   * Lấy chi tiết một chương mục (chapter)
   * @param {string} chapterId
   */
  getChapterById: (chapterId) => {
    return courseClient.get(`/api/v1/instructor/chapters/${chapterId}`).catch(() => {
      return courseClient.get(`/api/v1/chapters/${chapterId}`);
    });
  },

  /**
   * Lấy đề cương bài học chi tiết của khóa học (hỗ trợ Public, Học viên, Giảng viên & Admin)
   * @param {string} courseId
   * @param {{ instructorId?: string, isAdmin?: boolean }} [options]
   */
  getCurriculum: async (courseId, options = {}) => {
    if (!courseId) return [];

    // 1. Dành cho Public & Học viên: Ưu tiên lấy chi tiết khóa học công khai trước (GET /api/v1/courses/{id})
    // Không gọi endpoint admin hoặc internal để tránh lỗi 403 Forbidden
    try {
      const course = await courseService.getCourseById(courseId);
      const data = course?.data || course;
      const mods = data?.chapters || data?.modules || (Array.isArray(data) ? data : null);
      if (Array.isArray(mods) && mods.length > 0) {
        return mods;
      }
      if (Array.isArray(data?.curriculum) && data.curriculum.length > 0) {
        return data.curriculum;
      }
    } catch {
      // Tiếp tục fallback sang endpoint instructor nếu người dùng có quyền
    }

    // 2. Dành cho Giảng viên / Quản trị viên: Lấy qua GET /api/v1/instructor/courses/{id} nếu có quyền
    if (options.instructorId || options.isAdmin) {
      try {
        const config = {
          headers: {
            'X-User-Roles': options.isAdmin ? 'ROLE_ADMIN,ROLE_INSTRUCTOR' : 'ROLE_INSTRUCTOR',
            ...(options.instructorId ? { 'X-User-Id': options.instructorId } : {})
          }
        };
        const insCourse = await courseService.getInstructorCourseById(courseId, config);
        const data = insCourse?.data || insCourse;
        const mods = data?.chapters || data?.modules || (Array.isArray(data) ? data : null);
        if (Array.isArray(mods) && mods.length > 0) {
          return mods;
        }
        if (data?.chapters) return data.chapters;
      } catch {
        // Bỏ qua
      }
    }

    return [];
  },

  /**
   * Lấy chi tiết bài học (chỉ Giảng viên / Admin có endpoint /api/v1/instructor/lessons/{id})
   */
  getLessonById: (lessonId) => {
    const { roles } = resolveSessionIdentity();
    if (roles.some((r) => r === 'ROLE_INSTRUCTOR' || r === 'ROLE_ADMIN')) {
      return courseClient.get(`/api/v1/instructor/lessons/${lessonId}`);
    }
    return Promise.reject(new Error('Endpoint chi tiết bài học chỉ hỗ trợ vai trò Giảng viên / Quản trị viên.'));
  },

  /**
   * Lấy thông tin video phát bài học VOD từ CSDL/MinIO/YouTube (preview hoặc instructor/admin)
   * @param {string} lessonId
   * @param {string} [courseId]
   */
  getLessonVideo: async (lessonId, courseId) => {
    if (!lessonId) return null;
    const { roles } = resolveSessionIdentity();
    const isInstructorOrAdmin = roles.some((r) => r === 'ROLE_INSTRUCTOR' || r === 'ROLE_ADMIN');

    if (isInstructorOrAdmin) {
      try {
        const res = await courseClient.get(`/api/v1/instructor/lessons/${lessonId}`);
        const data = res?.data || res;
        if (data?.videoUrl || data?.streamingUrl || data?.playbackUrl || data?.url) {
          return data;
        }
      } catch {
        // Fallback sang preview nếu lesson có bật học thử
      }
    }

    if (courseId) {
      try {
        const res = await courseService.getPreviewLesson(courseId, lessonId);
        const data = res?.data || res;
        if (data?.videoUrl || data?.streamingUrl || data?.playbackUrl || data?.url) {
          return data;
        }
      } catch {
        // Bỏ qua nếu bài không bật isFreePreview
      }
    }

    throw new Error(`Không tìm thấy video cho bài học ${lessonId}`);
  },

  /**
   * Lưu bản nháp (alias tương thích với các view cũ)
   */
  saveShadowDraft: (courseId, draftData) => {
    return courseService.updateShadowDraft(courseId, { contentPayload: draftData });
  },

  /**
   * Xuất bản hoặc chuyển trạng thái (alias tương thích ngược)
   */
  publishCourse: (courseId, payload = { status: 'PUBLISHED' }) => {
    if (payload?.status === 'PUBLISHED') {
      return courseService.approveCourse(courseId);
    }
    if (payload?.status === 'REJECTED') {
      return courseService.rejectCourse(courseId, { reason: payload?.reason || 'Từ chối xuất bản' });
    }
    if (payload?.status === 'PENDING_REVIEW') {
      return courseService.submitReview(courseId);
    }
    return courseClient.patch(`/api/v1/courses/${courseId}/publish`, payload);
  },

  /**
   * Xóa khóa học nháp (DRAFT hoặc REJECTED) bởi giảng viên
   */
  deleteCourse: (courseId) => {
    return courseClient.delete(`/api/v1/instructor/courses/${courseId}`);
  }
};

export default courseService;
