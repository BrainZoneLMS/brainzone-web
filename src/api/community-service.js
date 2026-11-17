import { createServiceClient } from './axiosClientApi';

/**
 * =========================================================================
 * Community Service API (Port mặc định 8085)
 * Quản lý diễn đàn thảo luận Q&A theo bài giảng, bình luận, upvote và tương tác
 *
 * Trong Dev: Proxy qua Vite cùng origin (/api/v1/community)
 * Trong Prod: Trỏ trực tiếp về VITE_COMMUNITY_SERVICE_URL
 * =========================================================================
 */

const COMMUNITY_SERVICE_BASE_URL = import.meta.env.DEV
  ? ''
  : (import.meta.env.VITE_COMMUNITY_SERVICE_URL || 'http://localhost:8085');

export const communityClient = createServiceClient(COMMUNITY_SERVICE_BASE_URL, {
  unwrapData: true,
  attachIdentityHeaders: true,
  enableAuthRefresh: true
});

const communityService = {
  /**
   * Lấy danh sách thảo luận theo bài giảng
   * @param {string | number} lessonId
   * @param {{ filter?: 'all' | 'mine' | 'resolved' | 'unresolved', page?: number, size?: number }} [params]
   */
  getDiscussions: (lessonId, params = {}) => {
    return communityClient.get(`/api/v1/community/lessons/${lessonId}/discussions`, { params });
  },

  /**
   * Lấy danh sách thảo luận theo toàn bộ khóa học
   * @param {string | number} courseId
   * @param {{ filter?: string, page?: number, size?: number }} [params]
   */
  getCourseDiscussions: (courseId, params = {}) => {
    return communityClient.get(`/api/v1/community/courses/${courseId}/discussions`, { params });
  },

  /**
   * Lấy chi tiết một luồng thảo luận
   * @param {string | number} discussionId
   */
  getDiscussionById: (discussionId) => {
    return communityClient.get(`/api/v1/community/discussions/${discussionId}`);
  },

  /**
   * Đặt câu hỏi / Tạo chủ đề thảo luận mới
   * @param {{
   *   lessonId?: string | number,
   *   courseId?: string | number,
   *   title: string,
   *   body: string,
   *   timestamp?: string
   * }} data
   */
  createDiscussion: (data) => {
    return communityClient.post('/api/v1/community/discussions', data);
  },

  /**
   * Cập nhật nội dung câu hỏi
   * @param {string | number} discussionId
   * @param {{ title?: string, body?: string }} data
   */
  updateDiscussion: (discussionId, data) => {
    return communityClient.put(`/api/v1/community/discussions/${discussionId}`, data);
  },

  /**
   * Xóa câu hỏi thảo luận
   * @param {string | number} discussionId
   */
  deleteDiscussion: (discussionId) => {
    return communityClient.delete(`/api/v1/community/discussions/${discussionId}`);
  },

  /**
   * Gửi phản hồi / Trả lời thảo luận
   * @param {string | number} discussionId
   * @param {{ body: string }} data
   */
  addReply: (discussionId, data) => {
    return communityClient.post(`/api/v1/community/discussions/${discussionId}/replies`, data);
  },

  /**
   * Upvote hoặc hủy upvote chủ đề thảo luận
   * @param {string | number} discussionId
   */
  upvoteDiscussion: (discussionId) => {
    return communityClient.post(`/api/v1/community/discussions/${discussionId}/upvote`);
  },

  /**
   * Upvote câu trả lời
   * @param {string | number} discussionId
   * @param {string | number} replyId
   */
  upvoteReply: (discussionId, replyId) => {
    return communityClient.post(
      `/api/v1/community/discussions/${discussionId}/replies/${replyId}/upvote`
    );
  },

  /**
   * Đánh dấu thảo luận đã được giải quyết hoặc gỡ ghim
   * @param {string | number} discussionId
   * @param {{ isResolved?: boolean, isPinned?: boolean }} payload
   */
  updateDiscussionStatus: (discussionId, payload) => {
    return communityClient.patch(`/api/v1/community/discussions/${discussionId}/status`, payload);
  }
};

export default communityService;
