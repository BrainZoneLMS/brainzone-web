import { createServiceClient } from './axiosClientApi';

/**
 * =========================================================================
 * Course Service API (Port mặc định 8082)
 * Quản lý danh mục khóa học, bài học VOD, giảng viên, kiểm duyệt & Shadow Draft
 *
 * Trong Dev: Proxy qua Vite cùng origin (/api/v1/courses, /api/v1/categories, /api/v1/lessons)
 * Trong Prod: Trỏ trực tiếp về VITE_COURSE_SERVICE_URL
 * =========================================================================
 */

const COURSE_SERVICE_BASE_URL = import.meta.env.DEV
  ? ''
  : (import.meta.env.VITE_COURSE_SERVICE_URL || 'http://localhost:8082');

export const courseClient = createServiceClient(COURSE_SERVICE_BASE_URL, {
  unwrapData: true,
  attachIdentityHeaders: true,
  enableAuthRefresh: true
});

const courseService = {
  /**
   * Lấy danh sách khóa học kèm bộ lọc và phân trang
   * @param {{ page?: number, size?: number, category?: string, difficulty?: string, search?: string, sort?: string }} params
   */
  getCourses: (params = {}) => {
    return courseClient.get('/api/v1/courses', { params });
  },

  /**
   * Lấy chi tiết thông tin khóa học theo ID
   * @param {string | number} courseId
   */
  getCourseById: (courseId) => {
    return courseClient.get(`/api/v1/courses/${courseId}`);
  },

  /**
   * Lấy toàn bộ danh mục khóa học (Categories)
   */
  getCategories: () => {
    return courseClient.get('/api/v1/categories');
  },

  /**
   * Lấy chi tiết danh mục khóa học
   * @param {string | number} categoryId
   */
  getCategoryById: (categoryId) => {
    return courseClient.get(`/api/v1/categories/${categoryId}`);
  },

  /**
   * Lấy đề cương bài học chi tiết của khóa học
   * @param {string | number} courseId
   */
  getCurriculum: (courseId) => {
    return courseClient.get(`/api/v1/courses/${courseId}/curriculum`);
  },

  /**
   * Lấy chi tiết bài học
   * @param {string | number} lessonId
   */
  getLessonById: (lessonId) => {
    return courseClient.get(`/api/v1/lessons/${lessonId}`);
  },

  /**
   * Lấy thông tin video phát bài học VOD
   * @param {string | number} lessonId
   */
  getLessonVideo: (lessonId) => {
    return courseClient.get(`/api/v1/lessons/${lessonId}/video`);
  },

  /**
   * Tạo khóa học mới (Giảng viên / Admin)
   * @param {object} data
   */
  createCourse: (data) => {
    return courseClient.post('/api/v1/courses', data);
  },

  /**
   * Cập nhật thông tin khóa học
   * @param {string | number} courseId
   * @param {object} data
   */
  updateCourse: (courseId, data) => {
    return courseClient.put(`/api/v1/courses/${courseId}`, data);
  },

  /**
   * Xuất bản hoặc chuyển trạng thái khóa học
   * @param {string | number} courseId
   * @param {{ status?: string }} payload
   */
  publishCourse: (courseId, payload = { status: 'PUBLISHED' }) => {
    return courseClient.patch(`/api/v1/courses/${courseId}/publish`, payload);
  },

  /**
   * Xóa khóa học
   * @param {string | number} courseId
   */
  deleteCourse: (courseId) => {
    return courseClient.delete(`/api/v1/courses/${courseId}`);
  },

  /**
   * Lấy danh sách khóa học của giảng viên hiện tại
   * @param {string} instructorId
   */
  getInstructorCourses: (instructorId) => {
    return courseClient.get(`/api/v1/courses/instructor/${instructorId}`);
  },

  /**
   * Lưu bản nháp bóng (Shadow Draft v1.3)
   * @param {string | number} courseId
   * @param {object} draftData
   */
  saveShadowDraft: (courseId, draftData) => {
    return courseClient.post(`/api/v1/courses/${courseId}/draft`, draftData);
  }
};

export default courseService;
