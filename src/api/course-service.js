import { createServiceClient } from './axiosClientApi';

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
  createCategory: (data) => {
    return courseClient.post('/api/v1/admin/categories', data);
  },

  /**
   * 4. Cập nhật thông tin danh mục, đổi danh mục cha
   * PUT /api/v1/admin/categories/{id} (ROLE_ADMIN)
   * @param {string} id
   * @param {{ name: string, parentId?: string, description?: string, iconUrl?: string, sortOrder?: number, isActive?: boolean }} data
   */
  updateCategory: (id, data) => {
    return courseClient.put(`/api/v1/admin/categories/${id}`, data);
  },

  /**
   * 5. Xóa danh mục (bị chặn nếu có khóa học hoặc danh mục con - 409 Conflict)
   * DELETE /api/v1/admin/categories/{id} (ROLE_ADMIN)
   * @param {string} id
   */
  deleteCategory: (id) => {
    return courseClient.delete(`/api/v1/admin/categories/${id}`);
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
  getCourses: (params = {}) => {
    return courseClient.get('/api/v1/courses', { params });
  },

  /**
   * 8. Chi tiết khóa học, đề cương tổng hợp, trailer, FAQ (UC-GUEST-02)
   * GET /api/v1/courses/{id} (Public)
   * @param {string} id - UUID hoặc Slug khóa học
   */
  getCourseById: (id) => {
    return courseClient.get(`/api/v1/courses/${id}`);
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

  // =======================================================================
  // 3. Nhóm API Giảng viên Quản lý Khóa học & Đề cương (ROLE_INSTRUCTOR)
  // =======================================================================

  /**
   * 10. Khởi tạo khóa học nháp (DRAFT) (UC-INS-01)
   * POST /api/v1/instructor/courses (ROLE_INSTRUCTOR)
   * @param {{ title: string, categoryId: string, level?: string, shortDescription?: string, description?: string, price?: number, isFree?: boolean, learningMode?: string, thumbnail?: string }} data
   */
  createCourse: (data) => {
    return courseClient.post('/api/v1/instructor/courses', data);
  },

  /**
   * 11. Danh sách khóa học do giảng viên sở hữu
   * GET /api/v1/instructor/courses (ROLE_INSTRUCTOR)
   * @param {{ page?: number, size?: number, status?: string }} [params]
   */
  getInstructorCourses: (params = {}) => {
    return courseClient.get('/api/v1/instructor/courses', { params });
  },

  /**
   * 12. Chi tiết khóa học để giảng viên biên tập
   * GET /api/v1/instructor/courses/{id} (ROLE_INSTRUCTOR)
   * @param {string} id
   */
  getInstructorCourseById: (id) => {
    return courseClient.get(`/api/v1/instructor/courses/${id}`);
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
   * @param {Array<{ chapterId: string, sortOrder: number }>} data
   */
  reorderChapters: (courseId, data) => {
    return courseClient.put(`/api/v1/instructor/courses/${courseId}/chapters/reorder`, data);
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
    return courseClient.post(`/api/v1/instructor/lessons/${lessonId}/video/upload-url`, data);
  },

  /**
   * 22. Xác nhận tải video lên MinIO thành công & kích hoạt cuộn thời lượng
   * POST /api/v1/instructor/lessons/{id}/video/confirm (ROLE_INSTRUCTOR)
   * @param {string} lessonId
   * @param {{ storageKey: string, durationSeconds: number }} data
   */
  confirmVideoUpload: (lessonId, data) => {
    return courseClient.post(`/api/v1/instructor/lessons/${lessonId}/video/confirm`, data);
  },

  /**
   * 23. Gán nguồn video bài giảng từ YouTube
   * PUT /api/v1/instructor/lessons/{id}/video/youtube (ROLE_INSTRUCTOR)
   * @param {string} lessonId
   * @param {{ youtubeUrl: string, durationSeconds?: number }} data
   */
  assignYouTubeVideo: (lessonId, data) => {
    return courseClient.put(`/api/v1/instructor/lessons/${lessonId}/video/youtube`, data);
  },

  /**
   * 24. Lấy Pre-signed URL tải tài liệu đính kèm (UC-INS-04)
   * POST /api/v1/instructor/lessons/{id}/attachments/upload-url (ROLE_INSTRUCTOR)
   * @param {string} lessonId
   * @param {{ fileName: string, fileSize: number, contentType?: string }} data
   */
  getAttachmentUploadUrl: (lessonId, data) => {
    return courseClient.post(`/api/v1/instructor/lessons/${lessonId}/attachments/upload-url`, data);
  },

  /**
   * 25. Lưu bản ghi tài liệu đính kèm sau khi tải lên
   * POST /api/v1/instructor/lessons/{id}/attachments (ROLE_INSTRUCTOR)
   * @param {string} lessonId
   * @param {{ fileName: string, fileType: string, fileSizeBytes: number, storagePath: string, sortOrder?: number }} data
   */
  createAttachment: (lessonId, data) => {
    return courseClient.post(`/api/v1/instructor/lessons/${lessonId}/attachments`, data);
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
   * Lấy đề cương bài học chi tiết của khóa học (tương thích ngược)
   */
  getCurriculum: async (courseId) => {
    try {
      const res = await courseClient.get(`/api/v1/courses/${courseId}/curriculum`);
      return res;
    } catch {
      // Fallback sang endpoint chuẩn chi tiết khóa học chứa cây chapters/lessons
      const course = await courseService.getCourseById(courseId);
      return course?.chapters || course?.modules || course;
    }
  },

  /**
   * Lấy chi tiết bài học (tương thích ngược)
   */
  getLessonById: (lessonId) => {
    return courseClient.get(`/api/v1/lessons/${lessonId}`).catch(() => {
      return courseClient.get(`/api/v1/instructor/lessons/${lessonId}`);
    });
  },

  /**
   * Lấy thông tin video phát bài học VOD (tương thích ngược)
   */
  getLessonVideo: (lessonId) => {
    return courseClient.get(`/api/v1/lessons/${lessonId}/video`);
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
   * Xóa khóa học
   */
  deleteCourse: (courseId) => {
    return courseClient.delete(`/api/v1/courses/${courseId}`).catch(() => {
      return courseClient.delete(`/api/v1/instructor/courses/${courseId}`);
    });
  }
};

export default courseService;
