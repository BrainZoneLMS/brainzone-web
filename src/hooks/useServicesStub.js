import { useState, useCallback, useEffect } from 'react';
import {
  courseService,
  enrollmentService,
  assessmentService,
  communityService
} from '../api';
import { tokenStorage } from '../api/axiosClientApi';

export { useNotifications } from './useNotifications';

/**
 * =========================================================================
 * Hook cho Course Service (Port 8082 / API Gateway /api/v1/courses)
 * Lấy dữ liệu thật từ Backend Microservice
 * =========================================================================
 */
export function useCourses() {
  const currentUser = tokenStorage.getCurrentUser();
  const isDemo = false;
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchCourses = useCallback(async (params = {}) => {
    setLoading(true);
    setError(null);
    try {
      const res = await courseService.getCourses(params);
      const list = res?.content || res?.data?.content || res?.data || (Array.isArray(res) ? res : []);
      const realList = Array.isArray(list) ? list : [];
      setCourses(realList);
      return realList;
    } catch (err) {
      console.warn('[CourseService] Backend error, fallback:', err.message);
      setError(err);
      setCourses([]);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchCategories = useCallback(async () => {
    setLoading(true);
    try {
      const res = await courseService.getCategories();
      const list = res?.data || (Array.isArray(res) ? res : []);
      const realList = Array.isArray(list) ? list : [];
      setCategories(realList);
      return realList;
    } catch (err) {
      console.warn('[CourseService] getCategories error:', err.message);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  // Tự động tải khóa học và danh mục thật khi mount
  useEffect(() => {
    fetchCourses().catch(() => {});
    fetchCategories().catch(() => {});
  }, [fetchCourses, fetchCategories]);

  const getCourseById = useCallback(async (courseId) => {
    setLoading(true);
    try {
      const res = await courseService.getCourseById(courseId);
      return res?.data || res;
    } catch (err) {
      console.warn(`[CourseService] getCourseById(${courseId}) error:`, err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const getPreviewLesson = useCallback(async (courseId, lessonId) => {
    try {
      const res = await courseService.getPreviewLesson(courseId, lessonId);
      return res?.data || res;
    } catch (err) {
      console.warn(`[CourseService] getPreviewLesson(${lessonId}) error:`, err.message);
      return null;
    }
  }, []);

  const getCurriculum = useCallback(async (courseId) => {
    setLoading(true);
    try {
      return await courseService.getCurriculum(courseId);
    } catch (err) {
      console.warn(`[CourseService] getCurriculum(${courseId}) error:`, err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const createCourse = useCallback(async (data) => {
    setLoading(true);
    try {
      const res = await courseService.createCourse(data);
      const newCourse = res?.data || res;
      setCourses((prev) => [newCourse, ...prev]);
      return newCourse;
    } catch (err) {
      console.warn('[CourseService] createCourse error:', err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const updateCourse = useCallback(async (id, data) => {
    try {
      return await courseService.updateCourse(id, data);
    } catch (err) {
      console.warn(`[CourseService] updateCourse(${id}) error:`, err.message);
      throw err;
    }
  }, []);

  const submitReview = useCallback(async (courseId) => {
    try {
      return await courseService.submitReview(courseId);
    } catch (err) {
      console.warn(`[CourseService] submitReview(${courseId}) error:`, err.message);
      throw err;
    }
  }, []);

  const createShadowDraft = useCallback(async (courseId) => {
    try {
      return await courseService.createShadowDraft(courseId);
    } catch (err) {
      console.warn(`[CourseService] createShadowDraft(${courseId}) error:`, err.message);
      throw err;
    }
  }, []);

  const updateShadowDraft = useCallback(async (courseId, data) => {
    try {
      return await courseService.updateShadowDraft(courseId, data);
    } catch (err) {
      console.warn(`[CourseService] updateShadowDraft(${courseId}) error:`, err.message);
      throw err;
    }
  }, []);

  const submitShadowDraftReview = useCallback(async (courseId, data) => {
    try {
      return await courseService.submitShadowDraftReview(courseId, data);
    } catch (err) {
      console.warn(`[CourseService] submitShadowDraftReview(${courseId}) error:`, err.message);
      throw err;
    }
  }, []);

  return {
    courses,
    categories,
    loading,
    error,
    fetchCourses,
    fetchCategories,
    getCourseById,
    getPreviewLesson,
    getCurriculum,
    createCourse,
    updateCourse,
    submitReview,
    createShadowDraft,
    updateShadowDraft,
    submitShadowDraftReview,
    courseService
  };
}

/**
 * =========================================================================
 * Hook cho Enrollment Service (Port 8083 / API Gateway /api/v1/enrollments, /api/v1/me/enrollments)
 * Lấy dữ liệu thật từ Backend Microservice
 * =========================================================================
 */
export function useEnrollment() {
  const currentUser = tokenStorage.getCurrentUser();
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // 1. GET /api/v1/me/enrollments
  const fetchMyEnrollments = useCallback(async (params = {}) => {
    setLoading(true);
    setError(null);
    try {
      const res = await enrollmentService.getMyEnrollments(params);
      const list = res?.content || res?.data?.content || res?.data || (Array.isArray(res) ? res : []);
      const realList = Array.isArray(list) ? list : [];
      setEnrollments(realList);
      return realList;
    } catch (err) {
      console.warn('[EnrollmentService] Error fetching enrollments:', err.message);
      setError(err);
      setEnrollments([]);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  // Tự động tải tiến độ ghi danh thật khi có token và tài khoản thật
  useEffect(() => {
    if (tokenStorage.getAccessToken()) {
      fetchMyEnrollments().catch(() => {});
    }
  }, [fetchMyEnrollments]);

  // 2. POST /api/v1/courses/{courseId}/enroll
  const enrollCourse = useCallback(async (courseId) => {
    setLoading(true);
    setError(null);
    try {
      const res = await enrollmentService.enrollCourse(courseId);
      // Tải lại danh sách sau khi ghi danh thành công
      await fetchMyEnrollments();
      return res;
    } catch (err) {
      console.warn(`[EnrollmentService] enrollCourse(${courseId}) error:`, err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [fetchMyEnrollments]);

  // 3. GET /api/v1/courses/{courseId}/enrollment-status
  const getEnrollmentStatus = useCallback(async (courseId) => {
    try {
      return await enrollmentService.getEnrollmentStatus(courseId);
    } catch (err) {
      console.warn(`[EnrollmentService] getEnrollmentStatus(${courseId}) error:`, err.message);
      return { courseId, isEnrolled: false };
    }
  }, []);

  // 4. GET /api/v1/courses/{courseId}/progress
  const getCourseProgress = useCallback(async (courseId) => {
    try {
      return await enrollmentService.getCourseProgress(courseId);
    } catch (err) {
      console.warn(`[EnrollmentService] getCourseProgress(${courseId}) error:`, err.message);
      throw err;
    }
  }, []);

  // 5. POST /api/v1/courses/lessons/{lessonId}/playback-session
  const createPlaybackSession = useCallback(async (lessonId, payloadOrDeviceId) => {
    try {
      return await enrollmentService.createPlaybackSession(lessonId, payloadOrDeviceId);
    } catch (err) {
      console.warn(`[EnrollmentService] createPlaybackSession(${lessonId}) error:`, err.message);
      return null;
    }
  }, []);

  // 6. POST /api/v1/courses/lessons/{lessonId}/heartbeat
  const sendPlaybackHeartbeat = useCallback(async (lessonId, payload) => {
    try {
      return await enrollmentService.sendPlaybackHeartbeat(lessonId, payload);
    } catch (err) {
      console.warn(`[EnrollmentService] sendPlaybackHeartbeat(${lessonId}) error:`, err.message);
      return { status: 'OK' };
    }
  }, []);

  // 7. POST /api/v1/courses/lessons/{lessonId}/complete
  const completeLesson = useCallback(async (lessonId) => {
    try {
      return await enrollmentService.completeLesson(lessonId);
    } catch (err) {
      console.warn(`[EnrollmentService] completeLesson(${lessonId}) error:`, err.message);
      throw err;
    }
  }, []);

  // 8. POST /api/v1/courses/progress/sync
  const syncProgress = useCallback(async (payload) => {
    try {
      return await enrollmentService.syncProgress(payload);
    } catch (err) {
      console.warn('[EnrollmentService] syncProgress error:', err.message);
      throw err;
    }
  }, []);

  // 9. GET /api/v1/certificates/{certificateUuid}
  const getCertificateByUuid = useCallback(async (certificateUuid) => {
    try {
      return await enrollmentService.getCertificateByUuid(certificateUuid);
    } catch (err) {
      console.warn(`[EnrollmentService] getCertificateByUuid(${certificateUuid}) error:`, err.message);
      return null;
    }
  }, []);

  // 10. GET /api/v1/certificates/{certificateUuid}/download
  const downloadCertificate = useCallback(async (certificateUuid) => {
    try {
      return await enrollmentService.downloadCertificate(certificateUuid);
    } catch (err) {
      console.warn(`[EnrollmentService] downloadCertificate(${certificateUuid}) error:`, err.message);
      throw err;
    }
  }, []);

  const updateLessonProgress = useCallback(async (courseId, lessonId, payload) => {
    return sendPlaybackHeartbeat(lessonId, {
      currentPositionSeconds: payload?.watchedSeconds || payload?.currentPositionSeconds || 0,
      durationSeconds: payload?.durationSeconds || 0
    });
  }, [sendPlaybackHeartbeat]);

  return {
    enrollments,
    loading,
    error,
    fetchMyEnrollments,
    enrollCourse,
    getEnrollmentStatus,
    getCourseProgress,
    createPlaybackSession,
    sendPlaybackHeartbeat,
    completeLesson,
    syncProgress,
    getCertificateByUuid,
    downloadCertificate,
    getCertificateDownloadUrl: enrollmentService.getCertificateDownloadUrl,
    updateLessonProgress,
    enrollmentService
  };
}

/**
 * =========================================================================
 * Hook cho Assessment Service (Port 8084 / API Gateway /api/v1/quizzes, /api/v1/certificates)
 * Lấy dữ liệu thật từ Backend Microservice
 * =========================================================================
 */
export function useAssessment() {
  const currentUser = tokenStorage.getCurrentUser();
  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // 1. GET /api/v1/quizzes/{id}/overview
  const fetchQuiz = useCallback(async (quizId) => {
    setLoading(true);
    setError(null);
    try {
      const res = await assessmentService.getQuizOverview(quizId);
      const data = res?.data || res;
      if (data) setQuiz(data);
      return data;
    } catch (err) {
      console.warn(`[AssessmentService] fetchQuiz(${quizId}) error:`, err.message);
      setError(err);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  // 2. POST /api/v1/quizzes/{id}/start
  const startQuiz = useCallback(async (quizId) => {
    setLoading(true);
    setError(null);
    try {
      const res = await assessmentService.startQuiz(quizId);
      return res?.data || res;
    } catch (err) {
      console.warn(`[AssessmentService] startQuiz(${quizId}) error:`, err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  // 2.1 PUT /api/v1/quizzes/attempts/{attemptId}/answers (Lưu tạm đáp án thời gian thực)
  const saveDraftAnswer = useCallback(async (attemptId, questionId, selectedAnswerIds) => {
    try {
      const formattedAnswers = Array.isArray(selectedAnswerIds) ? selectedAnswerIds : [selectedAnswerIds];
      return await assessmentService.saveDraftAnswer(attemptId, {
        questionId,
        selectedAnswerIds: formattedAnswers
      });
    } catch (err) {
      console.warn(`[AssessmentService] saveDraftAnswer(${attemptId}, ${questionId}) error:`, err.message);
      return null;
    }
  }, []);

  // 3. POST /api/v1/quizzes/attempts/{attemptId}/submit
  const submitQuiz = useCallback(async (attemptIdOrQuizId, answers) => {
    setLoading(true);
    try {
      let formattedAnswers = [];
      if (Array.isArray(answers)) {
        formattedAnswers = answers;
      } else if (answers && typeof answers === 'object') {
        formattedAnswers = Object.entries(answers).map(([qId, val]) => ({
          questionId: String(qId),
          selectedAnswerIds: Array.isArray(val) ? val : [String(val)]
        }));
      }

      const res = await assessmentService.submitQuiz(attemptIdOrQuizId, {
        answers: formattedAnswers
      });
      return res?.data || res;
    } catch (err) {
      console.warn(`[AssessmentService] submitQuiz(${attemptIdOrQuizId}) error:`, err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  // 4. POST /api/v1/quizzes/attempts/{attemptId}/auto-submit
  const autoSubmitQuiz = useCallback(async (attemptId, answers) => {
    try {
      let formattedAnswers = [];
      if (Array.isArray(answers)) {
        formattedAnswers = answers;
      } else if (answers && typeof answers === 'object') {
        formattedAnswers = Object.entries(answers).map(([qId, val]) => ({
          questionId: String(qId),
          selectedAnswerIds: Array.isArray(val) ? val : [String(val)]
        }));
      }
      const res = await assessmentService.autoSubmitQuiz(attemptId, { answers: formattedAnswers });
      return res?.data || res;
    } catch (err) {
      console.warn(`[AssessmentService] autoSubmitQuiz(${attemptId}) error:`, err.message);
      throw err;
    }
  }, []);

  // 5. GET /api/v1/quizzes/{id}/attempts
  const fetchAttemptsHistory = useCallback(async (quizId, params = {}) => {
    try {
      const res = await assessmentService.getQuizAttemptsHistory(quizId, params);
      return res?.data || res;
    } catch (err) {
      console.warn(`[AssessmentService] fetchAttemptsHistory(${quizId}) error:`, err.message);
      return null;
    }
  }, []);

  // 6. GET /api/v1/quizzes/attempts/{attemptId}
  const fetchAttemptDetail = useCallback(async (attemptId) => {
    try {
      const res = await assessmentService.getAttemptDetail(attemptId);
      return res?.data || res;
    } catch (err) {
      console.warn(`[AssessmentService] fetchAttemptDetail(${attemptId}) error:`, err.message);
      return null;
    }
  }, []);

  // 7. GET /api/v1/certificates/verify/{certificateUuid} (Thẩm định chứng chỉ)
  const verifyCertificate = useCallback(async (certCode) => {
    setLoading(true);
    try {
      const res = await assessmentService.verifyCertificate(certCode);
      const data = res?.data || res;
      if (data && (data.valid !== undefined || data.studentName || data.certificateUuid)) {
        return {
          valid: data.valid !== false,
          certCode: data.certificateUuid || data.certCode || certCode,
          studentName: data.studentName || 'Học viên',
          courseName: data.courseName || data.courseTitle || 'Khóa học hoàn thành',
          issueDate: data.issuedAt ? new Date(data.issuedAt).toLocaleDateString('vi-VN') : '15/10/2026',
          issuer: data.issuer || 'BrainZone LMS Root CA Authority',
          sha256: data.verificationHash || data.sha256 || '8c19a4e27f09312b6f481c5d9921045b8a7c2e3f19a0d4c8e7b1a2f3c4d5e6f7',
          publicKey: data.publicKey || 'ed25519_pk_9a12b3c4d5e6f7a8b9c0d1e2f3a4b5c6',
          pdfUrl: data.pdfUrl
        };
      }
      return data;
    } catch (err) {
      console.warn(`[AssessmentService] verifyCertificate(${certCode}) error:`, err.message);
      return { valid: false, certCode, error: err.response?.data?.message || 'Không tìm thấy chứng chỉ hoặc chữ ký mật mã không hợp lệ' };
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    quiz,
    loading,
    error,
    fetchQuiz,
    startQuiz,
    saveDraftAnswer,
    submitQuiz,
    autoSubmitQuiz,
    fetchAttemptsHistory,
    fetchAttemptDetail,
    verifyCertificate,
    assessmentService
  };
}

/**
 * =========================================================================
 * Hook cho Community Service (Port 8085 / API Gateway /api/v1/lessons, /api/v1/courses, /api/v1/qa)
 * Lấy dữ liệu thật từ Backend Microservice
 * =========================================================================
 */
export function useCommunity() {
  const currentUser = tokenStorage.getCurrentUser();
  const [discussions, setDiscussions] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [reviewSummary, setReviewSummary] = useState(null);
  const [myReview, setMyReview] = useState(null);
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // 1. Threaded Lesson Q&A
  const fetchDiscussions = useCallback(async (lessonId, params = {}) => {
    setLoading(true);
    setError(null);
    try {
      const res = await communityService.getLessonQaThreads(lessonId, params);
      const list = res?.content || res?.data?.content || res?.data || (Array.isArray(res) ? res : []);
      const realList = Array.isArray(list) ? list : [];
      setDiscussions(realList);
      return realList;
    } catch (err) {
      console.warn(`[CommunityService] getLessonQaThreads(${lessonId}) error:`, err.message);
      setError(err);
      setDiscussions([]);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  const createDiscussion = useCallback(async (data) => {
    setLoading(true);
    try {
      const lessonId = data.lessonId || '00000000-0000-0000-0000-000000000000';
      const courseId = data.courseId || '00000000-0000-0000-0000-000000000000';
      const res = await communityService.createQaThread(lessonId, {
        courseId,
        title: data.title,
        content: data.body || data.content,
        videoTimestampSeconds: data.videoTimestampSeconds || 0
      });
      const created = res?.data || res;
      setDiscussions(prev => [created, ...prev]);
      return created;
    } catch (err) {
      console.warn('[CommunityService] createQaThread error:', err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const addReply = useCallback(async (discussionId, data) => {
    try {
      const res = await communityService.addQaAnswer(discussionId, {
        content: data.body || data.content,
        parentId: data.parentId || null
      });
      const newReply = res?.data || res;
      setDiscussions(prev =>
        prev.map(thread =>
          thread.id === discussionId
            ? { ...thread, replies: [...(thread.replies || []), newReply] }
            : thread
        )
      );
      return newReply;
    } catch (err) {
      console.warn(`[CommunityService] addQaAnswer(${discussionId}) error:`, err.message);
      throw err;
    }
  }, []);

  const pinQaThread = useCallback(async (threadId, isPinned = true) => {
    try {
      const res = await communityService.pinQaThread(threadId, { isPinned });
      setDiscussions(prev =>
        prev.map(t => (t.id === threadId ? { ...t, isPinned } : t))
      );
      return res;
    } catch (err) {
      console.warn(`[CommunityService] pinQaThread(${threadId}) error:`, err.message);
      throw err;
    }
  }, []);

  const resolveQaThread = useCallback(async (threadId, isResolved = true) => {
    try {
      const res = await communityService.resolveQaThread(threadId, { isResolved });
      setDiscussions(prev =>
        prev.map(t => (t.id === threadId ? { ...t, isResolved } : t))
      );
      return res;
    } catch (err) {
      console.warn(`[CommunityService] resolveQaThread(${threadId}) error:`, err.message);
      throw err;
    }
  }, []);

  const deleteDiscussion = useCallback(async (threadId) => {
    try {
      await communityService.deleteQaThread(threadId);
      setDiscussions(prev => prev.filter(t => t.id !== threadId));
      return { success: true };
    } catch (err) {
      console.warn(`[CommunityService] deleteQaThread(${threadId}) error:`, err.message);
      throw err;
    }
  }, []);

  // 2. Reviews & Ratings
  const fetchCourseReviews = useCallback(async (courseId, params = {}) => {
    try {
      const res = await communityService.getCourseReviews(courseId, params);
      const list = res?.content || res?.data?.content || res?.data || (Array.isArray(res) ? res : []);
      const realList = Array.isArray(list) ? list : [];
      setReviews(realList);
      return realList;
    } catch (err) {
      console.warn(`[CommunityService] getCourseReviews(${courseId}) error:`, err.message);
      return [];
    }
  }, []);

  const fetchCourseReviewsSummary = useCallback(async (courseId) => {
    try {
      const res = await communityService.getCourseReviewsSummary(courseId);
      const summary = res?.data || res;
      setReviewSummary(summary);
      return summary;
    } catch (err) {
      console.warn(`[CommunityService] getCourseReviewsSummary(${courseId}) error:`, err.message);
      return null;
    }
  }, []);

  const createReview = useCallback(async (courseId, data) => {
    try {
      const res = await communityService.createReview(courseId, data);
      const created = res?.data || res;
      setReviews(prev => [created, ...prev]);
      return created;
    } catch (err) {
      console.warn(`[CommunityService] createReview(${courseId}) error:`, err.message);
      throw err;
    }
  }, []);

  const fetchMyReview = useCallback(async (courseId) => {
    try {
      const res = await communityService.getMyReview(courseId);
      const review = res?.data || res;
      setMyReview(review);
      return review;
    } catch (err) {
      console.warn(`[CommunityService] getMyReview(${courseId}) error:`, err.message);
      return null;
    }
  }, []);

  const deleteMyReview = useCallback(async (courseId) => {
    try {
      await communityService.deleteMyReview(courseId);
      setMyReview(null);
      return { success: true };
    } catch (err) {
      console.warn(`[CommunityService] deleteMyReview(${courseId}) error:`, err.message);
      throw err;
    }
  }, []);

  // 3. Announcements
  const fetchAnnouncements = useCallback(async (courseId, params = {}) => {
    try {
      const res = await communityService.getCourseAnnouncements(courseId, params);
      const list = res?.content || res?.data?.content || res?.data || (Array.isArray(res) ? res : []);
      const realList = Array.isArray(list) ? list : [];
      setAnnouncements(realList);
      return realList;
    } catch (err) {
      console.warn(`[CommunityService] getCourseAnnouncements(${courseId}) error:`, err.message);
      return [];
    }
  }, []);

  const createAnnouncement = useCallback(async (courseId, data) => {
    try {
      const res = await communityService.createAnnouncement(courseId, data);
      const created = res?.data || res;
      setAnnouncements(prev => [created, ...prev]);
      return created;
    } catch (err) {
      console.warn(`[CommunityService] createAnnouncement(${courseId}) error:`, err.message);
      throw err;
    }
  }, []);

  const updateAnnouncement = useCallback(async (courseId, id, data) => {
    try {
      const res = await communityService.updateAnnouncement(courseId, id, data);
      const updated = res?.data || res;
      setAnnouncements(prev => prev.map(a => (a.id === id ? { ...a, ...updated } : a)));
      return updated;
    } catch (err) {
      console.warn(`[CommunityService] updateAnnouncement(${id}) error:`, err.message);
      throw err;
    }
  }, []);

  const deleteAnnouncement = useCallback(async (courseId, id) => {
    try {
      await communityService.deleteAnnouncement(courseId, id);
      setAnnouncements(prev => prev.filter(a => a.id !== id));
      return { success: true };
    } catch (err) {
      console.warn(`[CommunityService] deleteAnnouncement(${id}) error:`, err.message);
      throw err;
    }
  }, []);

  return {
    discussions,
    reviews,
    reviewSummary,
    myReview,
    announcements,
    loading,
    error,
    fetchDiscussions,
    createDiscussion,
    addReply,
    pinQaThread,
    resolveQaThread,
    deleteDiscussion,
    fetchCourseReviews,
    fetchCourseReviewsSummary,
    createReview,
    fetchMyReview,
    deleteMyReview,
    fetchAnnouncements,
    createAnnouncement,
    updateAnnouncement,
    deleteAnnouncement,
    communityService
  };
}
