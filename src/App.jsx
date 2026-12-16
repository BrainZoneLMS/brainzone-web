import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Toast from './components/common/Toast';
import RequireRoleRoute from './components/common/RequireRoleRoute';
import ErrorBoundary from './components/common/ErrorBoundary';
import { SYSTEM_ROLES } from './utils/roleRouting';

// Redirect tương thích ngược giữ nguyên query string (?id=...) và hash (#...)
const RedirectPreserve = ({ to }) => {
  const { search, hash } = useLocation();
  return <Navigate to={`${to}${search || ''}${hash || ''}`} replace />;
};

// 1. Common Pages
const HomePage = lazy(() => import('./pages/common/HomePage'));
const CoursesPage = lazy(() => import('./pages/common/CoursesPage'));
const CertificateVerifyPage = lazy(() => import('./pages/common/CertificateVerifyPage'));
const CourseDetailPage = lazy(() => import('./pages/common/CourseDetailPage'));
const LoginPage = lazy(() => import('./pages/common/LoginPage'));
const RegisterPage = lazy(() => import('./pages/common/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('./pages/common/ForgotPasswordPage'));

// 2. User Pages (Student)
const StudentDashboardPage = lazy(() => import('./pages/user/StudentDashboardPage'));
const LearnPlayerPage = lazy(() => import('./pages/user/LearnPlayerPage'));
const QuizRoomPage = lazy(() => import('./pages/user/QuizRoomPage'));

// 3. Instructor Pages
const InstructorStudioPage = lazy(() => import('./pages/instructor/InstructorStudioPage'));

// 4. Admin Pages
const AdminConsolePage = lazy(() => import('./pages/admin/AdminConsolePage'));

// Page Loader
const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-white text-navy-900">
    <div className="flex flex-col items-center gap-3">
      <div className="w-10 h-10 border-4 border-[#ECECF1] border-t-brand-500 rounded-full animate-spin"></div>
      <span className="text-sm font-semibold text-[#6E6E7A]">Đang tải dữ liệu...</span>
    </div>
  </div>
);

export default function App() {
  return (
    <ErrorBoundary>
      <Toast />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Common Routes (Canonical English URLs) */}
          <Route path="/" element={<HomePage />} />
          <Route path="/courses" element={<CoursesPage />} />
          <Route path="/course-detail" element={<CourseDetailPage />} />
          <Route path="/certificate-verify" element={<CertificateVerifyPage />} />

          {/* User Routes: Auth */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />

          {/* User Routes: Student Learning & Quiz */}
          <Route
            path="/student-dashboard"
            element={
              <RequireRoleRoute allowedRoles={[SYSTEM_ROLES.STUDENT]}>
                <StudentDashboardPage />
              </RequireRoleRoute>
            }
          />
          <Route
            path="/learn-player"
            element={
              <RequireRoleRoute allowedRoles={[SYSTEM_ROLES.STUDENT, SYSTEM_ROLES.INSTRUCTOR, SYSTEM_ROLES.ADMIN]} allowPreviewQuery>
                <LearnPlayerPage />
              </RequireRoleRoute>
            }
          />
          <Route
            path="/quiz-room"
            element={
              <RequireRoleRoute allowedRoles={[SYSTEM_ROLES.STUDENT]}>
                <QuizRoomPage />
              </RequireRoleRoute>
            }
          />

          {/* Instructor Studio */}
          <Route
            path="/instructor-studio"
            element={
              <RequireRoleRoute allowedRoles={[SYSTEM_ROLES.INSTRUCTOR]}>
                <InstructorStudioPage />
              </RequireRoleRoute>
            }
          />

          {/* Admin Console */}
          <Route
            path="/admin-console"
            element={
              <RequireRoleRoute allowedRoles={[SYSTEM_ROLES.ADMIN]}>
                <AdminConsolePage />
              </RequireRoleRoute>
            }
          />

          {/* Legacy & Alias Redirects (giữ tương thích ngược, thống nhất về 1 URL chuẩn) */}
          <Route path="/index.html" element={<RedirectPreserve to="/" />} />
          <Route path="/khoa-hoc" element={<RedirectPreserve to="/courses" />} />
          <Route path="/khoa-hoc.html" element={<RedirectPreserve to="/courses" />} />
          <Route path="/courses.html" element={<RedirectPreserve to="/courses" />} />
          <Route path="/course-detail.html" element={<RedirectPreserve to="/course-detail" />} />
          <Route path="/certificate-verify.html" element={<RedirectPreserve to="/certificate-verify" />} />
          <Route path="/login.html" element={<RedirectPreserve to="/login" />} />
          <Route path="/register.html" element={<RedirectPreserve to="/register" />} />
          <Route path="/forgot-password.html" element={<RedirectPreserve to="/forgot-password" />} />
          <Route path="/student-dashboard.html" element={<RedirectPreserve to="/student-dashboard" />} />
          <Route path="/learn-player.html" element={<RedirectPreserve to="/learn-player" />} />
          <Route path="/quiz-room.html" element={<RedirectPreserve to="/quiz-room" />} />
          <Route path="/instructor-studio.html" element={<RedirectPreserve to="/instructor-studio" />} />
          <Route path="/admin" element={<RedirectPreserve to="/admin-console" />} />
          <Route path="/admin/console" element={<RedirectPreserve to="/admin-console" />} />
          <Route path="/admin-console.html" element={<RedirectPreserve to="/admin-console" />} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}
