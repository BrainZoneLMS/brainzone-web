import React, { Suspense, lazy, useEffect } from 'react';
import { Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import Header from './components/common/Header';
import Toast from './components/common/Toast';
import IntroCurtain from './components/common/IntroCurtain';
import RequireRoleRoute from './components/common/RequireRoleRoute';
import ErrorBoundary from './components/common/ErrorBoundary';
import { SYSTEM_ROLES } from './utils/roleRouting';
import { routeLoaders } from './utils/routePrefetch';

// Redirect tương thích ngược giữ nguyên query string (?id=...) và hash (#...)
const RedirectPreserve = ({ to }) => {
  const { search, hash } = useLocation();
  return <Navigate to={`${to}${search || ''}${hash || ''}`} replace />;
};

// 1. Common Pages
const HomePage = lazy(routeLoaders.home);
const CoursesPage = lazy(routeLoaders.courses);
const AboutPage = lazy(routeLoaders.about);
const CertificateVerifyPage = lazy(routeLoaders.certificateVerify);
const CourseDetailPage = lazy(routeLoaders.courseDetail);
const LoginPage = lazy(routeLoaders.login);
const RegisterPage = lazy(routeLoaders.register);
const ForgotPasswordPage = lazy(routeLoaders.forgotPassword);

// 2. User Pages (Student)
const StudentDashboardPage = lazy(routeLoaders.studentDashboard);
const CheckoutPage = lazy(routeLoaders.checkout);
const LearnPlayerPage = lazy(routeLoaders.learnPlayer);
const QuizRoomPage = lazy(routeLoaders.quizRoom);

// 3. Instructor Pages
const InstructorStudioPage = lazy(routeLoaders.instructorStudio);

// 4. Admin Pages
const AdminConsolePage = lazy(routeLoaders.adminConsole);

// Top Progress Bar gọn nhẹ khi tải lazy chunk (PA1 — tránh giật spinner toàn màn hình)
const TopRouteProgressBar = () => (
  <div className="fixed top-0 inset-x-0 z-[200] h-[3px] bg-[#FDECEB] overflow-hidden pointer-events-none" role="progressbar" aria-label="Đang tải trang">
    <div className="h-full w-1/2 bg-[#E5382E] bz-top-progress-bar" />
  </div>
);

// Tự cuộn lên đầu trang khi đổi route (giữ nguyên hành vi cuộn tới #hash nếu có)
function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const id = hash.slice(1);
      const timer = setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      }, 80);
      return () => clearTimeout(timer);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
    return undefined;
  }, [pathname, hash]);
  return null;
}

const FADE_RISE_PATHS = new Set(['/', '/courses', '/about', '/course-detail', '/certificate-verify', '/student-dashboard', '/checkout']);
const QUICK_FADE_PATHS = new Set(['/login', '/register', '/forgot-password']);

// Hiệu ứng chuyển trang có chọn lọc theo nhóm route (PA1)
function RouteTransitionWrapper({ children }) {
  const { pathname, state } = useLocation();
  const isViewTransition = Boolean(state?.vt);

  if (isViewTransition) {
    return <>{children}</>;
  }
  if (FADE_RISE_PATHS.has(pathname)) {
    return (
      <div key={pathname} className="bz-page-enter flex-1 flex flex-col min-w-0">
        {children}
      </div>
    );
  }
  if (QUICK_FADE_PATHS.has(pathname)) {
    return (
      <div key={pathname} className="bz-page-fade flex-1 flex flex-col min-w-0">
        {children}
      </div>
    );
  }
  return <>{children}</>;
}

// Layout dùng chung: giữ <Header /> cố định, không hủy/tạo lại khi đổi trang
function MainLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header />
      <Suspense fallback={<TopRouteProgressBar />}>
        <RouteTransitionWrapper>
          <Outlet />
        </RouteTransitionWrapper>
      </Suspense>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <IntroCurtain />
      <Toast />
      <ScrollToTop />
      <Suspense fallback={<TopRouteProgressBar />}>
        <Routes>
          {/* Nhóm trang dùng chung Header cố định */}
          <Route element={<MainLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/courses" element={<CoursesPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/course-detail" element={<CourseDetailPage />} />
            <Route path="/certificate-verify" element={<CertificateVerifyPage />} />
            <Route
              path="/checkout"
              element={
                <RequireRoleRoute allowedRoles={[SYSTEM_ROLES.STUDENT, SYSTEM_ROLES.INSTRUCTOR, SYSTEM_ROLES.ADMIN]}>
                  <CheckoutPage />
                </RequireRoleRoute>
              }
            />
          </Route>

          {/* User Routes: Auth */}
          <Route
            path="/login"
            element={
              <RouteTransitionWrapper>
                <LoginPage />
              </RouteTransitionWrapper>
            }
          />
          <Route
            path="/register"
            element={
              <RouteTransitionWrapper>
                <RegisterPage />
              </RouteTransitionWrapper>
            }
          />
          <Route
            path="/forgot-password"
            element={
              <RouteTransitionWrapper>
                <ForgotPasswordPage />
              </RouteTransitionWrapper>
            }
          />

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
          <Route path="/ve-chung-toi" element={<RedirectPreserve to="/about" />} />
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
