import { createServiceClient } from './axiosClientApi';

const ASSESSMENT_SERVICE_BASE_URL = import.meta.env.DEV
  ? ''
  : (import.meta.env.VITE_ASSESSMENT_SERVICE_URL || 'http://localhost:8084');

export const assessmentClient = createServiceClient(ASSESSMENT_SERVICE_BASE_URL, {
  unwrapData: true,
  attachIdentityHeaders: true,
  enableAuthRefresh: true
});

const assessmentService = {
  // ==========================================
  // 1. Quizzes & Attempts
  // ==========================================

  /**
   * Lấy chi tiết bài kiểm tra theo quizId
   * @param {string | number} quizId
   */
  getQuizById: (quizId) => {
    return assessmentClient.get(`/api/v1/quizzes/${quizId}`);
  },

  /**
   * Lấy bài kiểm tra theo courseId
   * @param {string | number} courseId
   */
  getQuizByCourseId: (courseId) => {
    return assessmentClient.get(`/api/v1/quizzes/course/${courseId}`);
  },

  /**
   * Lấy danh sách câu hỏi của bài kiểm tra
   * @param {string | number} quizId
   */
  getQuizQuestions: (quizId) => {
    return assessmentClient.get(`/api/v1/quizzes/${quizId}/questions`);
  },

  /**
   * Nộp bài làm trắc nghiệm để chấm điểm
   * @param {string | number} quizId
   * @param {{ answers: Record<string, any>, durationSeconds?: number }} payload
   */
  submitQuizAttempt: (quizId, payload) => {
    return assessmentClient.post(`/api/v1/quizzes/${quizId}/submit`, payload);
  },

  /**
   * Lấy lịch sử các lần thi của học viên trong khóa học
   * @param {string | number} courseId
   */
  getQuizHistory: (courseId) => {
    return assessmentClient.get('/api/v1/quizzes/history', { params: { courseId } });
  },

  /**
   * Lấy chi tiết kết quả một lần nộp bài
   * @param {string | number} attemptId
   */
  getAttemptResult: (attemptId) => {
    return assessmentClient.get(`/api/v1/quizzes/attempts/${attemptId}`);
  },

  // ==========================================
  // 2. Question Bank (Dành cho Giảng viên / Studio)
  // ==========================================

  /**
   * Lấy danh sách ngân hàng câu hỏi
   * @param {{ page?: number, size?: number, module?: string, difficulty?: string, search?: string }} [params]
   */
  getQuestions: (params = {}) => {
    return assessmentClient.get('/api/v1/assessments/questions', { params });
  },

  /**
   * Tạo câu hỏi mới trong ngân hàng
   * @param {object} questionData
   */
  createQuestion: (questionData) => {
    return assessmentClient.post('/api/v1/assessments/questions', questionData);
  },

  /**
   * Cập nhật câu hỏi
   * @param {string | number} questionId
   * @param {object} questionData
   */
  updateQuestion: (questionId, questionData) => {
    return assessmentClient.put(`/api/v1/assessments/questions/${questionId}`, questionData);
  },

  /**
   * Xóa câu hỏi khỏi ngân hàng
   * @param {string | number} questionId
   */
  deleteQuestion: (questionId) => {
    return assessmentClient.delete(`/api/v1/assessments/questions/${questionId}`);
  },

  /**
   * Tải lên câu hỏi hàng loạt bằng file CSV
   * @param {FormData} formData
   */
  uploadQuestionsCsv: (formData) => {
    return assessmentClient.post('/api/v1/assessments/questions/upload-csv', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },

  // ==========================================
  // 3. Certificates & Cryptographic Verification
  // ==========================================

  /**
   * Thẩm định tính toàn vẹn của chứng chỉ số qua mã định danh hoặc hash Ed25519
   * @param {string} certCode
   */
  verifyCertificate: (certCode) => {
    return assessmentClient.get(`/api/v1/certificates/verify/${encodeURIComponent(certCode)}`);
  },

  /**
   * Lấy danh sách chứng chỉ của học viên hiện tại
   */
  getMyCertificates: () => {
    return assessmentClient.get('/api/v1/certificates/my');
  },

  /**
   * Lấy chi tiết chứng chỉ
   * @param {string} certCode
   */
  getCertificateDetails: (certCode) => {
    return assessmentClient.get(`/api/v1/certificates/${encodeURIComponent(certCode)}`);
  },

  /**
   * Tải bản PDF chính thức của chứng chỉ
   * @param {string} certCode
   */
  downloadCertificatePdf: (certCode) => {
    return assessmentClient.get(`/api/v1/certificates/${encodeURIComponent(certCode)}/pdf`, {
      responseType: 'blob'
    });
  },

  /**
   * Yêu cầu phát hành chứng chỉ số sau khi thỏa mãn điều kiện điểm sát hạch
   * @param {{ courseId: string | number, score: number }} payload
   */
  issueCertificate: (payload) => {
    return assessmentClient.post('/api/v1/certificates/issue', payload);
  }
};

export default assessmentService;
