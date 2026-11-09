import axiosClientApi from './axiosClientApi';

/**
 * =========================================================================
 * Assessment Service API
 * Quản lý bài kiểm tra trắc nghiệm (Quiz), ngân hàng câu hỏi, chấm điểm
 * và phát hành chứng chỉ số Ed25519
 * (File để trống sẵn sàng bổ sung endpoint sau này)
 * =========================================================================
 */

const assessmentService = {
  // TODO: Bổ sung các endpoint của Assessment Service khi có tài liệu đặc tả
  // Ví dụ:
  // getQuizById: (quizId) => axiosClientApi.get(`/api/v1/assessments/quizzes/${quizId}`),
  // submitQuizAttempt: (quizId, answers) => axiosClientApi.post(`/api/v1/assessments/quizzes/${quizId}/submit`, { answers }),
  // verifyCertificate: (certCode) => axiosClientApi.get(`/api/v1/certificates/verify/${certCode}`),
};

export default assessmentService;
