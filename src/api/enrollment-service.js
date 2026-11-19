import { createServiceClient } from './axiosClientApi';

/**
 * =========================================================================
 * ENROLLMENT & PROGRESS SERVICE API CLIENT (DES-SRV-04)
 * Điều hướng qua LMS API Gateway (Cổng 8080)
 *
 * Chuẩn đặc tả: Mục 5.1 "Danh mục Public REST APIs (/api/v1/**)"
 * Tài liệu: SPEC_ENROLLMENT.md (DES-SRV-04)
 * Port nội bộ: 8083 (Docker network lms-app-net)
 * =========================================================================
 */

const ENROLLMENT_SERVICE_BASE_URL = import.meta.env.DEV
  ? ''
  : (import.meta.env.VITE_ENROLLMENT_SERVICE_URL || import.meta.env.VITE_API_GATEWAY_URL || import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080');

export const enrollmentClient = createServiceClient(ENROLLMENT_SERVICE_BASE_URL, {
  unwrapData: true,
  attachIdentityHeaders: true,
  enableAuthRefresh: true
});

export const enrollmentService = {
  // =========================================================================
  // 1. Enrollment Lifecycle (Mục 5.1 & 5.3.1, 5.3.3)
  // =========================================================================

  /**
   * 1. Ghi danh tham gia khóa học (1-Click Enrollment, Idempotent 200 OK khi gửi lại)
   * Method: POST /api/v1/courses/{courseId}/enroll
   * RBAC: ROLE_STUDENT
   * Use Case: UC-STU-01
   *
   * @param {string} courseId UUID khóa học
   * @param {object} [payload] Thông tin ghi danh tùy chọn
   * @returns {Promise<{
   *   enrollmentId: string,
   *   courseId: string,
   *   status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED',
   *   isSequential: boolean,
   *   progressPercent: number,
   *   enrolledAt: string
   * }>}
   */
  enrollCourse: (courseId, payload = {}) => {
    return enrollmentClient.post(`/api/v1/courses/${courseId}/enroll`, payload).catch((err) => {
      if (err.response?.status === 404) {
        return enrollmentClient.post('/api/v1/enrollments', { courseId, ...payload });
      }
      throw err;
    });
  },

  /**
   * 2. Tra cứu nhanh trạng thái ghi danh đơn lẻ cho màn hình Course Detail
   * Method: GET /api/v1/courses/{courseId}/enrollment-status
   * RBAC: Public / ROLE_STUDENT
   * Use Case: UC-STU-01, UC-GUEST-01
   *
   * @param {string} courseId UUID khóa học
   * @returns {Promise<{
   *   courseId: string,
   *   isEnrolled: boolean,
   *   enrollmentId?: string,
   *   status?: 'ACTIVE' | 'COMPLETED' | 'CANCELLED',
   *   progressPercent?: number
   * }>}
   */
  getEnrollmentStatus: (courseId) => {
    return enrollmentClient.get(`/api/v1/courses/${courseId}/enrollment-status`).catch((err) => {
      if (err.response?.status === 404) {
        return enrollmentClient.get(`/api/v1/enrollments/status/${courseId}`);
      }
      throw err;
    });
  },

  /**
   * 3. Lấy danh sách khóa học và tiến độ cá nhân của học viên (Phân trang)
   * Method: GET /api/v1/me/enrollments
   * RBAC: ROLE_STUDENT
   * Use Case: UC-STU-09
   *
   * @param {{ page?: number, size?: number, sort?: string, status?: 'ACTIVE' | 'COMPLETED' | 'ALL' }} [params]
   * @returns {Promise<{
   *   content: Array<{
   *     enrollmentId: string,
   *     courseId: string,
   *     courseTitle: string,
   *     instructorName: string,
   *     status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED',
   *     progressPercent: number,
   *     enrolledAt: string,
   *     lastAccessedAt?: string,
   *     lastAccessedLessonId?: string,
   *     certificateUuid?: string
   *   }>,
   *   page: number,
   *   size: number,
   *   totalElements: number,
   *   totalPages: number
   * }>}
   */
  getMyEnrollments: (params = {}) => {
    return enrollmentClient.get('/api/v1/me/enrollments', { params }).catch((err) => {
      if (err.response?.status === 404) {
        return enrollmentClient.get('/api/v1/enrollments/me', { params });
      }
      throw err;
    });
  },

  // =========================================================================
  // 2. Learning Progress & Playback Control (Mục 5.1 & 5.3.2, 5.3.4, 5.3.5)
  // =========================================================================

  /**
   * 4. Lấy tiến độ học tập chi tiết của khóa học (Cây bài giảng & Quiz, trạng thái mở khóa tuần tự)
   * Method: GET /api/v1/courses/{courseId}/progress
   * RBAC: ROLE_STUDENT
   * Use Case: UC-STU-02, UC-STU-04
   *
   * @param {string} courseId UUID khóa học
   * @returns {Promise<{
   *   enrollmentId: string,
   *   courseId: string,
   *   status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED',
   *   isSequential: boolean,
   *   progressPercent: number,
   *   enrolledAt: string,
   *   lastAccessedAt?: string,
   *   lastAccessedLessonId?: string,
   *   lessons: Array<any>,
   *   quizzes: Array<any>
   * }>}
   */
  getCourseProgress: (courseId) => {
    return enrollmentClient.get(`/api/v1/courses/${courseId}/progress`).catch((err) => {
      if (err.response?.status === 404) {
        return enrollmentClient.get(`/api/v1/enrollments/${courseId}/progress`);
      }
      throw err;
    });
  },

  /**
   * 5. Khởi tạo phiên phát video, chiếm khóa Redis Mutex Single Active Stream & lấy mốc dừng xem
   * Method: POST /api/v1/lessons/{lessonId}/playback-session
   * RBAC: Public (Free Preview) / ROLE_STUDENT
   * Use Case: UC-STU-02 (BR-STREAM-01)
   *
   * @param {string} lessonId UUID bài học
   * @returns {Promise<{
   *   lessonId: string,
   *   streamUrl: string,
   *   lastPositionSeconds: number,
   *   durationSeconds: number,
   *   sessionExpiresAt: string,
   *   isFreePreview: boolean
   * }>}
   */
  createPlaybackSession: (lessonId) => {
    return enrollmentClient.post(`/api/v1/lessons/${lessonId}/playback-session`);
  },

  /**
   * 6. Duy trì phiên phát độc quyền (Heartbeat 10s) & đồng bộ thời lượng xem (Debounce 60s)
   * Method: POST /api/v1/lessons/{lessonId}/heartbeat
   * RBAC: ROLE_STUDENT
   * Use Case: UC-STU-03
   *
   * @param {string} lessonId UUID bài học
   * @param {{ currentPositionSeconds: number, watchedIncrementSeconds?: number }} payload
   * @returns {Promise<{
   *   status: 'OK' | 'EXTENDED',
   *   lastPositionSeconds: number,
   *   progressPercent?: number
   * }>}
   */
  sendPlaybackHeartbeat: (lessonId, payload) => {
    return enrollmentClient.post(`/api/v1/lessons/${lessonId}/heartbeat`, payload);
  },

  /**
   * 7. Đánh dấu hoàn thành bài học & kiểm tra mở khóa bài kế tiếp theo lộ trình tuần tự
   * Method: POST /api/v1/lessons/{lessonId}/complete
   * RBAC: ROLE_STUDENT
   * Use Case: UC-STU-04
   *
   * @param {string} lessonId UUID bài học
   * @returns {Promise<{
   *   lessonId: string,
   *   status: 'COMPLETED',
   *   completedAt: string,
   *   nextUnlockedLessonId?: string,
   *   courseProgressPercent: number,
   *   isCourseCompleted: boolean,
   *   certificateUuid?: string
   * }>}
   */
  completeLesson: (lessonId) => {
    return enrollmentClient.post(`/api/v1/lessons/${lessonId}/complete`);
  },

  /**
   * 8. Đồng bộ hàng loạt tiến độ học offline khi có mạng lại (Monotonic Guard, tối đa 50 items)
   * Method: POST /api/v1/progress/sync
   * RBAC: ROLE_STUDENT
   * Use Case: UC-STU-03 (Edge Case 1)
   *
   * @param {{
   *   items: Array<{
   *     lessonId: string,
   *     lastPositionSeconds?: number,
   *     watchedIncrementSeconds?: number,
   *     isCompleted?: boolean,
   *     completedAt?: string
   *   }>
   * }} payload
   * @returns {Promise<{
   *   syncedCount: number,
   *   courseProgressMap: Record<string, number>
   * }>}
   */
  syncProgress: (payload) => {
    return enrollmentClient.post('/api/v1/progress/sync', payload);
  },

  // =========================================================================
  // 3. Certificates & Verification (Mục 5.1 & 5.3.6)
  // =========================================================================

  /**
   * 9. Tra cứu và lấy liên kết tải Giấy chứng nhận hoàn thành theo UUID bất biến
   * Method: GET /api/v1/certificates/{certificateUuid}
   * RBAC: Public / Authenticated
   * Use Case: UC-STU-10 (BR-PROGRESS-03)
   *
   * @param {string} certificateUuid Mã định danh chứng chỉ
   * @returns {Promise<{
   *   certificateUuid: string,
   *   studentName: string,
   *   courseName: string,
   *   issuedAt: string,
   *   pdfStatus: 'PENDING' | 'READY',
   *   pdfUrl?: string,
   *   verificationHash?: string
   * }>}
   */
  getCertificateByUuid: (certificateUuid) => {
    return enrollmentClient.get(`/api/v1/certificates/${encodeURIComponent(certificateUuid)}`).catch((err) => {
      if (err.response?.status === 404) {
        return enrollmentClient.get(`/api/v1/certificates/verify/${encodeURIComponent(certificateUuid)}`);
      }
      throw err;
    });
  },

  // =========================================================================
  // 4. Backward Compatibility Aliases (Tương thích mã nguồn cũ)
  // =========================================================================
  getEnrollmentById: (enrollmentId) => {
    return enrollmentClient.get(`/api/v1/me/enrollments/${enrollmentId}`);
  },

  updateLessonProgress: (courseId, lessonId, payload) => {
    return enrollmentClient.post(`/api/v1/lessons/${lessonId}/heartbeat`, {
      currentPositionSeconds: payload?.watchedSeconds || payload?.currentPositionSeconds || 0,
      watchedIncrementSeconds: payload?.watchedIncrementSeconds || 5
    });
  },

  completeCourse: (courseId) => {
    return enrollmentClient.post(`/api/v1/courses/${courseId}/enroll`);
  },

  verifyCertificate: (certificateUuid) => {
    return enrollmentClient.get(`/api/v1/certificates/${encodeURIComponent(certificateUuid)}`);
  }
};

export default enrollmentService;
