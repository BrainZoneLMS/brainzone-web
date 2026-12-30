/**
 * Lazy Route Loaders & Hover Prefetch Helper
 * Dùng chung cho React.lazy trong App.jsx và preload chunk khi hover link (PA3).
 */

export const routeLoaders = {
  home: () => import('../pages/common/HomePage'),
  courses: () => import('../pages/common/CoursesPage'),
  about: () => import('../pages/common/AboutPage'),
  courseDetail: () => import('../pages/common/CourseDetailPage'),
  certificateVerify: () => import('../pages/common/CertificateVerifyPage'),
  login: () => import('../pages/common/LoginPage'),
  register: () => import('../pages/common/RegisterPage'),
  forgotPassword: () => import('../pages/common/ForgotPasswordPage'),
  studentDashboard: () => import('../pages/user/StudentDashboardPage'),
  checkout: () => import('../pages/user/CheckoutPage'),
  learnPlayer: () => import('../pages/user/LearnPlayerPage'),
  quizRoom: () => import('../pages/user/QuizRoomPage'),
  instructorStudio: () => import('../pages/instructor/InstructorStudioPage'),
  adminConsole: () => import('../pages/admin/AdminConsolePage')
};

const PATH_TO_LOADER_KEY = {
  '/': 'home',
  '/courses': 'courses',
  '/about': 'about',
  '/course-detail': 'courseDetail',
  '/certificate-verify': 'certificateVerify',
  '/login': 'login',
  '/register': 'register',
  '/forgot-password': 'forgotPassword',
  '/student-dashboard': 'studentDashboard',
  '/checkout': 'checkout',
  '/learn-player': 'learnPlayer',
  '/quiz-room': 'quizRoom',
  '/instructor-studio': 'instructorStudio',
  '/admin-console': 'adminConsole'
};

const prefetchedKeys = new Set();

export function prefetchRoute(pathOrKey) {
  if (!pathOrKey || typeof pathOrKey !== 'string') return;
  const cleanPath = pathOrKey.split('?')[0].split('#')[0];
  const loaderKey = PATH_TO_LOADER_KEY[cleanPath] || pathOrKey;
  if (prefetchedKeys.has(loaderKey)) return;
  const loader = routeLoaders[loaderKey];
  if (typeof loader === 'function') {
    prefetchedKeys.add(loaderKey);
    loader().catch(() => {
      prefetchedKeys.delete(loaderKey);
    });
  }
}
