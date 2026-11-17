import { createServiceClient } from './axiosClientApi';

/**
 * =========================================================================
 * Enrollment Service API (Port mặc định 8083)
 * Quản lý ghi danh khóa học, tiến độ học viên, trạng thái bài học & hoàn tất
 *
 * Trong Dev: Proxy qua Vite cùng origin (/api/v1/enrollments)
 * Trong Prod: Trỏ trực tiếp về VITE_ENROLLMENT_SERVICE_URL
 * =========================================================================
 */

const ENROLLMENT_SERVICE_BASE_URL = import.meta.env.DEV
  ? ''
  : (import.meta.env.VITE_ENROLLMENT_SERVICE_URL || 'http://localhost:8083');

export const enrollmentClient = createServiceClient(ENROLLMENT_SERVICE_BASE_URL, {
  unwrapData: true,
  attachIdentityHeaders: true,
  enableAuthRefresh: true
});

const enrollmentService = {
  /**
   * Đăng ký / Ghi danh vào khóa học
   * @param {string | number} courseId
   * @param {object} [payload]
   */
  enrollCourse: (courseId, payload = {}) => {
    return enrollmentClient.post('/api/v1/enrollments', { courseId, ...payload });
  },

  /**
   * Lấy danh sách toàn bộ khóa học đã ghi danh của học viên hiện tại
   * @param {{ status?: 'in_progress' | 'completed' | 'all', page?: number, size?: number }} [params]
   */
  getMyEnrollments: (params = {}) => {
    return enrollmentClient.get('/api/v1/enrollments/me', { params });
  },

  /**
   * Lấy thông tin bản ghi danh cụ thể theo enrollmentId
   * @param {string | number} enrollmentId
   */
  getEnrollmentById: (enrollmentId) => {
    return enrollmentClient.get(`/api/v1/enrollments/${enrollmentId}`);
  },

  /**
   * Lấy chi tiết tiến độ học tập của khóa học cụ thể
   * @param {string | number} courseId
   */
  getCourseProgress: (courseId) => {
    return enrollmentClient.get(`/api/v1/enrollments/course/${courseId}/progress`);
  },

  /**
   * Cập nhật tiến độ xem video bài học (thời gian đã xem, bookmark)
   * @param {string | number} courseId
   * @param {string | number} lessonId
   * @param {{ watchedSeconds: number, totalSeconds: number, isCompleted?: boolean }} payload
   */
  updateLessonProgress: (courseId, lessonId, payload) => {
    return enrollmentClient.put(
      `/api/v1/enrollments/course/${courseId}/lessons/${lessonId}`,
      payload
    );
  },

  /**
   * Đánh dấu hoàn thành một bài học
   * @param {string | number} courseId
   * @param {string | number} lessonId
   */
  completeLesson: (courseId, lessonId) => {
    return enrollmentClient.post(
      `/api/v1/enrollments/course/${courseId}/lessons/${lessonId}/complete`
    );
  },

  /**
   * Yêu cầu xác nhận hoàn thành toàn bộ khóa học để đủ điều kiện thi trắc nghiệm
   * @param {string | number} courseId
   */
  completeCourse: (courseId) => {
    return enrollmentClient.post(`/api/v1/enrollments/course/${courseId}/complete`);
  }
};

export default enrollmentService;
