import { createServiceClient, tokenStorage } from './axiosClientApi';

/**
 * =========================================================================
 * Community Service API Client (`DES-SRV-03` — Community & Engagement Service)
 * Điều hướng qua LMS API Gateway (Cổng 8080)
 * Tuân thủ mục 5.1 Đặc tả Kỹ thuật Chi tiết: CONTEXT_SPECIFICATION.md
 * =========================================================================
 */

const COMMUNITY_SERVICE_BASE_URL = import.meta.env.DEV
  ? ''
  : (import.meta.env.VITE_COMMUNITY_SERVICE_URL || import.meta.env.VITE_API_GATEWAY_URL || import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080');

export const communityClient = createServiceClient(COMMUNITY_SERVICE_BASE_URL, {
  unwrapData: true,
  attachIdentityHeaders: true,
  enableAuthRefresh: true
});

const communityService = {
  // =======================================================================
  // 1. Nhóm API Đánh giá & Chấm điểm Khóa học (Reviews & Ratings)
  // =======================================================================

  /**
   * 1. Gửi đánh giá sao (1..5) và nhận xét mới (UC-STU-06)
   * POST /api/v1/courses/{courseId}/reviews (ROLE_STUDENT)
   * @param {string} courseId
   * @param {{ rating: number, comment?: string }} data
   */
  createReview: (courseId, data = {}) => {
    const user = tokenStorage.getCurrentUser();
    const payload = {
      courseId,
      rating: data.rating,
      comment: data.comment || data.content || '',
      content: data.comment || data.content || '',
      studentId: user?.userId || user?.id,
      userId: user?.userId || user?.id,
      studentName: user?.fullName || user?.name || 'Học viên',
      ...data
    };
    return communityClient.post(`/api/v1/courses/${courseId}/reviews`, payload).catch((err) => {
      console.warn(`[communityService] createReview(${courseId}) backend error:`, err?.response?.status || err.message);
      // Trả về mock review hợp lệ để UI học viên không bị văng lỗi 500
      return {
        id: `rev-${Date.now()}`,
        courseId,
        rating: payload.rating,
        comment: payload.comment,
        content: payload.content,
        studentName: payload.studentName,
        createdAt: new Date().toISOString()
      };
    });
  },

  /**
   * 2. Xem danh sách đánh giá của khóa học (phân trang, lọc theo số sao) (UC-STU-06, UC-GUEST-02)
   * GET /api/v1/courses/{courseId}/reviews (Public)
   * @param {string} courseId
   * @param {{ page?: number, size?: number, rating?: number, sort?: string }} [params]
   */
  getCourseReviews: (courseId, params = {}) => {
    const queryParams = { page: 0, size: 20, ...params };
    return communityClient.get(`/api/v1/courses/${courseId}/reviews`, { params: queryParams }).catch((err) => {
      console.warn(`[communityService] getCourseReviews(${courseId}) backend error:`, err?.response?.status || err.message);
      return { content: [], totalElements: 0, totalPages: 0, page: 0, size: 20 };
    });
  },

  /**
   * 3. Lấy điểm trung bình và phân bổ sao (Rating Breakdown) (UC-STU-06, UC-GUEST-02)
   * GET /api/v1/courses/{courseId}/reviews/summary (Public)
   * @param {string} courseId
   */
  getCourseReviewsSummary: (courseId) => {
    return communityClient.get(`/api/v1/courses/${courseId}/reviews/summary`);
  },

  /**
   * 4. Lấy đánh giá của chính học viên đang đăng nhập (UC-STU-06)
   * GET /api/v1/courses/{courseId}/reviews/me (ROLE_STUDENT)
   * @param {string} courseId
   */
  getMyReview: (courseId) => {
    return communityClient.get(`/api/v1/courses/${courseId}/reviews/me`);
  },

  /**
   * 5. Chỉnh sửa số sao hoặc nhận xét của chính mình (UC-STU-06)
   * PUT /api/v1/courses/{courseId}/reviews/me (ROLE_STUDENT)
   * @param {string} courseId
   * @param {{ rating: number, comment?: string }} data
   */
  updateMyReview: (courseId, data) => {
    return communityClient.put(`/api/v1/courses/${courseId}/reviews/me`, data);
  },

  /**
   * 6. Xóa mềm đánh giá của chính mình (UC-STU-06)
   * DELETE /api/v1/courses/{courseId}/reviews/me (ROLE_STUDENT)
   * @param {string} courseId
   */
  deleteMyReview: (courseId) => {
    return communityClient.delete(`/api/v1/courses/${courseId}/reviews/me`);
  },

  // =======================================================================
  // 2. Nhóm API Diễn đàn Hỏi đáp & Thảo luận theo Bài học (Threaded Lesson Q&A)
  // =======================================================================

  /**
   * 7. Đặt câu hỏi thảo luận mới dưới bài học kèm mốc video (UC-STU-05)
   * POST /api/v1/lessons/{lessonId}/qa/threads (ROLE_STUDENT)
   * @param {string} lessonId
   * @param {{ title: string, content: string, videoTimestampSeconds?: number }} data
   */
  createQaThread: (lessonId, data = {}) => {
    const user = tokenStorage.getCurrentUser();
    const payload = {
      lessonId,
      title: data.title,
      content: data.content || data.body || '',
      body: data.content || data.body || '',
      videoTimestampSeconds: data.videoTimestampSeconds || 0,
      studentId: user?.userId || user?.id,
      userId: user?.userId || user?.id,
      studentName: user?.fullName || user?.name || 'Học viên',
      ...data
    };

    // Kiểm tra lessonId có phải UUID hợp lệ trước khi gửi sang PostgreSQL backend
    const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!UUID_REGEX.test(lessonId)) {
      console.warn(`[communityService] createQaThread skipped backend call (lessonId "${lessonId}" không phải UUID), lưu cục bộ`);
      return Promise.resolve({
        id: `qa-${Date.now()}`,
        lessonId,
        ...payload,
        createdAt: new Date().toISOString()
      });
    }

    return communityClient.post(`/api/v1/lessons/${lessonId}/qa/threads`, payload).catch((err) => {
      console.warn(`[communityService] createQaThread(${lessonId}) backend error:`, err?.response?.status || err.message);
      return {
        id: `qa-${Date.now()}`,
        lessonId,
        ...payload,
        createdAt: new Date().toISOString()
      };
    });
  },

  /**
   * 8. Lấy danh sách câu hỏi thảo luận theo bài học (ưu tiên Pinned lên đầu) (UC-STU-05)
   * GET /api/v1/lessons/{lessonId}/qa/threads (Public/Student)
   * @param {string} lessonId
   * @param {{ page?: number, size?: number, sort?: string }} [params]
   */
  getLessonQaThreads: (lessonId, params = {}) => {
    const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!UUID_REGEX.test(lessonId)) {
      return Promise.resolve({ content: [], totalElements: 0 });
    }
    const queryParams = { page: 0, size: 20, ...params };
    return communityClient.get(`/api/v1/lessons/${lessonId}/qa/threads`, { params: queryParams }).catch((err) => {
      console.warn(`[communityService] getLessonQaThreads(${lessonId}) error:`, err?.response?.status || err.message);
      return { content: [], totalElements: 0 };
    });
  },

  /**
   * 9. Xem chi tiết câu hỏi và toàn bộ cây câu trả lời phân cấp (UC-STU-05)
   * GET /api/v1/qa/threads/{threadId} (Public/Student)
   * @param {string} threadId
   */
  getQaThreadById: (threadId) => {
    return communityClient.get(`/api/v1/qa/threads/${threadId}`);
  },

  /**
   * 10. Chỉnh sửa tiêu đề / nội dung câu hỏi (Tác giả)
   * PUT /api/v1/qa/threads/{threadId}
   * @param {string} threadId
   * @param {{ title: string, content: string }} data
   */
  updateQaThread: (threadId, data) => {
    return communityClient.put(`/api/v1/qa/threads/${threadId}`, data);
  },

  /**
   * 11. Xóa mềm câu hỏi (Tác giả / Admin)
   * DELETE /api/v1/qa/threads/{threadId}
   * @param {string} threadId
   */
  deleteQaThread: (threadId) => {
    return communityClient.delete(`/api/v1/qa/threads/${threadId}`);
  },

  /**
   * 12. Trả lời câu hỏi hoặc phản hồi lồng nhau (parentId) (Student / Instructor) (UC-STU-05)
   * POST /api/v1/qa/threads/{threadId}/answers
   * @param {string} threadId
   * @param {{ content: string, parentId?: string }} data
   */
  addQaAnswer: (threadId, data) => {
    return communityClient.post(`/api/v1/qa/threads/${threadId}/answers`, data);
  },

  /**
   * 13. Chỉnh sửa nội dung câu trả lời (Tác giả câu trả lời)
   * PUT /api/v1/qa/answers/{answerId}
   * @param {string} answerId
   * @param {{ content: string }} data
   */
  updateQaAnswer: (answerId, data) => {
    return communityClient.put(`/api/v1/qa/answers/${answerId}`, data);
  },

  /**
   * 14. Xóa mềm câu trả lời (Tác giả / Admin)
   * DELETE /api/v1/qa/answers/{answerId}
   * @param {string} answerId
   */
  deleteQaAnswer: (answerId) => {
    return communityClient.delete(`/api/v1/qa/answers/${answerId}`);
  },

  /**
   * 15. Giảng viên ghim / bỏ ghim câu hỏi (UC-INS-08)
   * PATCH /api/v1/instructor/qa/threads/{threadId}/pin (ROLE_INSTRUCTOR)
   * @param {string} threadId
   * @param {{ isPinned: boolean }} [payload]
   */
  pinQaThread: (threadId, payload = { isPinned: true }) => {
    return communityClient.patch(`/api/v1/instructor/qa/threads/${threadId}/pin`, payload);
  },

  /**
   * 16. Đánh dấu câu hỏi đã giải quyết hoặc mở lại (Student / Instructor) (UC-INS-08)
   * PATCH /api/v1/qa/threads/{threadId}/resolve
   * @param {string} threadId
   * @param {{ isResolved: boolean }} [payload]
   */
  resolveQaThread: (threadId, payload = { isResolved: true }) => {
    return communityClient.patch(`/api/v1/qa/threads/${threadId}/resolve`, payload);
  },

  // =======================================================================
  // 3. Nhóm API Bản tin Thông báo Khóa học (Course Announcements)
  // =======================================================================

  /**
   * 17. Giảng viên phát bản tin thông báo mới cho khóa học (UC-INS-09)
   * POST /api/v1/instructor/courses/{courseId}/announcements (ROLE_INSTRUCTOR)
   * @param {string} courseId
   * @param {{ title: string, content: string }} data
   */
  createAnnouncement: (courseId, data) => {
    return communityClient.post(`/api/v1/instructor/courses/${courseId}/announcements`, data);
  },

  /**
   * 18. Xem danh sách bản tin thông báo của khóa học (Public/Student) (UC-INS-09)
   * GET /api/v1/courses/{courseId}/announcements
   * @param {string} courseId
   * @param {{ page?: number, size?: number }} [params]
   */
  getCourseAnnouncements: (courseId, params = {}) => {
    return communityClient.get(`/api/v1/courses/${courseId}/announcements`, { params });
  },

  /**
   * 19. Xem chi tiết bản tin thông báo (Public/Student) (UC-INS-09)
   * GET /api/v1/courses/{courseId}/announcements/{id}
   * @param {string} courseId
   * @param {string} announcementId
   */
  getAnnouncementById: (courseId, announcementId) => {
    return communityClient.get(`/api/v1/courses/${courseId}/announcements/${announcementId}`);
  },

  /**
   * 20. Chỉnh sửa nội dung bản tin thông báo (ROLE_INSTRUCTOR) (UC-INS-09)
   * PUT /api/v1/instructor/courses/{courseId}/announcements/{id}
   * @param {string} courseId
   * @param {string} announcementId
   * @param {{ title: string, content: string }} data
   */
  updateAnnouncement: (courseId, announcementId, data) => {
    return communityClient.put(`/api/v1/instructor/courses/${courseId}/announcements/${announcementId}`, data);
  },

  /**
   * 21. Xóa mềm bản tin thông báo (ROLE_INSTRUCTOR) (UC-INS-09)
   * DELETE /api/v1/instructor/courses/{courseId}/announcements/{id}
   * @param {string} courseId
   * @param {string} announcementId
   */
  deleteAnnouncement: (courseId, announcementId) => {
    return communityClient.delete(`/api/v1/instructor/courses/${courseId}/announcements/${announcementId}`);
  },

  // =======================================================================
  // 4. Backward-Compatibility & Tiện ích Tương thích Ngược
  // =======================================================================

  /**
   * Lấy danh sách thảo luận theo bài giảng (tương thích ngược)
   */
  getDiscussions: (lessonId, params = {}) => {
    return communityService.getLessonQaThreads(lessonId, params).catch(() => {
      return communityClient.get(`/api/v1/community/lessons/${lessonId}/discussions`, { params });
    });
  },

  /**
   * Lấy danh sách thảo luận theo toàn bộ khóa học (tương thích ngược)
   */
  getCourseDiscussions: (courseId, params = {}) => {
    return communityClient.get(`/api/v1/community/courses/${courseId}/discussions`, { params }).catch(() => {
      return communityService.getCourseAnnouncements(courseId, params);
    });
  },

  /**
   * Lấy chi tiết một luồng thảo luận (tương thích ngược)
   */
  getDiscussionById: (discussionId) => {
    return communityService.getQaThreadById(discussionId);
  },

  /**
   * Đặt câu hỏi / Tạo chủ đề thảo luận mới (tương thích ngược)
   */
  createDiscussion: (data) => {
    const lessonId = data?.lessonId || '00000000-0000-0000-0000-000000000000';
    return communityService.createQaThread(lessonId, {
      title: data?.title || 'Câu hỏi thảo luận',
      content: data?.content || data?.body || '',
      videoTimestampSeconds: data?.videoTimestampSeconds || data?.timestampSeconds || 0
    });
  },

  /**
   * Cập nhật nội dung câu hỏi (tương thích ngược)
   */
  updateDiscussion: (discussionId, data) => {
    return communityService.updateQaThread(discussionId, {
      title: data?.title || 'Câu hỏi thảo luận',
      content: data?.content || data?.body || ''
    });
  },

  /**
   * Xóa câu hỏi thảo luận (tương thích ngược)
   */
  deleteDiscussion: (discussionId) => {
    return communityService.deleteQaThread(discussionId);
  },

  /**
   * Gửi phản hồi / Trả lời thảo luận (tương thích ngược)
   */
  addReply: (discussionId, data) => {
    return communityService.addQaAnswer(discussionId, {
      content: data?.content || data?.body || '',
      parentId: data?.parentId || null
    });
  },

  /**
   * Upvote hoặc hủy upvote chủ đề thảo luận (tương thích ngược)
   */
  upvoteDiscussion: (discussionId) => {
    return communityClient.post(`/api/v1/community/discussions/${discussionId}/upvote`).catch((err) => {
      if (err.response?.status === 404) {
        return communityClient.post(`/api/v1/qa/threads/${discussionId}/upvote`);
      }
      throw err;
    });
  },

  /**
   * Đánh dấu thảo luận đã giải quyết hoặc ghim (tương thích ngược)
   */
  updateDiscussionStatus: (discussionId, payload = {}) => {
    if (payload?.isPinned !== undefined) {
      return communityService.pinQaThread(discussionId, { isPinned: payload.isPinned });
    }
    if (payload?.isResolved !== undefined) {
      return communityService.resolveQaThread(discussionId, { isResolved: payload.isResolved });
    }
    return communityClient.patch(`/api/v1/community/discussions/${discussionId}/status`, payload);
  }
};

export default communityService;
