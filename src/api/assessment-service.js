import { createServiceClient } from './axiosClientApi';

const ASSESSMENT_SERVICE_BASE_URL = import.meta.env.DEV
  ? ''
  : (import.meta.env.VITE_ASSESSMENT_SERVICE_URL || import.meta.env.VITE_API_GATEWAY_URL || import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080');

export const assessmentClient = createServiceClient(ASSESSMENT_SERVICE_BASE_URL, {
  unwrapData: true,
  attachIdentityHeaders: true,
  enableAuthRefresh: true
});

/**
 * =========================================================================
 * ASSESSMENT SERVICE API CLIENT (DES-SRV-05)
 * Cổng Backend: 8084 | Điều phối Ingress qua LMS API Gateway: 8080
 * Quản lý bài kiểm tra trắc nghiệm (Quiz), Ngân hàng đề thi (Question Banks),
 * chấm điểm thời gian thực, lưu vết lịch sử thi và phân tích phổ điểm.
 * =========================================================================
 */
const assessmentService = {
  // ==========================================
  // 1. Student Quizzes & Attempts (/api/v1/quizzes)
  // ==========================================

  /**
   * Học viên xem thông tin tổng quan, điều kiện đạt và lượt thi còn lại
   * Controller: StudentQuizController.java -> GET /api/v1/quizzes/{id}/overview
   * @param {string} quizId UUID bài thi
   * @returns {Promise<{
   *   quizId: string,
   *   title: string,
   *   description: string,
   *   durationMinutes: number,
   *   passingScorePercent: number,
   *   totalQuestions: number,
   *   maxScore: number,
   *   maxRetakes: number,
   *   attemptsUsed: number,
   *   remainingRetakes: number,
   *   bestScore: number,
   *   hasPassed: boolean,
   *   canStart: boolean,
   *   activeAttemptId: string | null
   * }>}
   */
  getQuizOverview: (quizId) => {
    return assessmentClient.get(`/api/v1/quizzes/${quizId}/overview`).catch((err) => {
      if (err.response?.status === 404) {
        return assessmentClient.get(`/api/v1/quizzes/${quizId}`);
      }
      throw err;
    });
  },

  /**
   * Bắt đầu làm bài thi - Check điều kiện ghi danh & Xáo trộn đề thi Fisher-Yates
   * Controller: StudentQuizController.java -> POST /api/v1/quizzes/{id}/start
   * @param {string} quizId UUID bài thi
   * @returns {Promise<{
   *   attemptId: string,
   *   quizId: string,
   *   attemptNumber: number,
   *   durationMinutes: number,
   *   startedAt: string,
   *   expiresAt: string,
   *   remainingSeconds: number,
   *   totalQuestions: number,
   *   questions: Array<{
   *     questionId: string,
   *     questionText: string,
   *     questionType: 'SINGLE_CHOICE' | 'MULTIPLE_CHOICE' | 'TRUE_FALSE',
   *     points: number,
   *     displayOrder: number,
   *     answers: Array<{ answerId: string, answerText: string, displayOrder: number }>
   *   }>
   * }>}
   */
  startQuiz: (quizId) => {
    return assessmentClient.post(`/api/v1/quizzes/${quizId}/start`);
  },

  /**
   * Học viên lưu tạm đáp án từng câu trong quá trình làm bài (Real-time Draft Saving)
   * Controller: StudentQuizController.java -> PUT /api/v1/quizzes/attempts/{attemptId}/answers
   * @param {string} attemptId UUID lượt làm bài
   * @param {{ questionId: string, selectedAnswerIds: string[] }} data
   * @returns {Promise<{
   *   attemptId: string,
   *   questionId: string,
   *   selectedAnswerIds: string[],
   *   savedAt: string
   * }>}
   */
  saveDraftAnswer: (attemptId, data) => {
    return assessmentClient.put(`/api/v1/quizzes/attempts/${attemptId}/answers`, data);
  },

  /**
   * Học viên nộp bài thi - Chấm điểm tức thì & Ghi Transactional Outbox
   * Controller: StudentQuizController.java -> POST /api/v1/quizzes/attempts/{attemptId}/submit
   * @param {string} attemptId UUID lượt làm bài
   * @param {{
   *   answers: Array<{ questionId: string, selectedAnswerIds: string[] }>
   * }} payload Danh sách câu trả lời
   * @returns {Promise<{
   *   attemptId: string,
   *   quizId: string,
   *   attemptNumber: number,
   *   status: 'COMPLETED' | 'IN_PROGRESS' | 'EXPIRED',
   *   totalScore: number,
   *   maxScore: number,
   *   scorePercent: number,
   *   passingScorePercent: number,
   *   passed: boolean,
   *   bestScore: number,
   *   isBestScoreUpdated: boolean,
   *   submittedAt: string,
   *   reviewDetails: Array<{
   *     questionId: string,
   *     questionText: string,
   *     questionType: string,
   *     isCorrect: boolean,
   *     points: number,
   *     scoreEarned: number,
   *     selectedAnswerIds: string[],
   *     correctAnswerIds: string[],
   *     explanation: string
   *   }>
   * }>}
   */
  submitQuiz: (attemptId, payload) => {
    return assessmentClient.post(`/api/v1/quizzes/attempts/${attemptId}/submit`, payload);
  },

  /**
   * Tự động thu bài khi hết giờ làm bài
   * Controller: StudentQuizController.java -> POST /api/v1/quizzes/attempts/{attemptId}/auto-submit
   * @param {string} attemptId UUID lượt làm bài
   * @param {{ answers?: Array<{ questionId: string, selectedAnswerIds: string[] }> }} [payload]
   */
  autoSubmitQuiz: (attemptId, payload = {}) => {
    return assessmentClient.post(`/api/v1/quizzes/attempts/${attemptId}/auto-submit`, payload);
  },

  /**
   * Lấy danh sách lịch sử các lần thi của học viên (kèm phân trang)
   * Controller: StudentQuizController.java -> GET /api/v1/quizzes/{id}/attempts
   * @param {string} quizId UUID bài thi
   * @param {{ page?: number, size?: number, sort?: string }} [params]
   * @returns {Promise<{
   *   data: {
   *     quizId: string,
   *     maxRetakes: number,
   *     remainingRetakes: number,
   *     bestScore: number,
   *     hasPassed: boolean,
   *     attempts: Array<{
   *       attemptId: string,
   *       attemptNumber: number,
   *       totalScore: number,
   *       maxScore: number,
   *       scorePercent: number,
   *       passed: boolean,
   *       status: string,
   *       startedAt: string,
   *       submittedAt: string
   *     }>
   *   },
   *   pagination: { page: number, size: number, totalElements: number, totalPages: number, last: boolean }
   * }>}
   */
  getQuizAttemptsHistory: (quizId, params = {}) => {
    return assessmentClient.get(`/api/v1/quizzes/${quizId}/attempts`, { params });
  },

  /**
   * Xem chi tiết kết quả và lời giải bài thi (sau khi đã nộp)
   * Controller: StudentQuizController.java -> GET /api/v1/quizzes/attempts/{attemptId}
   * @param {string} attemptId UUID lượt làm bài
   * @returns {Promise<{
   *   attemptId: string,
   *   quizId: string,
   *   attemptNumber: number,
   *   status: string,
   *   totalScore: number,
   *   maxScore: number,
   *   scorePercent: number,
   *   passingScorePercent: number,
   *   passed: boolean,
   *   startedAt: string,
   *   submittedAt: string,
   *   reviewDetails: Array<{
   *     questionId: string,
   *     questionText: string,
   *     questionType: string,
   *     isCorrect: boolean,
   *     points: number,
   *     scoreEarned: number,
   *     selectedAnswerIds: string[],
   *     correctAnswerIds: string[],
   *     explanation: string
   *   }>
   * }>}
   */
  getAttemptDetail: (attemptId) => {
    return assessmentClient.get(`/api/v1/quizzes/attempts/${attemptId}`);
  },

  // ==========================================
  // 2. Instructor Question Banks (/api/v1/instructor/question-banks)
  // ==========================================

  /**
   * Tạo ngân hàng câu hỏi mới của giảng viên (UC-INS-05)
   * Controller: InstructorQuestionBankController.java -> POST /api/v1/instructor/question-banks
   * @param {{ name: string, description?: string }} data
   * @returns {Promise<{
   *   id: string,
   *   instructorId: string,
   *   name: string,
   *   description: string,
   *   createdAt: string,
   *   totalQuestions?: number
   * }>}
   */
  createQuestionBank: (data) => {
    return assessmentClient.post('/api/v1/instructor/question-banks', data);
  },

  /**
   * Lấy danh sách ngân hàng câu hỏi của giảng viên (phân trang & tìm kiếm)
   * Controller: InstructorQuestionBankController.java -> GET /api/v1/instructor/question-banks
   * @param {{ keyword?: string, page?: number, size?: number, sort?: string }} [params]
   * @returns {Promise<{
   *   data: Array<{
   *     id: string,
   *     instructorId: string,
   *     name: string,
   *     description: string,
   *     createdAt: string,
   *     totalQuestions: number
   *   }>,
   *   pagination: { page: number, size: number, totalElements: number, totalPages: number, last: boolean }
   * }>}
   */
  getQuestionBanks: (params = {}) => {
    return assessmentClient.get('/api/v1/instructor/question-banks', { params });
  },

  /**
   * Xem chi tiết ngân hàng câu hỏi kèm danh mục câu hỏi (UC-INS-05)
   * Controller: InstructorQuestionBankController.java -> GET /api/v1/instructor/question-banks/{bankId}
   * @param {string} bankId UUID ngân hàng câu hỏi
   * @returns {Promise<{
   *   id: string,
   *   instructorId: string,
   *   name: string,
   *   description: string,
   *   createdAt: string,
   *   totalQuestions: number,
   *   questions: Array<{
   *     id: string,
   *     bankId: string,
   *     questionText: string,
   *     questionType: 'SINGLE_CHOICE' | 'MULTIPLE_CHOICE' | 'TRUE_FALSE',
   *     defaultPoints: number,
   *     explanation: string,
   *     answers: Array<{ id: string, answerText: string, isCorrect: boolean, displayOrder: number }>,
   *     createdAt: string
   *   }>
   * }>}
   */
  getQuestionBankDetail: (bankId) => {
    return assessmentClient.get(`/api/v1/instructor/question-banks/${bankId}`);
  },

  // ==========================================
  // 3. Instructor Questions (/api/v1/instructor/questions)
  // ==========================================

  /**
   * Tạo câu hỏi mới trong ngân hàng câu hỏi (UC-INS-05)
   * Controller: InstructorQuestionController.java -> POST /api/v1/instructor/questions
   * @param {{
   *   bankId: string,
   *   questionText: string,
   *   questionType: 'SINGLE_CHOICE' | 'MULTIPLE_CHOICE' | 'TRUE_FALSE',
   *   defaultPoints?: number,
   *   explanation?: string,
   *   answers: Array<{ answerText: string, isCorrect: boolean, displayOrder?: number }>
   * }} data
   * @returns {Promise<{
   *   id: string,
   *   bankId: string,
   *   questionText: string,
   *   questionType: string,
   *   defaultPoints: number,
   *   explanation: string,
   *   answers: Array<{ id: string, answerText: string, isCorrect: boolean, displayOrder: number }>,
   *   createdAt: string
   * }>}
   */
  createQuestion: async (data) => {
    let payload = { ...data };
    // Nếu chưa có bankId hợp lệ, tự động gọi API /question-banks để lấy mã ngân hàng hoặc tạo mới
    if (!payload.bankId || payload.bankId === '11111111-1111-1111-1111-111111111111') {
      try {
        const banksRes = await assessmentService.getQuestionBanks().catch(() => null);
        const pageData = banksRes?.data || banksRes;
        const bankList = pageData?.data || pageData?.content || (Array.isArray(pageData) ? pageData : []);
        if (bankList.length > 0 && bankList[0]?.id) {
          payload.bankId = bankList[0].id;
        } else {
          const newBank = await assessmentService.createQuestionBank({
            name: 'Ngân Hàng Đề Thi Chính',
            description: 'Khởi tạo tự động bởi Studio'
          });
          const createdBank = newBank?.data || newBank;
          if (createdBank?.id) {
            payload.bankId = createdBank.id;
          }
        }
      } catch (err) {
        console.warn('[assessmentService.createQuestion] Auto bank resolution warning:', err.message);
      }
    }
    return assessmentClient.post('/api/v1/instructor/questions', payload);
  },

  /**
   * Cập nhật nội dung câu hỏi, phương án và giải thích đáp án
   * Controller: InstructorQuestionController.java -> PUT /api/v1/instructor/questions/{id}
   * @param {string} questionId UUID câu hỏi
   * @param {{
   *   questionText: string,
   *   questionType: 'SINGLE_CHOICE' | 'MULTIPLE_CHOICE' | 'TRUE_FALSE',
   *   defaultPoints?: number,
   *   explanation?: string,
   *   answers: Array<{ answerText: string, isCorrect: boolean, displayOrder?: number }>
   * }} data
   */
  updateQuestion: (questionId, data) => {
    return assessmentClient.put(`/api/v1/instructor/questions/${questionId}`, data);
  },

  /**
   * Xóa mềm câu hỏi khỏi ngân hàng câu hỏi
   * Controller: InstructorQuestionController.java -> DELETE /api/v1/instructor/questions/{id}
   * @param {string} questionId UUID câu hỏi
   */
  deleteQuestion: (questionId) => {
    return assessmentClient.delete(`/api/v1/instructor/questions/${questionId}`);
  },

  /**
   * Lấy danh sách câu hỏi (truy vấn chuẩn qua ngân hàng đề thi GET /api/v1/instructor/question-banks)
   * Tránh hoàn toàn lỗi 405 Method Not Allowed do backend không mở GET /api/v1/instructor/questions
   * @param {{ bankId?: string, keyword?: string }} [params]
   */
  getQuestions: async (params = {}) => {
    try {
      if (params.bankId) {
        const detailRes = await assessmentService.getQuestionBankDetail(params.bankId);
        const detail = detailRes?.data || detailRes;
        return detail?.questions || [];
      }
      const banksRes = await assessmentService.getQuestionBanks(params).catch(() => null);
      const pageData = banksRes?.data || banksRes;
      const bankList = pageData?.data || pageData?.content || (Array.isArray(pageData) ? pageData : []);
      if (!bankList.length) return [];

      const allQuestions = [];
      for (const bank of bankList) {
        if (!bank?.id) continue;
        const detailRes = await assessmentService.getQuestionBankDetail(bank.id).catch(() => null);
        const detail = detailRes?.data || detailRes;
        if (detail?.questions && Array.isArray(detail.questions)) {
          allQuestions.push(...detail.questions);
        }
      }
      return allQuestions;
    } catch (err) {
      console.warn('[assessmentService.getQuestions] fallback:', err.message);
      return [];
    }
  },

  // ==========================================
  // 4. Instructor Quizzes (/api/v1/instructor/quizzes)
  // ==========================================

  /**
   * Giảng viên tạo cấu hình đề thi cho chương mục (UC-INS-06)
   * Controller: InstructorQuizController.java -> POST /api/v1/instructor/quizzes
   * @param {{
   *   courseId: string,
   *   chapterId: string,
   *   title: string,
   *   description?: string,
   *   durationMinutes?: number,
   *   passingScorePercent?: number,
   *   maxRetakes?: number,
   *   questionAssignments?: Array<{ questionId: string, questionOrder?: number, points?: number }>
   * }} data
   * @returns {Promise<{
   *   id: string,
   *   courseId: string,
   *   chapterId: string,
   *   title: string,
   *   description: string,
   *   durationMinutes: number,
   *   passingScorePercent: number,
   *   maxRetakes: number,
   *   status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED',
   *   totalQuestions: number,
   *   maxScore: number,
   *   createdAt: string
   * }>}
   */
  createQuiz: (data) => {
    return assessmentClient.post('/api/v1/instructor/quizzes', data);
  },

  /**
   * Xem chi tiết cấu hình và danh sách câu hỏi gán trong bài quiz (UC-INS-06)
   * Controller: InstructorQuizController.java -> GET /api/v1/instructor/quizzes/{id}
   * @param {string} quizId UUID bài thi
   * @returns {Promise<{
   *   id: string,
   *   courseId: string,
   *   chapterId: string,
   *   title: string,
   *   description: string,
   *   durationMinutes: number,
   *   passingScorePercent: number,
   *   maxRetakes: number,
   *   status: string,
   *   totalQuestions: number,
   *   maxScore: number,
   *   createdAt: string,
   *   questions: Array<{
   *     id: string,
   *     questionId: string,
   *     questionText: string,
   *     questionType: string,
   *     questionOrder: number,
   *     points: number,
   *     explanation: string,
   *     answers: Array<{ id: string, answerText: string, isCorrect: boolean, displayOrder: number }>
   *   }>
   * }>}
   */
  getInstructorQuizDetail: (quizId) => {
    return assessmentClient.get(`/api/v1/instructor/quizzes/${quizId}`);
  },

  /**
   * Cập nhật thông số bài quiz khi chưa đóng băng (DRAFT)
   * Controller: InstructorQuizController.java -> PUT /api/v1/instructor/quizzes/{id}
   * @param {string} quizId UUID bài thi
   * @param {{
   *   title: string,
   *   description?: string,
   *   durationMinutes?: number,
   *   passingScorePercent?: number,
   *   maxRetakes?: number,
   *   questionAssignments?: Array<{ questionId: string, questionOrder?: number, points?: number }>
   * }} data
   */
  updateQuiz: (quizId, data) => {
    return assessmentClient.put(`/api/v1/instructor/quizzes/${quizId}`, data);
  },

  /**
   * Đóng băng đề thi & Phát hành cho học viên làm bài (UC-INS-06)
   * Controller: InstructorQuizController.java -> POST /api/v1/instructor/quizzes/{id}/publish
   * @param {string} quizId UUID bài thi
   * @returns {Promise<{
   *   quizId: string,
   *   title: string,
   *   status: 'PUBLISHED',
   *   totalQuestions: number,
   *   maxScore: number,
   *   publishedAt: string
   * }>}
   */
  publishQuiz: (quizId) => {
    return assessmentClient.post(`/api/v1/instructor/quizzes/${quizId}/publish`);
  },

  /**
   * Xem báo cáo phổ điểm, tỷ lệ đạt và phân tích câu hỏi khó của bài quiz (UC-INS-10)
   * Controller: InstructorQuizController.java -> GET /api/v1/instructor/quizzes/{id}/analytics
   * @param {string} quizId UUID bài thi
   * @returns {Promise<{
   *   quizId: string,
   *   title: string,
   *   totalAttempts: number,
   *   totalPassed: number,
   *   passRatePercent: number,
   *   averageScorePercent: number,
   *   scoreDistribution: Record<string, number>,
   *   hardestQuestions: Array<{
   *     questionId: string,
   *     incorrectRatePercent: number
   *   }>
   * }>}
   */
  getQuizAnalytics: (quizId) => {
    return assessmentClient.get(`/api/v1/instructor/quizzes/${quizId}/analytics`);
  },

  // ==========================================
  // 5. Certificates & Cryptographic Verification
  // ==========================================

  /**
   * Thẩm định tính toàn vẹn của chứng chỉ số qua mã định danh hoặc hash Ed25519
   * @param {string} certCode
   */
  verifyCertificate: (certCode) => {
    return assessmentClient.get(`/api/v1/certificates/verify/${encodeURIComponent(certCode)}`).catch((err) => {
      if (err.response?.status === 404) {
        return assessmentClient.get(`/api/v1/certificates/${encodeURIComponent(certCode)}`);
      }
      throw err;
    });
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
   * @param {{ courseId: string, score: number }} payload
   */
  issueCertificate: (payload) => {
    return assessmentClient.post('/api/v1/certificates/issue', payload);
  },

  // ==========================================
  // 7. Backward-Compatibility & Helper Aliases
  // ==========================================

  /**
   * Lấy thông tin bài kiểm tra theo quizId (tương thích ngược)
   */
  getQuizById: (quizId) => {
    return assessmentService.getQuizOverview(quizId);
  },

  /**
   * Bắt đầu làm bài thi / lấy danh sách câu hỏi (tương thích ngược)
   */
  getQuizQuestions: (quizId) => {
    return assessmentService.startQuiz(quizId);
  },

  /**
   * Nộp bài thi (hỗ trợ cả quizId và attemptId để tương thích ngược)
   */
  submitQuizAttempt: (attemptIdOrQuizId, payload = {}) => {
    if (payload.answers && Array.isArray(payload.answers)) {
      return assessmentService.submitQuiz(attemptIdOrQuizId, payload);
    }
    const formattedAnswers = payload.answers
      ? Object.entries(payload.answers).map(([qId, val]) => ({
          questionId: qId,
          selectedAnswerIds: Array.isArray(val) ? val : [val]
        }))
      : [];
    return assessmentService.submitQuiz(attemptIdOrQuizId, { answers: formattedAnswers });
  },

  /**
   * Lấy lịch sử làm bài (tương thích ngược)
   */
  getQuizHistory: (quizId, params = {}) => {
    return assessmentService.getQuizAttemptsHistory(quizId, params);
  },

  /**
   * Lấy chi tiết kết quả một lần nộp bài (tương thích ngược)
   */
  getAttemptResult: (attemptId) => {
    return assessmentService.getAttemptDetail(attemptId);
  },

  /**
   * Tải lên câu hỏi hàng loạt bằng file CSV
   */
  uploadQuestionsCsv: (formData) => {
    return assessmentClient.post('/api/v1/instructor/questions/upload-csv', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  }
};

export { assessmentService };
export default assessmentService;
