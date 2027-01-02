import { createServiceClient, tokenStorage } from './axiosClientApi';

/**
 * =========================================================================
 * ENROLLMENT & PROGRESS SERVICE API CLIENT (DES-SRV-04)
 * Điều hướng qua LMS API Gateway (Cổng 8080)
 *
 * Chuẩn đặc tả: Mục 5.1 & Bảng Controller Endpoints (Image 1 & Image 2)
 * Cụm Microservices: Enrollment & Progress Service (Port nội bộ 8083)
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

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Helper: Tạo hoặc lấy Device ID duy nhất của trình duyệt để phục vụ Redis Mutex Single Stream
 */
export const getOrCreateDeviceId = () => {
  try {
    let deviceId = localStorage.getItem('brainzone_device_id');
    if (!deviceId || !deviceId.trim()) {
      deviceId = typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : 'dev-' + Math.random().toString(36).substring(2, 11) + '-' + Date.now().toString(36);
      localStorage.setItem('brainzone_device_id', deviceId);
    }
    return deviceId.trim();
  } catch {
    return 'dev-browser-client';
  }
};

export const enrollmentService = {
  // =========================================================================
  // 1. Enrollment Lifecycle (Mục 5.1 & STT 1, 2, 8)
  // =========================================================================

  /**
   * STT 1: Ghi danh tham gia khóa học (1-Click, Idempotent 200/201 OK khi gửi lại)
   * Method: POST /api/v1/courses/{courseId}/enroll
   * Path Var: courseId
   * Header: X-User-Id
   * Query Params: Không có
   * Request Body (@Valid): Không có
   * HTTP Thành công: 201 / 200
   * RBAC: ROLE_STUDENT
   * Use Case: UC-STU-01
   *
   * @param {string} courseId UUID khóa học
   */
  enrollCourse: async (courseId) => {
    try {
      // POST /api/v1/courses/{courseId}/enroll - Request body: Không có
      return await enrollmentClient.post(`/api/v1/courses/${courseId}/enroll`);
    } catch (err) {
      if (err.response && err.response.status === 404) {
        // Fallback tương thích trường hợp Gateway ánh xạ /api/v1/enrollments
        return await enrollmentClient.post('/api/v1/enrollments', { courseId });
      }
      throw err;
    }
  },

  /**
   * STT 2: Tra cứu nhanh trạng thái ghi danh đơn lẻ cho màn hình Course Detail
   * Method: GET /api/v1/courses/{courseId}/enrollment-status
   * Path Var: courseId
   * Header: X-User-Id
   * Query Params: Không có
   * Request Body (@Valid): Không có
   * HTTP Thành công: 200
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
  getEnrollmentStatus: async (courseId) => {
    if (!courseId) return { courseId, isEnrolled: false };
    const token = tokenStorage.getAccessToken();
    if (!token) {
      // Khách vãng lai / chưa đăng nhập -> trạng thái chưa ghi danh
      return { courseId, isEnrolled: false };
    }

    // 1. Ưu tiên tra cứu trực tiếp từ danh sách khóa học của học viên (GET /api/v1/me/enrollments)
    // Endpoint này được API Gateway điều phối chuẩn xác 100% tới Enrollment Service, không gây xung đột route 404
    try {
      const myEnrolls = await enrollmentService.getMyEnrollments({ size: 100 });
      const list = myEnrolls?.content || myEnrolls?.data?.content || myEnrolls?.data || (Array.isArray(myEnrolls) ? myEnrolls : []);
      if (Array.isArray(list)) {
        const found = list.find((e) => (e.courseId || e.id) === courseId);
        if (found) {
          return {
            courseId,
            isEnrolled: true,
            enrollmentId: found.enrollmentId || found.id,
            status: found.status || 'ACTIVE',
            progressPercent: found.progressPercent || 0
          };
        }
      }
    } catch {
      // Tiếp tục thử kiểm tra endpoint đơn lẻ
    }

    // 2. Thử tra cứu nhanh qua endpoint đơn lẻ nếu có
    try {
      const res = await enrollmentClient.get(`/api/v1/courses/${courseId}/enrollment-status`);
      return res?.data?.data || res;
    } catch {
      // Không tìm thấy -> chắc chắn chưa ghi danh
    }

    return { courseId, isEnrolled: false };
  },

  /**
   * STT 3: Lấy tiến độ học tập chi tiết của khóa học (Cây bài giảng & Quiz, trạng thái hoàn thành và mở khóa tuần tự)
   * Method: GET /api/v1/courses/{courseId}/progress
   * Path Var: courseId
   * Header: X-User-Id
   * Query Params: Không có
   * Request Body (@Valid): Không có
   * HTTP Thành công: 200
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
  getCourseProgress: async (courseId) => {
    try {
      const res = await enrollmentClient.get(`/api/v1/courses/${courseId}/progress`);
      console.log("Response:", res);
      return res?.data || res;
    } catch (err) {
      if (err.response?.status === 404) {
        const res2 = await enrollmentClient.get(`/api/v1/enrollments/${courseId}/progress`);
        console.log("Response:", res2);
        return res2?.data || res2;
      }
      throw err;
    }
  },

  /**
   * STT 4: Khởi tạo phiên phát video, chiếm khóa Redis Mutex Single Stream & lấy mốc dừng xem (Hỗ trợ Khách học thử)
   * Method: POST /api/v1/courses/lessons/{lessonId}/playback-session (hoặc /api/v1/lessons/{lessonId}/playback-session)
   * Path Var: lessonId
   * Header: X-User-Id
   * Query Params: Không có
   * Request Body (@Valid): {"deviceId": string}
   * HTTP Thành công: 200
   * RBAC: Public (Free Preview) / ROLE_STUDENT
   * Use Case: UC-STU-02
   *
   * @param {string} lessonId UUID bài học
   * @param {string|{ deviceId?: string }} [payloadOrDeviceId]
   * @returns {Promise<{
   *   sessionId: string,
   *   lessonId: string,
   *   streamUrl: string,
   *   lastPositionSeconds: number,
   *   durationSeconds: number,
   *   sessionExpiresAt: string,
   *   isFreePreview: boolean
   * }>}
   */
  createPlaybackSession: async (lessonId, payloadOrDeviceId) => {
    const rawDeviceId = typeof payloadOrDeviceId === 'string'
      ? payloadOrDeviceId
      : payloadOrDeviceId?.deviceId;
    const deviceId = String(rawDeviceId || '').trim() || getOrCreateDeviceId();
    const body = { deviceId };

    // Endpoint chính trên EnrollmentController: POST /api/v1/lessons/{lessonId}/playback-session
    return await enrollmentClient.post(`/api/v1/lessons/${lessonId}/playback-session`, body);
  },

  /**
   * STT 5: Duy trì phiên phát độc quyền (Heartbeat 10s) & đồng bộ thời lượng xem (Debounce 60s)
   * Method: POST /api/v1/courses/lessons/{lessonId}/heartbeat (hoặc /api/v1/lessons/{lessonId}/heartbeat)
   * Path Var: lessonId
   * Header: X-User-Id
   * Query Params: Không có
   * Request Body (@Valid): {
   *   "sessionId": string,
   *   "deviceId": string,
   *   "currentPositionSeconds": number,
   *   "durationSeconds": number
   * }
   * HTTP Thành công: 200
   * RBAC: ROLE_STUDENT
   * Use Case: UC-STU-03
   *
   * @param {string} lessonId UUID bài học
   * @param {{
   *   sessionId?: string,
   *   deviceId?: string,
   *   currentPositionSeconds: number,
   *   durationSeconds?: number
   * }} payload
   * @returns {Promise<{
   *   status: 'OK' | 'EXTENDED',
   *   lastPositionSeconds: number,
   *   progressPercent?: number
   * }>}
   */
  sendPlaybackHeartbeat: async (lessonId, payload = {}) => {
    const sessionId = payload.sessionId ? String(payload.sessionId).trim() : '';
    const deviceId = String(payload.deviceId || getOrCreateDeviceId() || '').trim();

    // Backend HeartbeatRequest yêu cầu @NotNull UUID sessionId và @NotBlank deviceId
    if (!lessonId || !UUID_REGEX.test(String(lessonId)) || !UUID_REGEX.test(sessionId) || !deviceId) {
      return null;
    }

    const body = {
      sessionId,
      deviceId,
      currentPositionSeconds: Math.max(0, Math.floor(Number(payload.currentPositionSeconds || 0))),
      durationSeconds: Math.max(1, Math.floor(Number(payload.durationSeconds || 1)))
    };

    // Endpoint chính trên EnrollmentController: POST /api/v1/lessons/{lessonId}/heartbeat
    return await enrollmentClient.post(`/api/v1/lessons/${lessonId}/heartbeat`, body);
  },

  /**
   * STT 6: Đánh dấu hoàn thành bài học & kiểm tra mở khóa bài kế tiếp theo lộ trình tuần tự
   * Method: POST /api/v1/courses/lessons/{lessonId}/complete (hoặc /api/v1/lessons/{lessonId}/complete)
   * Path Var: lessonId
   * Header: X-User-Id
   * Query Params: Không có
   * Request Body (@Valid): Không có
   * HTTP Thành công: 200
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
  completeLesson: async (lessonId) => {
    // Endpoint chính trên EnrollmentController: POST /api/v1/lessons/{lessonId}/complete
    return await enrollmentClient.post(`/api/v1/lessons/${lessonId}/complete`);
  },

  /**
   * STT 7: Đồng bộ hàng loạt tiến độ học offline khi có mạng lại (Monotonic Guard, tối đa 50 items)
   * Method: POST /api/v1/courses/progress/sync (hoặc /api/v1/progress/sync)
   * Path Var: Không có
   * Header: X-User-Id
   * Query Params: Không có
   * Request Body (@Valid): {
   *   "courseId": string,
   *   "deviceId": string,
   *   "syncItems": Array<{
   *     lessonId: string,
   *     lastPositionSeconds?: number,
   *     durationSeconds?: number,
   *     isCompleted?: boolean,
   *     completedAt?: string
   *   }> (1 - 50 phần tử)
   * }
   * HTTP Thành công: 200
   * RBAC: ROLE_STUDENT
   * Use Case: UC-STU-03
   *
   * @param {{
   *   courseId: string,
   *   deviceId?: string,
   *   syncItems?: Array<any>,
   *   items?: Array<any>
   * }} payload
   * @returns {Promise<{
   *   syncedCount: number,
   *   courseProgressMap: Record<string, number>
   * }>}
   */
  syncProgress: async (payload = {}) => {
    const courseId = payload.courseId ? String(payload.courseId).trim() : '';
    const rawItems = Array.isArray(payload.syncItems)
      ? payload.syncItems
      : (Array.isArray(payload.items) ? payload.items : []);

    const syncItems = rawItems
      .filter((item) => item?.lessonId && UUID_REGEX.test(String(item.lessonId)))
      .slice(0, 50)
      .map((item) => ({
        lessonId: String(item.lessonId).trim(),
        lessonType: String(item.lessonType || 'VIDEO').toUpperCase() === 'READING' ? 'READING' : 'VIDEO',
        lastPositionSeconds: Math.max(0, Math.floor(Number(item.lastPositionSeconds || 0))),
        durationSeconds: Math.max(0, Math.floor(Number(item.durationSeconds || 0))),
        isCompleted: Boolean(item.isCompleted),
        clientTimestamp: item.clientTimestamp || item.completedAt || new Date().toISOString()
      }));

    if (!UUID_REGEX.test(courseId) || syncItems.length === 0) {
      return null;
    }

    const body = {
      courseId,
      deviceId: String(payload.deviceId || getOrCreateDeviceId() || '').trim(),
      syncItems
    };

    // Endpoint chính trên EnrollmentController: POST /api/v1/progress/sync
    return await enrollmentClient.post('/api/v1/progress/sync', body);
  },

  /**
   * STT 8: Lấy danh sách khóa học và tiến độ cá nhân của học viên (Phân trang)
   * Method: GET /api/v1/me/enrollments
   * Path Var: Không có
   * Header: X-User-Id
   * Query Params: status, page, size, sort
   * Request Body (@Valid): Không có
   * HTTP Thành công: 200
   * RBAC: ROLE_STUDENT
   * Use Case: UC-STU-09
   *
   * @param {{ status?: 'ACTIVE' | 'COMPLETED' | 'ALL', page?: number, size?: number, sort?: string }} [params]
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

  /**
   * STT 9: Tra cứu và lấy liên kết tải Giấy chứng nhận hoàn thành theo UUID bất biến
   * Method: GET /api/v1/certificates/{certificateUuid}
   * Path Var: certificateUuid
   * Header: Không có
   * Query Params: Không có
   * Request Body (@Valid): Không có
   * HTTP Thành công: 200
   * RBAC: Public / Authenticated
   * Use Case: UC-STU-10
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

  /**
   * STT 10: Tải Giấy chứng nhận hoàn thành khóa học (PDF)
   * Method: GET /api/v1/certificates/{certificateUuid}/download
   * Path Var: certificateUuid
   * Header: Không có
   * Query Params: Không có
   * Request Body: Không có
   * HTTP Thành công: 302 (Redirect sang Presigned URL / Storage)
   *
   * @param {string} certificateUuid Mã định danh chứng chỉ
   */
  getCertificateDownloadUrl: (certificateUuid) => {
    const code = encodeURIComponent(certificateUuid);
    const baseUrl = import.meta.env.DEV
      ? ''
      : (import.meta.env.VITE_API_GATEWAY_URL || import.meta.env.VITE_ENROLLMENT_SERVICE_URL || 'http://localhost:8080');
    return `${baseUrl}/api/v1/certificates/${code}/download`;
  },

  downloadCertificate: async (certificateUuid) => {
    const code = encodeURIComponent(certificateUuid);
    const url = `/api/v1/certificates/${code}/download`;
    return await enrollmentClient.get(url, {
      responseType: 'blob'
    });
  },

  // =========================================================================
  // 2. Lesson Notes API (Ghi chú cá nhân theo từng bài học: VIDEO / READING)
  // =========================================================================

  /**
   * Lấy danh sách ghi chú cá nhân (lọc tùy chọn theo courseId, lessonId, lessonType)
   * GET /api/v1/me/notes
   * @param {{ courseId?: string, lessonId?: string, lessonType?: 'VIDEO' | 'READING' }} [params]
   */
  getMyNotes: (params = {}) => {
    const cleanParams = {};
    if (params.courseId) cleanParams.courseId = params.courseId;
    if (params.lessonId) cleanParams.lessonId = params.lessonId;
    if (params.lessonType) cleanParams.lessonType = String(params.lessonType).toUpperCase();
    return enrollmentClient.get('/api/v1/me/notes', { params: cleanParams });
  },

  /**
   * Tạo ghi chú mới cho bài học (VIDEO có timestampSeconds, READING truyền null)
   * POST /api/v1/me/notes
   */
  createNote: (payload) => {
    const normalizedType = String(payload?.lessonType || 'VIDEO').toUpperCase() === 'READING' ? 'READING' : 'VIDEO';
    const body = {
      courseId: payload.courseId,
      lessonId: payload.lessonId,
      lessonType: normalizedType,
      timestampSeconds: normalizedType === 'READING' ? null : Math.max(0, Math.floor(Number(payload?.timestampSeconds || 0))),
      content: String(payload?.content || '').trim(),
      courseTitle: payload?.courseTitle || undefined,
      lessonTitle: payload?.lessonTitle || undefined
    };
    return enrollmentClient.post('/api/v1/me/notes', body);
  },

  /**
   * Cập nhật nội dung ghi chú cá nhân
   * PUT /api/v1/me/notes/{noteId}
   */
  updateNote: (noteId, payload) => {
    const rawContent = typeof payload === 'string' ? payload : payload?.content;
    return enrollmentClient.put(`/api/v1/me/notes/${encodeURIComponent(noteId)}`, {
      content: String(rawContent || '').trim()
    });
  },

  /**
   * Xóa ghi chú cá nhân
   * DELETE /api/v1/me/notes/{noteId}
   */
  deleteNote: (noteId) => {
    return enrollmentClient.delete(`/api/v1/me/notes/${encodeURIComponent(noteId)}`);
  },

  // =========================================================================
  // Backward Compatibility Aliases (Tương thích mã nguồn cũ)
  // =========================================================================
  getEnrollmentById: (enrollmentId) => {
    return enrollmentClient.get(`/api/v1/me/enrollments/${enrollmentId}`);
  },

  updateLessonProgress: (courseId, lessonId, payload) => {
    return enrollmentService.sendPlaybackHeartbeat(lessonId, {
      currentPositionSeconds: payload?.watchedSeconds || payload?.currentPositionSeconds || 0,
      durationSeconds: payload?.durationSeconds || 0
    });
  },

  completeCourse: (courseId) => {
    return enrollmentService.enrollCourse(courseId);
  },

  verifyCertificate: (certificateUuid) => {
    return enrollmentService.getCertificateByUuid(certificateUuid);
  }
};

export default enrollmentService;
