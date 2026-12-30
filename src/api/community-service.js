import { createServiceClient, tokenStorage } from './axiosClientApi';

/**
 * =========================================================================
 * Community Service API Client (`DES-SRV-03` — Community & Engagement Service)
 * Khớp 100% tài liệu kiến trúc Spring Boot (controllers, dtos, services, docs)
 * của `community-service` (Java 21 LTS, Virtual Threads, RFC 7807 ProblemDetail).
 * Điểm Ingress duy nhất: LMS API Gateway (Cổng 8080)
 * =========================================================================
 */

const COMMUNITY_SERVICE_BASE_URL = import.meta.env.DEV
  ? ''
  : (import.meta.env.VITE_COMMUNITY_SERVICE_URL ||
     import.meta.env.VITE_API_GATEWAY_URL ||
     import.meta.env.VITE_API_BASE_URL ||
     'http://localhost:8080');

export const communityClient = createServiceClient(COMMUNITY_SERVICE_BASE_URL, {
  unwrapData: true,
  attachIdentityHeaders: true,
  enableAuthRefresh: true
});

/**
 * Helper: Trích xuất thông điệp lỗi chuẩn RFC 7807 ProblemDetail hoặc Axios Error
 */
export const extractProblemMessage = (error, fallback = 'Yêu cầu không thành công') => {
  if (!error) return fallback;
  const p = error.response?.data;
  if (p) {
    if (typeof p.detail === 'string' && p.detail.trim()) return p.detail;
    if (typeof p.title === 'string' && p.title.trim()) return p.title;
    if (typeof p.message === 'string' && p.message.trim()) return p.message;
    if (typeof p.error === 'string' && p.error.trim()) return p.error;
  }
  return error.message || fallback;
};

/**
 * Helper chuẩn hóa kết quả phân trang Spring Data Page<T>
 */
const normalizePage = (res, defaultSize = 10) => {
  const data = res?.data !== undefined ? res.data : res;
  if (Array.isArray(data)) {
    return {
      content: data,
      totalElements: data.length,
      totalPages: 1,
      page: 0,
      size: data.length,
      isLast: true,
      isEmpty: data.length === 0
    };
  }
  const content = Array.isArray(data?.content) ? data.content : [];
  return {
    content,
    totalElements: typeof data?.totalElements === 'number' ? data.totalElements : content.length,
    totalPages: typeof data?.totalPages === 'number' ? data.totalPages : (content.length > 0 ? 1 : 0),
    page: typeof data?.number === 'number' ? data.number : 0,
    size: typeof data?.size === 'number' ? data.size : defaultSize,
    isLast: Boolean(data?.last ?? true),
    isEmpty: Boolean(data?.empty ?? (content.length === 0))
  };
};

const communityService = {
  // =======================================================================
  // 1. Phân hệ Đánh giá & Chấm điểm Khóa học (Reviews & Ratings)
  // Khớp với CourseReviewController.java
  // =======================================================================

  /**
   * 1. POST /api/v1/courses/{courseId}/reviews
   * Đăng bài đánh giá mới (1..5 sao, nhận xét tối đa 2000 ký tự).
   * Vai trò: ROLE_STUDENT hoặc ROLE_ADMIN. Bắt buộc đã ghi danh ACTIVE và chưa đánh giá trước đó.
   * @param {string} courseId - UUID khóa học
   * @param {{ rating: number, comment?: string }} data
   * @returns {Promise<CreateReviewResponse>}
   */
  createReview: async (courseId, data = {}) => {
    const rating = Math.min(5, Math.max(1, Math.round(Number(data.rating || 5))));
    const payload = {
      rating,
      comment: (data.comment || data.content || '').trim()
    };
    try {
      const res = await communityClient.post(`/api/v1/courses/${courseId}/reviews`, payload);
      return res?.data !== undefined ? res.data : res;
    } catch (err) {
      console.warn(`[communityService] createReview(${courseId}) failed:`, extractProblemMessage(err));
      throw err;
    }
  },

  /**
   * 2. GET /api/v1/courses/{courseId}/reviews
   * Lấy danh sách đánh giá công khai (phân trang, lọc theo số sao, sắp xếp).
   * @param {string} courseId - UUID khóa học
   * @param {{ page?: number, size?: number, sort?: string, rating?: number }} [params]
   * @returns {Promise<{ content: Array, totalElements: number, totalPages: number, page: number, size: number }>}
   */
  getCourseReviews: async (courseId, params = {}) => {
    const queryParams = {
      page: params.page ?? 0,
      size: params.size ?? 10
    };
    if (params.sort) queryParams.sort = params.sort;
    if (params.rating && params.rating !== 'all') {
      queryParams.rating = Number(params.rating);
    }
    try {
      const res = await communityClient.get(`/api/v1/courses/${courseId}/reviews`, { params: queryParams });
      return normalizePage(res, queryParams.size);
    } catch (err) {
      console.warn(`[communityService] getCourseReviews(${courseId}) notice:`, extractProblemMessage(err));
      return { content: [], totalElements: 0, totalPages: 0, page: 0, size: queryParams.size, isLast: true, isEmpty: true };
    }
  },

  /**
   * 3. GET /api/v1/courses/{courseId}/reviews/summary
   * Lấy điểm trung bình, tổng số đánh giá và tỷ lệ phân bổ sao (1..5 sao).
   * @param {string} courseId - UUID khóa học
   * @returns {Promise<CourseReviewSummaryResponse>}
   */
  getCourseReviewsSummary: async (courseId) => {
    try {
      const res = await communityClient.get(`/api/v1/courses/${courseId}/reviews/summary`);
      return res?.data !== undefined ? res.data : res;
    } catch (err) {
      console.warn(`[communityService] getCourseReviewsSummary(${courseId}) notice:`, extractProblemMessage(err));
      return {
        courseId,
        averageRating: 5.0,
        totalReviews: 0,
        breakdown: { star5Count: 0, star4Count: 0, star3Count: 0, star2Count: 0, star1Count: 0 },
        breakdownPercent: { star5Percent: 0, star4Percent: 0, star3Percent: 0, star2Percent: 0, star1Percent: 0 }
      };
    }
  },

  /**
   * 4. GET /api/v1/courses/{courseId}/reviews/me
   * Lấy đánh giá của chính học viên đang đăng nhập. Trả về null nếu chưa đánh giá (404).
   * @param {string} courseId - UUID khóa học
   * @returns {Promise<CourseReviewResponse|null>}
   */
  getMyReview: async (courseId) => {
    try {
      const res = await communityClient.get(`/api/v1/courses/${courseId}/reviews/me`);
      return res?.data !== undefined ? res.data : res;
    } catch (err) {
      if (err?.response?.status === 404) {
        return null;
      }
      console.warn(`[communityService] getMyReview(${courseId}) notice:`, extractProblemMessage(err));
      return null;
    }
  },

  /**
   * 5. PUT /api/v1/courses/{courseId}/reviews/me
   * Cập nhật số sao hoặc nhận xét của chính mình.
   * @param {string} courseId - UUID khóa học
   * @param {{ rating: number, comment?: string }} data
   * @returns {Promise<CourseReviewResponse>}
   */
  updateMyReview: async (courseId, data = {}) => {
    const rating = Math.min(5, Math.max(1, Math.round(Number(data.rating || 5))));
    const payload = {
      rating,
      comment: (data.comment || data.content || '').trim()
    };
    try {
      const res = await communityClient.put(`/api/v1/courses/${courseId}/reviews/me`, payload);
      return res?.data !== undefined ? res.data : res;
    } catch (err) {
      console.warn(`[communityService] updateMyReview(${courseId}) failed:`, extractProblemMessage(err));
      throw err;
    }
  },

  /**
   * 6. DELETE /api/v1/courses/{courseId}/reviews/me
   * Xóa mềm đánh giá của chính mình.
   * @param {string} courseId - UUID khóa học
   * @returns {Promise<{ success: boolean, message: string }>}
   */
  deleteMyReview: async (courseId) => {
    try {
      const res = await communityClient.delete(`/api/v1/courses/${courseId}/reviews/me`);
      return res?.data !== undefined ? res.data : res;
    } catch (err) {
      console.warn(`[communityService] deleteMyReview(${courseId}) failed:`, extractProblemMessage(err));
      throw err;
    }
  },

  /**
   * 7. GET /internal/reviews/courses/{courseId}/breakdown
   * Endpoint nội bộ tổng hợp dữ liệu đánh giá phục vụ BFF / course-service.
   * @param {string} courseId
   */
  getInternalBreakdown: async (courseId) => {
    const res = await communityClient.get(`/internal/reviews/courses/${courseId}/breakdown`);
    return res?.data !== undefined ? res.data : res;
  },

  // =======================================================================
  // 2. Phân hệ Diễn Đàn Hỏi Đáp Theo Bài Học (Lesson Threaded Q&A)
  // Khớp với LessonQuestionController.java & QaAnswerController.java
  // =======================================================================

  /**
   * 8. POST /api/v1/lessons/{lessonId}/qa/threads
   * Tạo luồng câu hỏi thảo luận mới dưới bài học.
   * Invariant: Bắt buộc courseId, title không rỗng, videoTimestampSeconds >= 0.
   * @param {string} lessonId - UUID bài học
   * @param {{ courseId: string, title: string, content: string, videoTimestampSeconds?: number }} data
   * @returns {Promise<QuestionDetailResponse>}
   */
  createQaThread: async (lessonId, data = {}) => {
    const courseId = data.courseId;
    if (!courseId) {
      throw new Error('Course ID is required to create a question thread');
    }
    const payload = {
      courseId,
      title: (data.title || '').trim(),
      content: (data.content || data.body || '').trim(),
      videoTimestampSeconds: Math.max(0, Math.floor(Number(data.videoTimestampSeconds || 0)))
    };
    try {
      const res = await communityClient.post(`/api/v1/lessons/${lessonId}/qa/threads`, payload);
      return res?.data !== undefined ? res.data : res;
    } catch (err) {
      console.warn(`[communityService] createQaThread(${lessonId}) failed:`, extractProblemMessage(err));
      throw err;
    }
  },

  /**
   * 9. GET /api/v1/lessons/{lessonId}/qa/threads
   * Lấy danh sách câu hỏi thảo luận theo bài học (ưu tiên Pinned lên đầu).
   * @param {string} lessonId - UUID bài học
   * @param {{ page?: number, size?: number, isResolved?: boolean, keyword?: string }} [params]
   * @param {{ includeAnswers?: boolean }} [options] - Nếu true, tự động nạp cây câu trả lời cho các thread có answersCount > 0
   * @returns {Promise<{ content: Array, totalElements: number, totalPages: number, page: number, size: number }>}
   */
  getLessonQaThreads: async (lessonId, params = {}, options = {}) => {
    const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!UUID_REGEX.test(lessonId)) {
      return { content: [], totalElements: 0, totalPages: 0, page: 0, size: 10, isLast: true, isEmpty: true };
    }
    const queryParams = {
      page: params.page ?? 0,
      size: params.size ?? 20
    };
    if (params.isResolved !== undefined) queryParams.isResolved = params.isResolved;
    if (params.keyword) queryParams.keyword = params.keyword;

    try {
      const res = await communityClient.get(`/api/v1/lessons/${lessonId}/qa/threads`, { params: queryParams });
      const pageData = normalizePage(res, queryParams.size);

      // Nếu tùy chọn includeAnswers được bật và có threads có câu trả lời, nạp chi tiết song song
      if (options.includeAnswers && pageData.content.length > 0) {
        const enriched = await Promise.allSettled(
          pageData.content.map(async (t) => {
            if (t.answersCount && t.answersCount > 0 && !t.answers) {
              try {
                const detail = await communityService.getQaThreadById(t.id);
                return { ...t, ...detail };
              } catch {
                return t;
              }
            }
            return t;
          })
        );
        pageData.content = enriched.map((r, i) => (r.status === 'fulfilled' ? r.value : pageData.content[i]));
      }

      return pageData;
    } catch (err) {
      console.warn(`[communityService] getLessonQaThreads(${lessonId}) notice:`, extractProblemMessage(err));
      return { content: [], totalElements: 0, totalPages: 0, page: 0, size: queryParams.size, isLast: true, isEmpty: true };
    }
  },

  /**
   * 10. GET /api/v1/qa/threads/{threadId}
   * Xem chi tiết câu hỏi và toàn bộ cây câu trả lời phân cấp 2 tầng (root answers + replies).
   * @param {string} threadId - UUID luồng câu hỏi
   * @returns {Promise<QuestionDetailResponse>}
   */
  getQaThreadById: async (threadId) => {
    try {
      const res = await communityClient.get(`/api/v1/qa/threads/${threadId}`);
      return res?.data !== undefined ? res.data : res;
    } catch (err) {
      console.warn(`[communityService] getQaThreadById(${threadId}) failed:`, extractProblemMessage(err));
      throw err;
    }
  },

  /**
   * 11. PUT /api/v1/qa/threads/{threadId}
   * Chỉnh sửa tiêu đề hoặc nội dung câu hỏi (chỉ tác giả).
   * @param {string} threadId - UUID luồng câu hỏi
   * @param {{ title: string, content: string }} data
   * @returns {Promise<QuestionDetailResponse>}
   */
  updateQaThread: async (threadId, data = {}) => {
    const payload = {
      title: (data.title || '').trim(),
      content: (data.content || data.body || '').trim()
    };
    try {
      const res = await communityClient.put(`/api/v1/qa/threads/${threadId}`, payload);
      return res?.data !== undefined ? res.data : res;
    } catch (err) {
      console.warn(`[communityService] updateQaThread(${threadId}) failed:`, extractProblemMessage(err));
      throw err;
    }
  },

  /**
   * 12. DELETE /api/v1/qa/threads/{threadId}
   * Xóa câu hỏi (Tác giả hoặc Quản trị viên).
   * Nếu đã có câu trả lời, backend chuyển thành nội dung giữ mạch "[Bình luận này đã bị xóa bởi tác giả]".
   * @param {string} threadId - UUID luồng câu hỏi
   * @returns {Promise<{ message: string }>}
   */
  deleteQaThread: async (threadId) => {
    try {
      const res = await communityClient.delete(`/api/v1/qa/threads/${threadId}`);
      return res?.data !== undefined ? res.data : res;
    } catch (err) {
      console.warn(`[communityService] deleteQaThread(${threadId}) failed:`, extractProblemMessage(err));
      throw err;
    }
  },

  /**
   * 13. POST /api/v1/qa/threads/{threadId}/answers
   * Trả lời câu hỏi (câu trả lời gốc hoặc phản hồi lồng vào parentId, độ sâu tối đa 2).
   * @param {string} threadId - UUID luồng câu hỏi
   * @param {{ content: string, parentId?: string|null }} data
   * @returns {Promise<AnswerResponse>}
   */
  addQaAnswer: async (threadId, data = {}) => {
    const payload = {
      parentId: data.parentId || null,
      content: (data.content || data.body || '').trim()
    };
    try {
      const res = await communityClient.post(`/api/v1/qa/threads/${threadId}/answers`, payload);
      return res?.data !== undefined ? res.data : res;
    } catch (err) {
      console.warn(`[communityService] addQaAnswer(${threadId}) failed:`, extractProblemMessage(err));
      throw err;
    }
  },

  /**
   * 14. PUT /api/v1/qa/answers/{answerId}
   * Chỉnh sửa nội dung câu trả lời (chỉ tác giả).
   * @param {string} answerId - UUID câu trả lời
   * @param {{ content: string }} data
   * @returns {Promise<AnswerResponse>}
   */
  updateQaAnswer: async (answerId, data = {}) => {
    const payload = {
      content: (data.content || data.body || '').trim()
    };
    try {
      const res = await communityClient.put(`/api/v1/qa/answers/${answerId}`, payload);
      return res?.data !== undefined ? res.data : res;
    } catch (err) {
      console.warn(`[communityService] updateQaAnswer(${answerId}) failed:`, extractProblemMessage(err));
      throw err;
    }
  },

  /**
   * 15. DELETE /api/v1/qa/answers/{answerId}
   * Xóa câu trả lời (Tác giả hoặc Quản trị viên).
   * @param {string} answerId - UUID câu trả lời
   * @returns {Promise<{ message: string }>}
   */
  deleteQaAnswer: async (answerId) => {
    try {
      const res = await communityClient.delete(`/api/v1/qa/answers/${answerId}`);
      return res?.data !== undefined ? res.data : res;
    } catch (err) {
      console.warn(`[communityService] deleteQaAnswer(${answerId}) failed:`, extractProblemMessage(err));
      throw err;
    }
  },

  /**
   * 16. PATCH /api/v1/instructor/qa/threads/{threadId}/pin
   * Giảng viên hoặc Admin ghim / bỏ ghim câu hỏi.
   * @param {string} threadId - UUID luồng câu hỏi
   * @param {{ isPinned: boolean }} payload
   * @returns {Promise<QuestionDetailResponse>}
   */
  pinQaThread: async (threadId, payload = { isPinned: true }) => {
    try {
      const res = await communityClient.patch(`/api/v1/instructor/qa/threads/${threadId}/pin`, {
        isPinned: Boolean(payload.isPinned)
      });
      return res?.data !== undefined ? res.data : res;
    } catch (err) {
      console.warn(`[communityService] pinQaThread(${threadId}) failed:`, extractProblemMessage(err));
      throw err;
    }
  },

  /**
   * 17. PATCH /api/v1/qa/threads/{threadId}/resolve
   * Tác giả, Giảng viên hoặc Admin đánh dấu đã giải quyết hoặc mở lại câu hỏi.
   * @param {string} threadId - UUID luồng câu hỏi
   * @param {{ isResolved: boolean }} payload
   * @returns {Promise<QuestionDetailResponse>}
   */
  resolveQaThread: async (threadId, payload = { isResolved: true }) => {
    try {
      const res = await communityClient.patch(`/api/v1/qa/threads/${threadId}/resolve`, {
        isResolved: Boolean(payload.isResolved)
      });
      return res?.data !== undefined ? res.data : res;
    } catch (err) {
      console.warn(`[communityService] resolveQaThread(${threadId}) failed:`, extractProblemMessage(err));
      throw err;
    }
  },

  // =======================================================================
  // 3. Phân hệ Bản Tin Thông Báo Khóa Học (Course Announcements)
  // Khớp với AnnouncementController.java
  // =======================================================================

  /**
   * 18. POST /api/v1/instructor/courses/{courseId}/announcements
   * Giảng viên hoặc Admin phát bản tin thông báo mới cho khóa học.
   * @param {string} courseId - UUID khóa học
   * @param {{ title: string, content: string }} data
   * @returns {Promise<AnnouncementResponse>}
   */
  createAnnouncement: async (courseId, data = {}) => {
    const payload = {
      title: (data.title || '').trim(),
      content: (data.content || '').trim()
    };
    try {
      const res = await communityClient.post(`/api/v1/instructor/courses/${courseId}/announcements`, payload);
      return res?.data !== undefined ? res.data : res;
    } catch (err) {
      console.warn(`[communityService] createAnnouncement(${courseId}) failed:`, extractProblemMessage(err));
      throw err;
    }
  },

  /**
   * 19. GET /api/v1/courses/{courseId}/announcements
   * Lấy danh sách bản tin thông báo của khóa học (mới nhất lên đầu).
   * @param {string} courseId - UUID khóa học
   * @param {{ page?: number, size?: number }} [params]
   * @returns {Promise<{ content: Array, totalElements: number, totalPages: number, page: number, size: number }>}
   */
  getCourseAnnouncements: async (courseId, params = {}) => {
    const queryParams = {
      page: params.page ?? 0,
      size: params.size ?? 10
    };
    try {
      const res = await communityClient.get(`/api/v1/courses/${courseId}/announcements`, { params: queryParams });
      return normalizePage(res, queryParams.size);
    } catch (err) {
      console.warn(`[communityService] getCourseAnnouncements(${courseId}) notice:`, extractProblemMessage(err));
      return { content: [], totalElements: 0, totalPages: 0, page: 0, size: queryParams.size, isLast: true, isEmpty: true };
    }
  },

  /**
   * 20. GET /api/v1/courses/{courseId}/announcements/{id}
   * Xem chi tiết một bản tin thông báo theo ID.
   * @param {string} courseId - UUID khóa học
   * @param {string} announcementId - UUID bản tin
   * @returns {Promise<AnnouncementResponse>}
   */
  getAnnouncementById: async (courseId, announcementId) => {
    try {
      const res = await communityClient.get(`/api/v1/courses/${courseId}/announcements/${announcementId}`);
      return res?.data !== undefined ? res.data : res;
    } catch (err) {
      console.warn(`[communityService] getAnnouncementById(${announcementId}) failed:`, extractProblemMessage(err));
      throw err;
    }
  },

  /**
   * 21. PUT /api/v1/instructor/courses/{courseId}/announcements/{id}
   * Chỉnh sửa tiêu đề hoặc nội dung bản tin thông báo (Giảng viên / Admin).
   * @param {string} courseId - UUID khóa học
   * @param {string} announcementId - UUID bản tin
   * @param {{ title: string, content: string }} data
   * @returns {Promise<AnnouncementResponse>}
   */
  updateAnnouncement: async (courseId, announcementId, data = {}) => {
    const payload = {
      title: (data.title || '').trim(),
      content: (data.content || '').trim()
    };
    try {
      const res = await communityClient.put(
        `/api/v1/instructor/courses/${courseId}/announcements/${announcementId}`,
        payload
      );
      return res?.data !== undefined ? res.data : res;
    } catch (err) {
      console.warn(`[communityService] updateAnnouncement(${announcementId}) failed:`, extractProblemMessage(err));
      throw err;
    }
  },

  /**
   * 22. DELETE /api/v1/instructor/courses/{courseId}/announcements/{id}
   * Xóa mềm bản tin thông báo (Giảng viên / Admin).
   * @param {string} courseId - UUID khóa học
   * @param {string} announcementId - UUID bản tin
   * @returns {Promise<{ message: string }>}
   */
  deleteAnnouncement: async (courseId, announcementId) => {
    try {
      const res = await communityClient.delete(
        `/api/v1/instructor/courses/${courseId}/announcements/${announcementId}`
      );
      return res?.data !== undefined ? res.data : res;
    } catch (err) {
      console.warn(`[communityService] deleteAnnouncement(${announcementId}) failed:`, extractProblemMessage(err));
      throw err;
    }
  },

  // =======================================================================
  // 4. Ping & Sức Khỏe Dịch Vụ
  // Khớp với PingController.java
  // =======================================================================

  /**
   * GET /api/v1/community/ping
   * Kiểm tra tình trạng kết nối CSDL PostgreSQL & Feign tới course-service
   */
  ping: async () => {
    return communityClient.get('/api/v1/community/ping');
  },

  // =======================================================================
  // 5. Trình Tổng Hợp & Tương Thích Giao Diện (Aggregators & Compatibility)
  // =======================================================================

  /**
   * Lấy toàn bộ danh sách thảo luận Q&A trong toàn bộ khóa học dành cho Giảng Viên Studio.
   * Tự động duyệt qua danh sách các bài giảng (lessons) hoặc chapters của khóa học,
   * gọi song song GET /api/v1/lessons/{lessonId}/qa/threads và nạp kèm cây câu trả lời.
   * @param {string} courseId - UUID khóa học
   * @param {{ modules?: Array, lessonIds?: Array }} [options]
   * @returns {Promise<Array>} Danh sách threads kèm replies đã sắp xếp ghim lên đầu
   */
  getCourseDiscussions: async (courseId, options = {}) => {
    const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    let lessonList = [];

    if (Array.isArray(options.lessonIds) && options.lessonIds.length > 0) {
      lessonList = options.lessonIds.map((id) => ({ id, title: 'Bài giảng' }));
    } else if (Array.isArray(options.modules)) {
      for (const mod of options.modules) {
        for (const les of (mod.lessons || [])) {
          const lId = les.lessonId || les.id;
          if (lId && UUID_REGEX.test(lId)) {
            lessonList.push({ id: lId, title: les.title || 'Bài giảng' });
          }
        }
      }
    }

    if (lessonList.length === 0) {
      return [];
    }

    try {
      const results = await Promise.allSettled(
        lessonList.map(async (les) => {
          const res = await communityService.getLessonQaThreads(les.id, { size: 50 }, { includeAnswers: true });
          return (res.content || []).map((t) => ({
            ...t,
            lessonId: les.id,
            lessonTitle: les.title
          }));
        })
      );

      const allThreads = [];
      results.forEach((r) => {
        if (r.status === 'fulfilled' && Array.isArray(r.value)) {
          allThreads.push(...r.value);
        }
      });

      // Sắp xếp: Đã ghim (isPinned) lên đầu, tiếp theo là thời gian tạo giảm dần
      allThreads.sort((a, b) => {
        const aPinned = Boolean(a.isPinned ?? a.pinned);
        const bPinned = Boolean(b.isPinned ?? b.pinned);
        if (aPinned !== bPinned) {
          return aPinned ? -1 : 1;
        }
        return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      });

      return allThreads;
    } catch (err) {
      console.warn(`[communityService] getCourseDiscussions(${courseId}) notice:`, extractProblemMessage(err));
      return [];
    }
  },

  /**
   * Tương thích ngược: Lấy chi tiết thảo luận
   */
  getDiscussionById: (discussionId) => communityService.getQaThreadById(discussionId),

  /**
   * Tương thích ngược: Thêm phản hồi
   */
  addReply: (discussionId, data) => communityService.addQaAnswer(discussionId, data),

  /**
   * Tương thích ngược: Xóa thảo luận
   */
  deleteDiscussion: (discussionId) => communityService.deleteQaThread(discussionId),

  /**
   * Tương thích ngược: Cập nhật thảo luận
   */
  updateDiscussion: (discussionId, data) => communityService.updateQaThread(discussionId, data),

  /**
   * Tương thích ngược: Đổi trạng thái ghim/giải quyết
   */
  updateDiscussionStatus: (discussionId, payload = {}) => {
    if (payload?.isPinned !== undefined) {
      return communityService.pinQaThread(discussionId, { isPinned: payload.isPinned });
    }
    if (payload?.isResolved !== undefined) {
      return communityService.resolveQaThread(discussionId, { isResolved: payload.isResolved });
    }
    return Promise.resolve(null);
  }
};

export default communityService;
