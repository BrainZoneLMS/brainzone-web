import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Toast from './components/common/Toast';
import RequireRoleRoute from './components/common/RequireRoleRoute';
import ErrorBoundary from './components/common/ErrorBoundary';
import { SYSTEM_ROLES } from './utils/roleRouting';

// 1. Common Pages
const HomePage = lazy(() => import('./pages/common/HomePage'));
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
          {/* Common Routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/index.html" element={<HomePage />} />
          <Route path="/khoa-hoc" element={<HomePage defaultView="courses" />} />
          <Route path="/khoa-hoc.html" element={<HomePage defaultView="courses" />} />
          <Route path="/courses" element={<HomePage defaultView="courses" />} />
          <Route path="/courses.html" element={<HomePage defaultView="courses" />} />
          <Route path="/course-detail" element={<CourseDetailPage />} />
          <Route path="/course-detail.html" element={<CourseDetailPage />} />
          <Route path="/certificate-verify" element={<CertificateVerifyPage />} />
          <Route path="/certificate-verify.html" element={<CertificateVerifyPage />} />

          {/* User Routes: Auth */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/login.html" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/register.html" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/forgot-password.html" element={<ForgotPasswordPage />} />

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
            path="/student-dashboard.html"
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
            path="/learn-player.html"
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
          <Route
            path="/quiz-room.html"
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
          <Route
            path="/instructor-studio.html"
            element={
              <RequireRoleRoute allowedRoles={[SYSTEM_ROLES.INSTRUCTOR]}>
                <InstructorStudioPage />
              </RequireRoleRoute>
            }
          />

          {/* Admin Console */}
          <Route path="/admin/console" element={<Navigate to="/admin-console" replace />} />
          <Route path="/admin" element={<Navigate to="/admin-console" replace />} />
          <Route
            path="/admin-console"
            element={
              <RequireRoleRoute allowedRoles={[SYSTEM_ROLES.ADMIN]}>
                <AdminConsolePage />
              </RequireRoleRoute>
            }
          />
          <Route
            path="/admin-console.html"
            element={
              <RequireRoleRoute allowedRoles={[SYSTEM_ROLES.ADMIN]}>
                <AdminConsolePage />
              </RequireRoleRoute>
            }
          />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}
