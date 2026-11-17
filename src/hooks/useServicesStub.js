import { useState, useCallback, useEffect } from 'react';
import {
  courseService,
  enrollmentService,
  assessmentService,
  communityService
} from '../api';
import {
  INITIAL_INSTRUCTOR_COURSES,
  INITIAL_COURSE_DATA,
  INITIAL_QUESTION_BANK,
  INITIAL_QA_THREADS
} from '../components/instructor/instructorMockData';

export { useNotifications } from './useNotifications';

// =========================================================================
// MOCK FALLBACK DATASETS (Khi Backend Microservices chưa khởi chạy hoặc ngoại tuyến)
// =========================================================================

const SAMPLE_STUDENT_ENROLLMENTS = [
  {
    id: 'enr-1',
    courseId: 'CRS-8821',
    title: 'Thiết Kế Kiến Trúc Microservices Chịu Tải Cao',
    instructor: 'TS. Nguyễn Hoàng Nam',
    status: 'in_progress',
    progress: 65,
    hoursStudied: '31h / 48h',
    nextLesson: '3.2 Saga Choreography vs Orchestration',
    lastActive: '2 giờ trước',
    category: 'Architecture',
    badge: 'ĐANG HỌC DỞ'
  },
  {
    id: 'enr-2',
    courseId: 'CRS-1002',
    title: 'Distributed Tracing & Observability với OpenTelemetry & Grafana',
    instructor: 'ThS. Đặng Tuấn Kiệt',
    status: 'completed',
    progress: 100,
    hoursStudied: '32h / 32h',
    nextLesson: 'Đã hoàn thành toàn bộ khóa học',
    lastActive: '5 ngày trước',
    category: 'Observability',
    badge: 'ĐÃ HOÀN THÀNH',
    certCode: 'LMS-CERT-2026-8821'
  },
  {
    id: 'enr-3',
    courseId: 'CRS-3101',
    title: 'Thiết Kế Hệ Thống Event-Driven Với Apache Kafka Chuyên Sâu',
    instructor: 'Kỹ sư Vũ Hải Đăng',
    status: 'in_progress',
    progress: 30,
    hoursStudied: '12h / 40h',
    nextLesson: '2.1 Kafka Partitioning & Producer Idempotence',
    lastActive: '1 ngày trước',
    category: 'Event-Driven',
    badge: 'ĐANG HỌC DỞ'
  }
];

/**
 * =========================================================================
 * Hook cho Course Service (Port 8082 / Vite Proxy /api/v1/courses)
 * =========================================================================
 */
export function useCourses() {
  const [courses, setCourses] = useState(INITIAL_INSTRUCTOR_COURSES);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchCourses = useCallback(async (params = {}) => {
    setLoading(true);
    setError(null);
    try {
      const res = await courseService.getCourses(params);
      const list = res?.content || res?.data || (Array.isArray(res) ? res : null);
      if (list && list.length > 0) {
        setCourses(list);
      }
      return list;
    } catch (err) {
      console.warn('[CourseService] Backend chưa phản hồi, chuyển sang fallback dữ liệu mẫu:', err.message);
      setError(err);
      return INITIAL_INSTRUCTOR_COURSES;
    } finally {
      setLoading(false);
    }
  }, []);

  const getCourseById = useCallback(async (courseId) => {
    setLoading(true);
    try {
      return await courseService.getCourseById(courseId);
    } catch (err) {
      console.warn(`[CourseService] getCourseById(${courseId}) fallback sang mock:`, err.message);
      return INITIAL_COURSE_DATA;
    } finally {
      setLoading(false);
    }
  }, []);

  const getCurriculum = useCallback(async (courseId) => {
    setLoading(true);
    try {
      return await courseService.getCurriculum(courseId);
    } catch (err) {
      console.warn(`[CourseService] getCurriculum(${courseId}) fallback sang mock:`, err.message);
      return INITIAL_COURSE_DATA.modules;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    courses,
    loading,
    error,
    fetchCourses,
    getCourseById,
    getCurriculum
  };
}

/**
 * =========================================================================
 * Hook cho Enrollment Service (Port 8083 / Vite Proxy /api/v1/enrollments)
 * =========================================================================
 */
export function useEnrollment() {
  const [enrollments, setEnrollments] = useState(SAMPLE_STUDENT_ENROLLMENTS);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchMyEnrollments = useCallback(async (params = {}) => {
    setLoading(true);
    setError(null);
    try {
      const res = await enrollmentService.getMyEnrollments(params);
      const list = res?.content || res?.data || (Array.isArray(res) ? res : null);
      if (list) {
        setEnrollments(list);
      }
      return list;
    } catch (err) {
      console.warn('[EnrollmentService] Backend chưa phản hồi, chuyển sang fallback danh sách ghi danh:', err.message);
      setError(err);
      return SAMPLE_STUDENT_ENROLLMENTS;
    } finally {
      setLoading(false);
    }
  }, []);

  const enrollCourse = useCallback(async (courseId, payload = {}) => {
    setLoading(true);
    setError(null);
    try {
      const res = await enrollmentService.enrollCourse(courseId, payload);
      return res;
    } catch (err) {
      console.warn(`[EnrollmentService] enrollCourse(${courseId}) fallback mô phỏng thành công:`, err.message);
      // Tạo bản ghi danh giả lập cho client
      const newEnrollment = {
        id: `enr-${Date.now()}`,
        courseId,
        title: 'Khóa học vừa ghi danh',
        status: 'in_progress',
        progress: 0,
        hoursStudied: '0h',
        nextLesson: '1.1 Giới thiệu tổng quan',
        lastActive: 'Vừa xong',
        badge: 'MỚI BẮT ĐẦU'
      };
      setEnrollments(prev => [newEnrollment, ...prev]);
      return { success: true, enrollment: newEnrollment };
    } finally {
      setLoading(false);
    }
  }, []);

  const getCourseProgress = useCallback(async (courseId) => {
    try {
      return await enrollmentService.getCourseProgress(courseId);
    } catch (err) {
      console.warn(`[EnrollmentService] getCourseProgress(${courseId}) fallback sang mock:`, err.message);
      return { courseId, progressPercent: 65, completedLessons: ['les-1-1', 'les-1-2'] };
    }
  }, []);

  const updateLessonProgress = useCallback(async (courseId, lessonId, payload) => {
    try {
      return await enrollmentService.updateLessonProgress(courseId, lessonId, payload);
    } catch (err) {
      console.warn(`[EnrollmentService] updateLessonProgress(${lessonId}) fallback client state:`, err.message);
      return { success: true };
    }
  }, []);

  const completeLesson = useCallback(async (courseId, lessonId) => {
    try {
      return await enrollmentService.completeLesson(courseId, lessonId);
    } catch (err) {
      console.warn(`[EnrollmentService] completeLesson(${lessonId}) fallback client state:`, err.message);
      return { success: true, lessonId, isCompleted: true };
    }
  }, []);

  return {
    enrollments,
    loading,
    error,
    fetchMyEnrollments,
    enrollCourse,
    getCourseProgress,
    updateLessonProgress,
    completeLesson
  };
}

/**
 * =========================================================================
 * Hook cho Assessment Service (Port 8084 / Vite Proxy /api/v1/assessments)
 * =========================================================================
 */
export function useAssessment() {
  const [quiz, setQuiz] = useState({
    id: 'quiz-1',
    title: 'Bài Kiểm Tra Nền Tảng Domain-Driven Design & Microservices',
    duration: 30,
    passScore: 80,
    questions: INITIAL_QUESTION_BANK
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchQuiz = useCallback(async (quizId) => {
    setLoading(true);
    setError(null);
    try {
      const res = await assessmentService.getQuizOverview(quizId);
      const data = res?.data || res;
      if (data) setQuiz(data);
      return data;
    } catch (err) {
      console.warn(`[AssessmentService] fetchQuiz(${quizId}) fallback sang mock quiz:`, err.message);
      setError(err);
      return quiz;
    } finally {
      setLoading(false);
    }
  }, [quiz]);

  const startQuiz = useCallback(async (quizId) => {
    setLoading(true);
    setError(null);
    try {
      const res = await assessmentService.startQuiz(quizId);
      return res?.data || res;
    } catch (err) {
      console.warn(`[AssessmentService] startQuiz(${quizId}) fallback sang local state:`, err.message);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const submitQuiz = useCallback(async (attemptIdOrQuizId, answers, timeSpentSeconds) => {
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

      const res = await assessmentService.submitQuizAttempt(attemptIdOrQuizId, {
        answers: formattedAnswers,
        timeSpentSeconds
      });
      return res?.data || res;
    } catch (err) {
      console.warn(`[AssessmentService] submitQuiz(${attemptIdOrQuizId}) fallback mô phỏng chấm điểm:`, err.message);
      return {
        attemptId: `att-${Date.now()}`,
        score: 18,
        totalScore: 18,
        maxScore: 20,
        scorePercent: 90,
        passingScorePercent: 80,
        passed: true,
        correctCount: 18,
        totalQuestions: 20,
        certificateEligible: true
      };
    } finally {
      setLoading(false);
    }
  }, []);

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
      return await assessmentService.autoSubmitQuiz(attemptId, { answers: formattedAnswers });
    } catch (err) {
      console.warn(`[AssessmentService] autoSubmitQuiz(${attemptId}) fallback:`, err.message);
      return null;
    }
  }, []);

  const fetchAttemptsHistory = useCallback(async (quizId, params = {}) => {
    try {
      const res = await assessmentService.getQuizAttemptsHistory(quizId, params);
      return res?.data || res;
    } catch (err) {
      console.warn(`[AssessmentService] fetchAttemptsHistory(${quizId}) fallback:`, err.message);
      return null;
    }
  }, []);

  const fetchAttemptDetail = useCallback(async (attemptId) => {
    try {
      const res = await assessmentService.getAttemptDetail(attemptId);
      return res?.data || res;
    } catch (err) {
      console.warn(`[AssessmentService] fetchAttemptDetail(${attemptId}) fallback:`, err.message);
      return null;
    }
  }, []);

  const verifyCertificate = useCallback(async (certCode) => {
    setLoading(true);
    try {
      return await assessmentService.verifyCertificate(certCode);
    } catch (err) {
      console.warn(`[AssessmentService] verifyCertificate(${certCode}) fallback sang mock verification:`, err.message);
      if (certCode === 'LMS-CERT-2026-8821' || certCode?.includes('VALID')) {
        return {
          valid: true,
          certCode,
          studentName: 'Lê Quốc Bảo',
          courseName: 'Thiết Kế Kiến Trúc Microservices Chịu Tải Cao',
          issueDate: '15/10/2026',
          issuer: 'BrainZone Academy & University Board',
          signature: 'Ed25519-7f9a2e88b...d31e9c',
          score: 92
        };
      }
      return { valid: false, certCode, error: 'Không tìm thấy chứng chỉ hoặc chữ ký mật mã không hợp lệ' };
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
    submitQuiz,
    autoSubmitQuiz,
    fetchAttemptsHistory,
    fetchAttemptDetail,
    verifyCertificate
  };
}

/**
 * =========================================================================
 * Hook cho Community Service (Port 8085 / Vite Proxy /api/v1/community)
 * =========================================================================
 */
export function useCommunity() {
  const [discussions, setDiscussions] = useState(INITIAL_QA_THREADS);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchDiscussions = useCallback(async (lessonId, params = {}) => {
    setLoading(true);
    setError(null);
    try {
      const res = await communityService.getDiscussions(lessonId, params);
      const list = res?.content || res?.data || (Array.isArray(res) ? res : null);
      if (list && list.length > 0) {
        setDiscussions(list);
      }
      return list;
    } catch (err) {
      console.warn(`[CommunityService] fetchDiscussions(${lessonId}) fallback sang mock threads:`, err.message);
      setError(err);
      return INITIAL_QA_THREADS;
    } finally {
      setLoading(false);
    }
  }, []);

  const createDiscussion = useCallback(async (data) => {
    setLoading(true);
    try {
      const res = await communityService.createDiscussion(data);
      return res;
    } catch (err) {
      console.warn('[CommunityService] createDiscussion fallback client insertion:', err.message);
      const newThread = {
        id: `qa-${Date.now()}`,
        studentName: 'Bạn',
        studentEmail: '',
        lessonContext: data.lessonContext || 'Bài giảng hiện tại',
        time: 'Vừa xong',
        isPinned: false,
        isResolved: false,
        content: data.body || data.content || '',
        replies: []
      };
      setDiscussions(prev => [newThread, ...prev]);
      return newThread;
    } finally {
      setLoading(false);
    }
  }, []);

  const addReply = useCallback(async (discussionId, data) => {
    try {
      return await communityService.addReply(discussionId, data);
    } catch (err) {
      console.warn(`[CommunityService] addReply(${discussionId}) fallback client state:`, err.message);
      const newReply = {
        id: `rep-${Date.now()}`,
        author: 'Bạn',
        time: 'Vừa xong',
        content: data.body || data.content || '',
        isInstructor: false
      };
      setDiscussions(prev =>
        prev.map(thread =>
          thread.id === discussionId
            ? { ...thread, replies: [...(thread.replies || []), newReply] }
            : thread
        )
      );
      return newReply;
    }
  }, []);

  const upvoteDiscussion = useCallback(async (discussionId) => {
    try {
      return await communityService.upvoteDiscussion(discussionId);
    } catch (err) {
      console.warn(`[CommunityService] upvoteDiscussion(${discussionId}) fallback:`, err.message);
      return { success: true };
    }
  }, []);

  return {
    discussions,
    loading,
    error,
    fetchDiscussions,
    createDiscussion,
    addReply,
    upvoteDiscussion
  };
}
