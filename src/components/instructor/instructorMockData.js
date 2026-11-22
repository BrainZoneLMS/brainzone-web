// =========================================================================
// INSTRUCTOR STUDIO FORMATTING HELPERS & CHART METRICS
// (Dữ liệu khóa học, giáo trình, câu hỏi tải trực tiếp từ Backend Microservices)
// =========================================================================

export const INITIAL_INSTRUCTOR_COURSES = [];
export const INITIAL_COURSE_DATA = { title: '', modules: [] };
export const INITIAL_QUESTION_BANK = [];
export const INITIAL_QA_THREADS = [];
export const INITIAL_ANNOUNCEMENTS = [];
export const MOCK_STUDENT_ATTEMPTS = [];
export const INITIAL_QA_ITEMS = [];

export const ANALYTICS_CHART_DATA = {
  '7d': {
    labels: ['T2 (08/11)', 'T3 (09/11)', 'T4 (10/11)', 'T5 (11/11)', 'T6 (12/11)', 'T7 (13/11)', 'CN (14/11)'],
    completions: [142, 168, 185, 210, 195, 240, 228],
    quizPassRate: [82, 85, 84, 88, 86, 91, 89]
  },
  '30d': {
    labels: ['01/10', '04/10', '07/10', '10/10', '13/10', '16/10', '19/10', '22/10', '25/10', '28/10', '31/10'],
    completions: [110, 128, 145, 172, 160, 198, 215, 205, 230, 245, 238],
    quizPassRate: [79, 81, 83, 85, 84, 86, 88, 87, 89, 90, 89]
  },
  '90d': {
    labels: ['Tháng 8', 'Giữa T8', 'Tháng 9', 'Giữa T9', 'Tháng 10', 'Giữa T10', 'Tháng 11'],
    completions: [850, 980, 1120, 1250, 1420, 1580, 1690],
    quizPassRate: [76, 78, 82, 84, 86, 88, 89]
  },
  'all': {
    labels: ['Q1/2026', 'Q2/2026', 'Q3/2026', 'Q4/2026'],
    completions: [2400, 3850, 5200, 6800],
    quizPassRate: [75, 80, 85, 89]
  }
};
