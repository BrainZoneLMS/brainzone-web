import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Toast from './components/common/Toast';

// 1. Common Pages
const HomePage = lazy(() => import('./pages/common/HomePage'));
const CertificateVerifyPage = lazy(() => import('./pages/common/CertificateVerifyPage'));
const CourseDetailPage = lazy(() => import('./pages/common/CourseDetailPage'));

// 2. User Pages (Auth & Student)
const LoginPage = lazy(() => import('./pages/user/LoginPage'));
const RegisterPage = lazy(() => import('./pages/user/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('./pages/user/ForgotPasswordPage'));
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
    <>
      <Toast />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Common Routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/index.html" element={<HomePage />} />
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
          <Route path="/student-dashboard" element={<StudentDashboardPage />} />
          <Route path="/student-dashboard.html" element={<StudentDashboardPage />} />
          <Route path="/learn-player" element={<LearnPlayerPage />} />
          <Route path="/learn-player.html" element={<LearnPlayerPage />} />
          <Route path="/quiz-room" element={<QuizRoomPage />} />
          <Route path="/quiz-room.html" element={<QuizRoomPage />} />

          {/* Instructor Studio */}
          <Route path="/instructor-studio" element={<InstructorStudioPage />} />
          <Route path="/instructor-studio.html" element={<InstructorStudioPage />} />

          {/* Admin Console */}
          <Route path="/admin-console" element={<AdminConsolePage />} />
          <Route path="/admin-console.html" element={<AdminConsolePage />} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </>
  );
}
