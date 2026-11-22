import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import '../../styles/student-dashboard.css';
import { useAuth, useEnrollment } from '../../hooks';
import { tokenStorage } from '../../api/axiosClientApi';
import { resolveAvatarUrl } from '../../api/auth-service';
import assessmentService from '../../api/assessment-service';
import enrollmentService from '../../api/enrollment-service';
import ProfileModal from '../../components/common/ProfileModal';
import NotificationCenter from '../../components/common/NotificationCenter';
import RoleSwitcher from '../../components/common/RoleSwitcher';
import { StatCard, EnrolledCourseCard, CertificateCard } from '../../components/cards';
import {
  extractRolesFromToken,
  getRoleRedirectPath,
  hasRequiredRole,
  SYSTEM_ROLES,
} from '../../utils/roleRouting';

// Dữ liệu mẫu học viên mặc định
const DEFAULT_ENROLLED_COURSES = [
  {
    id: 'c1',
    courseId: 'c-01',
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
    id: 'c2',
    courseId: 'c-02',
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
    id: 'c3',
    courseId: 'c-03',
    title: 'Thiết Kế Hệ Thống Event-Driven Với Apache Kafka Chuyên Sâu',
    instructor: 'Kỹ sư Vũ Hải Đăng',
    status: 'in_progress',
    progress: 30,
    hoursStudied: '12h / 40h',
    nextLesson: '2.1 Kafka Partitioning & Producer Idempotence',
    lastActive: '1 ngày trước',
    category: 'Event-Driven',
    badge: 'ĐANG HỌC DỞ'
  },
  {
    id: 'c4',
    courseId: 'c-07',
    title: 'Tối Ưu Hiệu Năng CSDL PostgreSQL Cho Hệ Thống Triệu Bản Ghi',
    instructor: 'TS. Nguyễn Hoàng Nam',
    status: 'in_progress',
    progress: 10,
    hoursStudied: '4h / 36h',
    nextLesson: '1.3 Deep Dive B-Tree Index & EXPLAIN ANALYZE',
    lastActive: '3 ngày trước',
    category: 'Database',
    badge: 'MỚI BẮT ĐẦU'
  }
];

export default function StudentDashboardPage() {
  const navigate = useNavigate();

  // Auth Hook
  const { user, fetchMe } = useAuth();
  // Enrollment Hook
  const { enrollments, fetchMyEnrollments } = useEnrollment();

  // Profile Modal State
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [profileModalTab, setProfileModalTab] = useState('info');

  // Dashboard Tabs & View State
  const [activeTab, setActiveTab] = useState('courses'); // 'courses' | 'certs' | 'notes'
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [courseSearch, setCourseSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'in_progress' | 'completed'
  const [sortOption, setSortOption] = useState('recent'); // 'recent' | 'progress_desc' | 'progress_asc' | 'title_asc'
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 4;

  // Custom Detail Modals State
  const [progressModal, setProgressModal] = useState({ isOpen: false, course: null });
  const [certIncompleteCourseId, setCertIncompleteCourseId] = useState(null);
  const [certIncompleteModalOpen, setCertIncompleteModalOpen] = useState(false);
  const [certPreviewModal, setCertPreviewModal] = useState({
    isOpen: false,
    certCode: 'LMS-CERT-2026-8821',
    courseTitle: 'Distributed Tracing & Observability với OpenTelemetry & Grafana'
  });

  // Authentication & Role Enforcement
  const hasFetchedRef = useRef(false);
  useEffect(() => {
    const token = tokenStorage.getAccessToken();
    if (!token) {
      if (typeof window.showToast === 'function') {
        window.showToast('Yêu cầu xác thực', 'Vui lòng đăng nhập để truy cập Góc học tập cá nhân.', 'warning');
      }
      navigate('/login', { replace: true });
      return;
    }
    const currentRoles = extractRolesFromToken(token, user || tokenStorage.getCurrentUser());
    if (currentRoles.length > 0 && !hasRequiredRole(currentRoles, [SYSTEM_ROLES.STUDENT])) {
      if (typeof window.showToast === 'function') {
        window.showToast('Điều hướng theo vai trò', 'Tài khoản của bạn được chuyển về đúng không gian làm việc theo vai trò.', 'warning');
      }
      navigate(getRoleRedirectPath(currentRoles), { replace: true });
      return;
    }
    if (!hasFetchedRef.current) {
      hasFetchedRef.current = true;
      fetchMe();
      fetchMyEnrollments().catch(() => {});
    }
  }, [fetchMe, fetchMyEnrollments, navigate, user]);

  const displayName = user?.fullName || 'Học viên';
  const firstName = displayName.split(' ').slice(-1)[0] || 'Học viên';
  const userBio = user?.bio || 'Học viên BrainZone LMS';
  const userCode = user?.userId ? '#' + user.userId.slice(0, 8).toUpperCase() : '#STU-MEMBER';
  const userEmail = user?.email || '';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .slice(-2)
    .join('')
    .toUpperCase() || 'HV';

  // Base list of enrolled courses: lấy từ backend enrollments
  const baseCourses = useMemo(() => {
    return enrollments || [];
  }, [enrollments]);
  const enrolledCourses = baseCourses;

  // Filtered & Sorted Enrolled Courses
  const filteredCourses = useMemo(() => {
    return baseCourses.filter((course) => {
      // Search
      if (courseSearch.trim()) {
        const q = courseSearch.toLowerCase().trim();
        const matchTitle = (course.title || '').toLowerCase().includes(q);
        const matchInst = (course.instructor || '').toLowerCase().includes(q);
        if (!matchTitle && !matchInst) return false;
      }
      // Status
      if (statusFilter === 'in_progress') {
        return course.status === 'in_progress' || (course.progress < 100);
      }
      if (statusFilter === 'completed') {
        return course.status === 'completed' || (course.progress >= 100);
      }
      return true;
    }).sort((a, b) => {
      if (sortOption === 'progress_desc') return (b.progress || 0) - (a.progress || 0);
      if (sortOption === 'progress_asc') return (a.progress || 0) - (b.progress || 0);
      if (sortOption === 'title_asc') return (a.title || '').localeCompare(b.title || '');
      return 0; // 'recent'
    });
  }, [baseCourses, courseSearch, statusFilter, sortOption]);

  // Paginated Courses
  const totalPages = Math.ceil(filteredCourses.length / ITEMS_PER_PAGE) || 1;
  const paginatedCourses = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredCourses.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredCourses, currentPage]);

  const handleOpenProgressModal = async (course) => {
    setProgressModal({ isOpen: true, course, loading: false });
    try {
      const cId = course?.courseId || course?.id;
      if (cId) {
        const res = await enrollmentService.getCourseProgress(cId);
        const data = res?.data || res;
        if (data) {
          setProgressModal({ isOpen: true, course: { ...course, ...data }, loading: false });
        }
      }
    } catch (err) {
      console.warn('[handleOpenProgressModal] getCourseProgress fallback:', err.message);
    }
  };

  const handleOpenCertPreview = (certCode, courseTitle) => {
    setCertPreviewModal({
      isOpen: true,
      certCode: certCode || 'LMS-CERT-2026-8821',
      courseTitle: courseTitle || 'Distributed Tracing & Observability với OpenTelemetry & Grafana'
    });
  };

  // Certificate Management & Backend API Integration (mục 5.1 & STT 8, 9, 10)
  const [certificatesList, setCertificatesList] = useState([]);
  const [certificatesLoading, setCertificatesLoading] = useState(false);

  const fetchCertificates = useCallback(async () => {
    setCertificatesLoading(true);
    try {
      // Lấy danh sách khóa học hoàn thành từ Enrollment Service (STT 8: GET /api/v1/me/enrollments)
      const res = await enrollmentService.getMyEnrollments({ status: 'COMPLETED' });
      const list = res?.content || res?.data?.content || res?.data || (Array.isArray(res) ? res : []);
      const completed = (Array.isArray(list) ? list : []).filter(
        (e) => e.status === 'COMPLETED' || e.progressPercent >= 100 || e.certificateUuid
      );
      setCertificatesList(completed);
    } catch (err) {
      console.warn('[fetchCertificates] enrollmentService.getMyEnrollments error:', err.message);
      setCertificatesList([]);
    } finally {
      setCertificatesLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'certs') {
      fetchCertificates();
    }
  }, [activeTab, fetchCertificates]);

  // Tải bản in PDF chứng chỉ số qua Enrollment Service (STT 10: GET /api/v1/certificates/{certificateUuid}/download)
  const handleDownloadCertPdf = useCallback(async (certCode, courseTitle) => {
    const code = certCode || 'LMS-CERT-2026-8821';
    if (typeof window.showToast === 'function') {
      window.showToast('Tải chứng chỉ PDF', `Đang kết nối xuất chứng chỉ ${code}...`, 'info');
    }
    try {
      const res = await enrollmentService.downloadCertificate(code);
      const blob = res instanceof Blob ? res : new Blob([res], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Certificate_${code}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      if (typeof window.showToast === 'function') {
        window.showToast('Tải thành công', `Đã lưu bản in chứng chỉ PDF cho "${courseTitle || code}".`, 'success');
      }
    } catch (err) {
      console.warn('[handleDownloadCertPdf] Thử mở link trực tiếp:', err.message);
      try {
        const directUrl = enrollmentService.getCertificateDownloadUrl(code);
        window.open(directUrl, '_blank');
      } catch {
        navigate(`/certificate-verify?cert=${encodeURIComponent(code)}`);
      }
    }
  }, [navigate]);

  // Danh sách chứng chỉ hợp lệ (kết hợp backend certificates và completed enrollments)
  const displayCertificates = useMemo(() => {
    if (certificatesList && certificatesList.length > 0) {
      return certificatesList.map((c) => ({
        certCode: c.certificateUuid || c.certCode || c.code || 'LMS-CERT-2026-8821',
        courseTitle: c.courseTitle || c.courseName || 'Khóa học hoàn thành',
        issuedDate: c.issuedAt ? new Date(c.issuedAt).toLocaleDateString('vi-VN') : (c.issuedDate || '18/09/2026'),
        status: 'verified',
        score: c.score || 92,
        signature: c.signature || c.verificationHash || '4f8a92bc71e3...d82a10c9e'
      }));
    }
    const completedFromEnrollments = (enrollments || [])
      .filter((e) => e.status === 'COMPLETED' || e.progress >= 100 || e.certificateUuid)
      .map((e) => ({
        certCode: e.certificateUuid || `LMS-CERT-2026-${e.courseId ? String(e.courseId).slice(-4) : '8821'}`,
        courseTitle: e.title || e.courseTitle || 'Khóa học hoàn thành',
        issuedDate: e.completedAt ? new Date(e.completedAt).toLocaleDateString('vi-VN') : '18/09/2026',
        status: 'verified',
        score: e.finalScore || 92,
        signature: '4f8a92bc71e3...d82a10c9e'
      }));

    if (completedFromEnrollments.length > 0) {
      return completedFromEnrollments;
    }

    return [];
  }, [certificatesList, enrollments]);

  // Khóa học đang học chờ điều kiện cấp chứng chỉ
  const pendingCertCourses = useMemo(() => {
    const inProgress = (enrollments || []).filter(
      (e) => e.status !== 'COMPLETED' && (e.progress || 0) < 100
    );
    if (inProgress.length > 0) {
      return inProgress.slice(0, 2);
    }
    return [];
  }, [enrollments]);

  // Tổng hợp ghi chú từ localStorage hoặc dữ liệu mẫu
  const studentNotes = useMemo(() => {
    const aggregated = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('brainzone_notes_')) {
          const raw = localStorage.getItem(key);
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            aggregated.push(...parsed);
          }
        }
      }
    } catch {
      // Fallback nếu storage không khả dụng
    }
    if (aggregated.length > 0) {
      return aggregated;
    }
    return [
      {
        id: 'n-default-1',
        title: 'Compensating Transaction trong Saga Orchestration',
        courseTitle: 'Thiết Kế Kiến Trúc Microservices Chịu Tải Cao',
        lessonTitle: 'Bài 3.2',
        time: '04:15',
        seconds: 255,
        text: 'Lưu ý: Không thể rollback trực tiếp DB của service khác, bắt buộc dispatch semantic compensation qua message broker.'
      },
      {
        id: 'n-default-2',
        title: 'Context Propagation qua OpenTelemetry Header (traceparent)',
        courseTitle: 'Distributed Tracing & Observability',
        lessonTitle: 'Bài 4.1',
        time: '12:40',
        seconds: 760,
        text: 'Header W3C Trace Context chuẩn gồm 4 trường: version, trace-id, parent-id/span-id, trace-flags.'
      }
    ];
  }, []);

  return (
    <div className="studentdashboardpage-wrapper h-[100dvh] max-h-[100dvh] flex flex-col bg-white text-[#17171C] font-sans antialiased overflow-hidden">
      {/* React Profile & Security Settings Modal */}
      <ProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        initialTab={profileModalTab}
      />

      {/* Top Global Navigation Header */}
      <header className="shrink-0 h-20 bg-white/95 backdrop-blur border-b border-[#ECECF1] shadow-xs z-50 w-full">
        <div className="wrap h-20 flex items-center justify-between gap-6">
          {/* Brand Logo & Mobile Trigger */}
          <div className="flex items-center gap-3 shrink-0">
            <Link to="/" className="flex items-center shrink-0" aria-label="BrainZone LMS">
              <img
                src="https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/icon-header.png"
                alt="BrainZone LMS"
                className="h-12 sm:h-14 w-auto object-contain"
              />
            </Link>
            <button
              type="button"
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="lg:hidden p-2 rounded-xl hover:bg-[#FDECEB] hover:text-[#E5382E] cursor-pointer"
              aria-label="Mở menu"
            >
              <span className="material-symbols-outlined text-2xl">menu</span>
            </button>
          </div>

          {/* Main Navigation Links */}
          <nav className="hidden md:flex items-center gap-8" id="mainNav">
            <Link to="/#trang-chu" className="navlink text-base">Trang chủ</Link>
            <Link to="/#khoa-hoc" className="navlink text-base">Khóa học</Link>
            <Link to="/student-dashboard" className="navlink text-base active text-[#E5382E] font-bold">Góc học tập</Link>
            <Link to="/certificate-verify" className="navlink text-base">Thẩm định chứng chỉ</Link>
            <Link to="/#lien-he" className="navlink text-base">Liên hệ</Link>
          </nav>

          {/* Action Area */}
          <div className="flex items-center gap-3.5">
            <NotificationCenter
              variant="default"
              buttonClassName="tactile-btn relative p-2.5 rounded-xl border border-[#ECECF1] bg-[#F7F7F9] hover:bg-slate-100 text-[#17171C] transition-colors cursor-pointer flex items-center justify-center"
              iconClassName="text-xl text-[#6E6E7A]"
              badgeSizeClassName="min-w-[18px] h-[18px] text-[10px]"
            />

            <RoleSwitcher
              currentRole={SYSTEM_ROLES.STUDENT}
              buttonLabel="Học viên"
              buttonClassName="tactile-btn flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold rounded-xl border border-[#ECECF1] bg-[#F7F7F9] hover:bg-slate-100 text-[#17171C] transition-colors cursor-pointer"
            />

            <button
              type="button"
              onClick={() => {
                setProfileModalTab('info');
                setIsProfileModalOpen(true);
              }}
              className="tactile-btn flex items-center gap-2 p-1.5 sm:px-3 sm:py-2 rounded-xl border border-[#ECECF1] bg-[#F7F7F9] hover:bg-slate-100 cursor-pointer"
              title="Mở hồ sơ cá nhân & cài đặt bảo mật"
            >
              <div className="w-8 h-8 rounded-full bg-[#E5382E] text-white flex items-center justify-center font-bold text-xs overflow-hidden shrink-0">
                {user?.avatarUrl ? (
                  <img src={resolveAvatarUrl(user.avatarUrl)} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  initials
                )}
              </div>
              <span className="hidden sm:inline text-base font-bold text-[#17171C]">{displayName}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Dashboard Body */}
      <div className="flex-1 flex w-full min-h-0 overflow-hidden relative">
        {/* Mobile Sidebar Backdrop */}
        {isSidebarOpen && (
          <div
            onClick={() => setIsSidebarOpen(false)}
            className="lg:hidden fixed inset-0 bg-slate-900/40 z-35 backdrop-blur-xs transition-opacity"
          />
        )}

        {/* Sidebar */}
        <aside
          id="sidebar"
          className={`${
            isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          } fixed lg:static inset-y-0 left-0 w-64 bg-white border-r border-[#F1DAD8] flex flex-col h-full overflow-y-auto custom-scrollbar select-none z-40 transition-transform duration-200 shrink-0`}
        >
          {/* User Profile Summary */}
          <div
            onClick={() => {
              setProfileModalTab('info');
              setIsProfileModalOpen(true);
            }}
            className="p-3.5 flex items-center gap-3 border-b border-[#F1DAD8] cursor-pointer hover:bg-slate-50 transition-colors shrink-0"
            title="Mở hồ sơ cá nhân & cài đặt bảo mật"
          >
            <div className="w-10 h-10 rounded-xl bg-[#E5382E] text-white flex items-center justify-center font-bold text-sm shadow-2xs overflow-hidden shrink-0">
              {user?.avatarUrl ? (
                <img src={resolveAvatarUrl(user.avatarUrl)} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                initials
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-bold text-[#0E1424] truncate leading-tight">{displayName}</div>
              <div className="text-xs text-[#6E6E7A] truncate mt-0.5">{userBio}</div>
              <div className="text-[11px] text-[#A6A6B0] font-mono truncate">
                {userCode} {userEmail ? `• ${userEmail}` : ''}
              </div>
            </div>
          </div>

          {/* Navigation Items */}
          <nav className="p-3 space-y-1" aria-label="Góc học tập">
            <button
              type="button"
              onClick={() => {
                setActiveTab('courses');
                setIsSidebarOpen(false);
              }}
              className={`side-item w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                activeTab === 'courses' ? 'is-active bg-[#FDECEB] text-[#E5382E] font-bold' : 'text-[#6E6E7A] hover:bg-slate-50'
              }`}
            >
              <span className="material-symbols-outlined text-lg shrink-0">school</span>
              <span className="truncate min-w-0 flex-1 text-left">Khóa học của tôi</span>
              <span className="side-count px-2 py-0.5 rounded-full text-[10px] font-mono bg-slate-100 text-slate-700">
                {baseCourses.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('certs');
                setIsSidebarOpen(false);
              }}
              className={`side-item w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                activeTab === 'certs' ? 'is-active bg-[#FDECEB] text-[#E5382E] font-bold' : 'text-[#6E6E7A] hover:bg-slate-50'
              }`}
            >
              <span className="material-symbols-outlined text-lg shrink-0">workspace_premium</span>
              <span className="truncate min-w-0 flex-1 text-left">Kho chứng chỉ số</span>
              <span className="side-count px-2 py-0.5 rounded-full text-[10px] font-mono bg-slate-100 text-slate-700">
                1
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('notes');
                setIsSidebarOpen(false);
              }}
              className={`side-item w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                activeTab === 'notes' ? 'is-active bg-[#FDECEB] text-[#E5382E] font-bold' : 'text-[#6E6E7A] hover:bg-slate-50'
              }`}
            >
              <span className="material-symbols-outlined text-lg shrink-0">edit_note</span>
              <span className="truncate min-w-0 flex-1 text-left">Ghi chú tổng hợp</span>
              <span className="side-count px-2 py-0.5 rounded-full text-[10px] font-mono bg-slate-100 text-slate-700">
                2
              </span>
            </button>
          </nav>

          {/* Sidebar Mascot Video */}
          <div className="flex-1 min-h-0 p-3 flex items-end">
            <video
              className="sidebar-video w-full max-h-full object-contain rounded-xl"
              src="https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/VIDEO/learning.webm"
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              aria-hidden="true"
            />
          </div>

          <footer className="p-4 text-center text-xs text-[#A6A6B0]">
            © Học cùng BrainZone nhé!
          </footer>
        </aside>

        {/* Main Content Area */}
        <main id="appMain" className="flex-1 h-full overflow-y-auto min-w-0 px-4 sm:px-6 py-6 space-y-6 custom-scrollbar">
          {/* Welcome Banner & KPI Stats */}
          <section className="space-y-4">
            <div
              className="relative overflow-hidden rounded-2xl text-white px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              style={{
                background: 'linear-gradient(120deg,#6E1712 0%,#A8241D 55%,#CC3A30 100%)',
                boxShadow: '0 14px 28px -14px rgba(110,23,18,.65),0 4px 10px -4px rgba(110,23,18,.35)'
              }}
            >
              <div className="relative">
                <h1 className="text-xl font-bold">Chào mừng trở lại, {firstName}!</h1>
                <p className="text-sm text-white/80 mt-0.5">
                  Chào mừng bạn đến với BrainZone LMS! Hãy chọn khóa học bên dưới để tiếp tục tiến trình học tập.
                </p>
              </div>
              <Link
                to={enrolledCourses[0]?.courseId || enrolledCourses[0]?.id ? `/learn-player?courseId=${enrolledCourses[0].courseId || enrolledCourses[0].id}` : '/khoa-hoc'}
                className="tactile-btn relative shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/95 text-[#A8241D] font-bold text-sm shadow-md hover:bg-white"
              >
                <span className="material-symbols-outlined text-lg">play_arrow</span>
                <span>Tiếp tục học</span>
              </Link>
            </div>

            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
              <StatCard
                title="Streak liên tục"
                value="12 ngày"
                icon="local_fire_department"
                iconColor="text-[#E5382E]"
                valueColor="text-[#E5382E]"
              />
              <StatCard
                title="Khóa học"
                value={`${baseCourses.length} Khóa`}
                icon="menu_book"
                iconColor="text-[#E5382E]"
              />
              <StatCard
                title="Chứng chỉ đạt"
                value="01 Bản"
                icon="verified"
                iconColor="text-[#E5382E]"
              />
              <StatCard
                title="Tổng giờ học"
                value="68 giờ"
                icon="schedule"
                iconColor="text-[#E5382E]"
              />
            </div>
          </section>

          {/* Heading */}
          <h2 className="accent-title text-xl font-bold text-[#0E1424]">
            {activeTab === 'courses' && 'Khóa Học Của Tôi'}
            {activeTab === 'certs' && 'Kho Chứng Chỉ Số Mật Mã'}
            {activeTab === 'notes' && 'Sổ Tay Ghi Chú Cá Nhân'}
          </h2>

          {/* ================= PANE 1: ENROLLED COURSES ================= */}
          {activeTab === 'courses' && (
            <section className="space-y-6">
              {/* Controls Bar */}
              <div className="bg-white rounded-2xl border border-[#ECECF1] p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                {/* Search */}
                <div className="relative flex-1">
                  <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6E6E7A] text-lg">
                    search
                  </span>
                  <input
                    type="text"
                    value={courseSearch}
                    onChange={(e) => {
                      setCourseSearch(e.target.value);
                      setCurrentPage(1);
                    }}
                    placeholder="Tìm kiếm theo tên khóa học hoặc giảng viên..."
                    className="w-full pl-10 pr-4 py-2 bg-[#F8FAFC] border border-[#ECECF1] rounded-xl text-xs text-[#0E1424] placeholder-[#A6A6B0] focus:bg-white focus:outline-none focus:border-[#E5382E] transition-all"
                  />
                </div>

                {/* Filter Pills */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                  <button
                    type="button"
                    onClick={() => { setStatusFilter('all'); setCurrentPage(1); }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      statusFilter === 'all'
                        ? 'bg-[#E5382E] text-white shadow-xs'
                        : 'bg-[#F8FAFC] text-[#6E6E7A] hover:text-[#17171C] border border-[#ECECF1]'
                    }`}
                  >
                    Tất cả ({baseCourses.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => { setStatusFilter('in_progress'); setCurrentPage(1); }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      statusFilter === 'in_progress'
                        ? 'bg-[#E5382E] text-white shadow-xs'
                        : 'bg-[#F8FAFC] text-[#6E6E7A] hover:text-[#17171C] border border-[#ECECF1]'
                    }`}
                  >
                    Đang học ({baseCourses.filter(c => c.status === 'in_progress').length})
                  </button>
                  <button
                    type="button"
                    onClick={() => { setStatusFilter('completed'); setCurrentPage(1); }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      statusFilter === 'completed'
                        ? 'bg-[#E5382E] text-white shadow-xs'
                        : 'bg-[#F8FAFC] text-[#6E6E7A] hover:text-[#17171C] border border-[#ECECF1]'
                    }`}
                  >
                    Đã hoàn thành ({baseCourses.filter(c => c.status === 'completed' || c.progress >= 100).length})
                  </button>
                </div>

                {/* Sort Dropdown */}
                <div className="flex items-center gap-2 shrink-0 text-xs">
                  <span className="text-[#6E6E7A] hidden lg:inline font-medium">Sắp xếp:</span>
                  <select
                    value={sortOption}
                    onChange={(e) => setSortOption(e.target.value)}
                    className="px-3 py-2 bg-[#F8FAFC] border border-[#ECECF1] rounded-xl text-xs font-semibold text-[#0E1424] focus:bg-white focus:outline-none focus:border-[#E5382E] cursor-pointer"
                  >
                    <option value="recent">Mới truy cập gần nhất</option>
                    <option value="progress_desc">Tiến độ: Cao → Thấp</option>
                    <option value="progress_asc">Tiến độ: Thấp → Cao</option>
                    <option value="title_asc">Tên khóa học (A → Z)</option>
                  </select>
                </div>
              </div>

              {/* Course Cards Grid */}
              {paginatedCourses.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {paginatedCourses.map((c) => (
                    <EnrolledCourseCard
                      key={c.id}
                      course={c}
                      onContinue={() => navigate(`/learn-player?courseId=${c.courseId || c.id}`)}
                      onViewProgress={handleOpenProgressModal}
                      onViewCertificate={(course) => handleOpenCertPreview(course.certCode, course.title)}
                      onDownloadPdf={() => handleDownloadCertPdf(c.certCode, c.title)}
                    />
                  ))}
                </div>
              ) : (
                <div className="bg-white rounded-3xl border border-[#ECECF1] p-12 text-center space-y-5 shadow-xs animate-pop-in">
                  <div className="w-16 h-16 rounded-2xl bg-rose-50 text-[#E5382E] flex items-center justify-center mx-auto">
                    <span className="material-symbols-outlined text-3xl">school</span>
                  </div>
                  <div className="space-y-1.5 max-w-md mx-auto">
                    <h3 className="text-lg font-bold text-[#0E1424]">Không tìm thấy khóa học phù hợp</h3>
                    <p className="text-xs text-[#6E6E7A] leading-relaxed">
                      Thử xóa điều kiện tìm kiếm hoặc khám phá thêm các khóa học mới tại trang chủ.
                    </p>
                  </div>
                  <Link
                    to="/#khoa-hoc"
                    className="tactile-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs shadow-xs transition-colors"
                  >
                    <span className="material-symbols-outlined text-base">explore</span>
                    <span>Khám Phá Khóa Học Ngay</span>
                  </Link>
                </div>
              )}

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-[#ECECF1] text-xs text-[#6E6E7A]">
                  <div>
                    Hiển thị <span className="font-bold text-[#0E1424]">{((currentPage - 1) * ITEMS_PER_PAGE) + 1} - {Math.min(currentPage * ITEMS_PER_PAGE, filteredCourses.length)}</span> trong tổng số <span className="font-bold text-[#0E1424]">{filteredCourses.length}</span> khóa học
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={currentPage === 1}
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      className="px-3 py-1.5 rounded-lg border border-[#ECECF1] text-xs disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 cursor-pointer"
                    >
                      Trước
                    </button>
                    {Array.from({ length: totalPages }).map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setCurrentPage(idx + 1)}
                        className={`w-7 h-7 rounded-lg text-xs font-bold cursor-pointer ${
                          currentPage === idx + 1
                            ? 'bg-[#E5382E] text-white'
                            : 'border border-[#ECECF1] text-[#0E1424] hover:bg-slate-50'
                        }`}
                      >
                        {idx + 1}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={currentPage === totalPages}
                      onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                      className="px-3 py-1.5 rounded-lg border border-[#ECECF1] text-xs disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 cursor-pointer"
                    >
                      Sau
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* ================= PANE 2: CERTIFICATES ================= */}
          {activeTab === 'certs' && (
            <section className="space-y-6">
              <div className="bg-white rounded-2xl border border-[#ECECF1] p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-bold text-sm text-[#0E1424]">Kho Chứng Chỉ Số Mật Mã (Ed25519)</h2>
                  <p className="text-xs text-[#6E6E7A]">Tự động phát hành qua Assessment Service và gắn mã xác thực vĩnh viễn khi đạt đủ 100% điều kiện khóa học</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={fetchCertificates}
                    disabled={certificatesLoading}
                    className="tactile-btn px-3 py-2 rounded-xl border border-[#ECECF1] bg-white hover:bg-slate-50 text-xs font-semibold text-[#17171C] flex items-center gap-1.5 cursor-pointer shadow-2xs"
                    title="Đồng bộ lại từ Assessment Service"
                  >
                    <span className={`material-symbols-outlined text-sm text-[#E5382E] ${certificatesLoading ? 'animate-spin' : ''}`}>
                      sync
                    </span>
                    <span>Làm mới</span>
                  </button>
                  <Link
                    to="/certificate-verify"
                    className="tactile-btn px-4 py-2 rounded-xl border border-[#ECECF1] bg-[#F8FAFC] hover:bg-slate-100 text-xs font-semibold text-[#17171C] flex items-center gap-1.5 shrink-0"
                  >
                    <span className="material-symbols-outlined text-sm text-blue-600">verified</span>
                    <span>Cổng Thẩm Định Công Khai</span>
                  </Link>
                </div>
              </div>

              {certificatesLoading ? (
                <div className="p-12 text-center text-[#6E6E7A] text-xs space-y-2">
                  <div className="inline-block animate-spin material-symbols-outlined text-2xl text-[#E5382E]">
                    progress_activity
                  </div>
                  <div>Đang tra cứu chứng chỉ số từ hệ thống Assessment Service...</div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Verified Certificates from Backend / Completed Courses */}
                  {displayCertificates.map((cert, idx) => (
                    <CertificateCard
                      key={cert.certCode || idx}
                      certificate={cert}
                      onPreview={(c) => handleOpenCertPreview(c.certCode, c.courseTitle)}
                      onDownloadPdf={(c) => handleDownloadCertPdf(c?.certCode || cert.certCode, c?.courseTitle || cert.courseTitle)}
                    />
                  ))}

                  {/* In-progress courses pending completion */}
                  {pendingCertCourses.map((pc, idx) => (
                    <CertificateCard
                      key={pc.id || pc.courseId || `pending-${idx}`}
                      certificate={{
                        courseTitle: pc.title || pc.courseTitle || 'Khóa học đang học',
                        status: 'pending',
                        progress: pc.progress || 65,
                        remainingItems:
                          pc.remainingItems ||
                          `Bạn đã hoàn thành ${pc.progress || 0}%. Hãy hoàn thành 100% bài học và thi đạt để được cấp chứng chỉ.`
                      }}
                      onViewRequirements={() => {
                        setCertIncompleteCourseId(pc.courseId || pc.id || null);
                        setCertIncompleteModalOpen(true);
                      }}
                    />
                  ))}
                </div>
              )}
            </section>
          )}

          {/* ================= PANE 3: AGGREGATED NOTES ================= */}
          {activeTab === 'notes' && (
            <section className="space-y-4 text-xs">
              <div className="bg-white rounded-2xl border border-[#ECECF1] p-4 shadow-xs flex items-center justify-between">
                <div>
                  <h2 className="font-bold text-sm text-[#0E1424]">Sổ Tay Ghi Chú Cá Nhân Kèm Mốc Video (Timestamp)</h2>
                  <p className="text-xs text-[#6E6E7A]">Tổng hợp tất cả các ghi chú bạn đã lưu trong suốt quá trình theo dõi bài giảng VOD</p>
                </div>
                <span className="font-mono text-xs text-[#6E6E7A] bg-slate-100 px-2.5 py-1 rounded-lg">
                  {studentNotes.length} ghi chú
                </span>
              </div>

              <div className="space-y-3">
                {studentNotes.map((note) => (
                  <div
                    key={note.id}
                    className="p-4 bg-white rounded-2xl border border-[#ECECF1] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs hover:border-[#D0D5DD] transition-all"
                  >
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="font-bold text-[#0E1424] text-sm">
                        {note.title || (note.text ? note.text.slice(0, 50) + '...' : 'Ghi chú bài học')}
                      </div>
                      <div className="text-[#6E6E7A] text-[11px]">
                        Khóa học: {note.courseTitle || 'Khóa học của bạn'} • {note.lessonTitle || 'Bài học'} • Mốc {note.time || '00:00'}
                      </div>
                      <p className="text-[#3F3F49] text-xs leading-relaxed mt-1">
                        {note.text}
                      </p>
                    </div>
                    <Link
                      to={`/learn-player${note.courseId ? `?courseId=${note.courseId}` : ''}`}
                      className="tactile-btn px-3 py-1.5 rounded-lg bg-[#FDECEB] text-[#E5382E] font-bold text-xs shrink-0 flex items-center gap-1 hover:bg-[#FCD8D5] transition-colors"
                    >
                      <span className="material-symbols-outlined text-sm">play_circle</span>
                      <span>Mở tại mốc {note.time || '00:00'}</span>
                    </Link>
                  </div>
                ))}
              </div>
            </section>
          )}
        </main>
      </div>

      {/* ================= MODAL 1: DETAILED PROGRESS BREAKDOWN ================= */}
      {progressModal.isOpen && (
        <div className="lms-modal fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-[#ECECF1] shadow-2xl w-full max-w-2xl p-6 sm:p-7 space-y-6 animate-pop-in max-h-[90vh] overflow-y-auto custom-scrollbar">
            <div className="flex items-start justify-between pb-4 border-b border-[#ECECF1]">
              <div className="space-y-1">
                <span className="badge badge-red font-mono text-[11px]">TIẾN ĐỘ THỜI GIAN THỰC</span>
                <h2 className="text-lg font-bold text-[#0E1424]">
                  {progressModal.course?.title || 'Khóa học'}
                </h2>
                <p className="text-xs text-[#6E6E7A]">
                  Giảng viên: <strong className="text-[#0E1424]">{progressModal.course?.instructor || 'TS. Nguyễn Hoàng Nam'}</strong> • Đã hoàn thành {progressModal.course?.progress || 65}%
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProgressModal({ isOpen: false, course: null })}
                className="text-[#6E6E7A] hover:text-[#17171C] p-1 cursor-pointer"
              >
                <span className="material-symbols-outlined text-xl">close</span>
              </button>
            </div>

            <div className="p-4 bg-[#F8FAFC] rounded-2xl border border-[#ECECF1] grid grid-cols-3 gap-3 text-center text-xs">
              <div>
                <div className="text-[11px] text-[#6E6E7A]">BÀI GIẢNG HOÀN THÀNH</div>
                <div className="text-base font-bold font-mono text-[#0E1424] mt-0.5">18 / 28 Bài</div>
              </div>
              <div>
                <div className="text-[11px] text-[#6E6E7A]">THỜI GIAN TÍCH LŨY</div>
                <div className="text-base font-bold font-mono text-[#E5382E] mt-0.5">{progressModal.course?.hoursStudied || '31h 15m'}</div>
              </div>
              <div>
                <div className="text-[11px] text-[#6E6E7A]">ĐIỂM QUIZ CAO NHẤT</div>
                <div className="text-base font-bold font-mono text-emerald-600 mt-0.5">85% ĐẠT</div>
              </div>
            </div>

            <div className="space-y-4 text-xs">
              <h3 className="font-bold text-xs uppercase tracking-wider text-[#6E6E7A]">Bảng Điều Kiện Hoàn Thành Từng Chương Mục</h3>

              <div className="rounded-xl border border-emerald-200 bg-emerald-50/20 p-4 space-y-3">
                <div className="flex items-center justify-between font-bold text-emerald-950">
                  <span className="flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-emerald-600 text-sm">check_circle</span>
                    <span>Chương 1: Phân Rã Domain Driven Design (DDD)</span>
                  </span>
                  <span className="font-mono text-xs text-emerald-700 font-bold">100% HOÀN THÀNH</span>
                </div>
              </div>

              <div className="rounded-xl border border-emerald-200 bg-emerald-50/20 p-4 space-y-3">
                <div className="flex items-center justify-between font-bold text-emerald-950">
                  <span className="flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-emerald-600 text-sm">check_circle</span>
                    <span>Chương 2: Giao Tiếp Bất Đồng Bộ &amp; Message Broker</span>
                  </span>
                  <span className="font-mono text-xs text-emerald-700 font-bold">100% HOÀN THÀNH</span>
                </div>
              </div>

              <div className="rounded-xl border border-[#E5382E] bg-[#FDECEB]/20 p-4 space-y-3">
                <div className="flex items-center justify-between font-bold text-[#0E1424]">
                  <span className="flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[#E5382E] text-sm">pending</span>
                    <span>Chương 3: Distributed Transactions &amp; Saga Pattern</span>
                  </span>
                  <span className="badge badge-red font-mono text-[11px]">ĐANG HỌC DỞ • 50%</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#ECECF1]">
              <button
                type="button"
                onClick={() => setProgressModal({ isOpen: false, course: null })}
                className="px-4 py-2 rounded-xl border border-[#ECECF1] text-xs font-semibold text-[#6E6E7A] cursor-pointer"
              >
                Đóng
              </button>
              <Link
                to={`/learn-player?courseId=${progressModal.course?.courseId || progressModal.course?.id || ''}`}
                className="tactile-btn px-5 py-2.5 rounded-xl bg-[#E5382E] text-white font-bold text-xs shadow-xs hover:bg-[#CC2E25] flex items-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-sm">play_arrow</span>
                <span>Tiếp Tục Học Ngay</span>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL 2: INCOMPLETE CERTIFICATE REQUIREMENTS ================= */}
      {certIncompleteModalOpen && (
        <div className="lms-modal fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-amber-300 shadow-2xl w-full max-w-lg p-6 sm:p-7 space-y-5 animate-pop-in">
            <div className="flex items-start gap-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 border border-amber-200">
                <span className="material-symbols-outlined text-2xl">pending_actions</span>
              </div>
              <div className="space-y-0.5">
                <div className="badge badge-amber font-mono text-[11px]">CHƯA ĐỦ ĐIỀU KIỆN CẤP CHỨNG CHỈ</div>
                <h2 className="text-base font-bold text-[#0E1424]">Nội Dung Cần Hoàn Thành Để Cấp Bằng</h2>
              </div>
            </div>

            <p className="text-xs text-[#6E6E7A] leading-relaxed">
              Theo quy tắc khảo thí <strong>BR-PROGRESS-02</strong>, hệ thống chỉ tự động sinh mã số và tệp PDF chứng chỉ số sau khi học viên đáp ứng đầy đủ 100% các tiêu chí sau:
            </p>

            <div className="space-y-2.5 text-xs">
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between text-emerald-900">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-sm text-emerald-600">check_circle</span>
                  <span>Xem ≥ 90% thời lượng các bài giảng Video</span>
                </div>
                <span className="font-mono font-bold text-xs">18/23 Bài (78%)</span>
              </div>

              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between text-emerald-900">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-sm text-emerald-600">check_circle</span>
                  <span>Đọc hết toàn bộ bài viết tài liệu (Reading)</span>
                </div>
                <span className="font-mono font-bold text-xs">5/5 Bài (100%)</span>
              </div>

              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-between text-rose-900">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-sm text-[#E5382E]">cancel</span>
                  <span>Đạt ≥ 80% bài kiểm tra trắc nghiệm cuối khóa</span>
                </div>
                <span className="badge badge-red font-mono text-[11px]">CHƯA LÀM</span>
              </div>
            </div>

            <div className="pt-3 border-t border-[#ECECF1] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setCertIncompleteModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-[#ECECF1] text-xs font-semibold text-[#6E6E7A] cursor-pointer"
              >
                Đã Hiểu
              </button>
              <Link
                to={certIncompleteCourseId ? `/learn-player?courseId=${certIncompleteCourseId}` : (enrolledCourses[0]?.courseId || enrolledCourses[0]?.id ? `/learn-player?courseId=${enrolledCourses[0].courseId || enrolledCourses[0].id}` : '/khoa-hoc')}
                className="tactile-btn px-4 py-2 rounded-xl bg-[#E5382E] text-white font-bold text-xs shadow-xs hover:bg-[#CC2E25] cursor-pointer"
              >
                Vào Học Tiếp Để Hoàn Thành
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL 3: CERTIFICATE PREVIEW MODAL ================= */}
      {certPreviewModal.isOpen && (
        <div className="lms-modal fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-[#ECECF1] shadow-2xl w-full max-w-3xl p-6 sm:p-8 space-y-6 animate-pop-in max-h-[90vh] overflow-y-auto custom-scrollbar">
            <div className="flex items-center justify-between pb-3 border-b border-[#ECECF1]">
              <div className="flex items-center gap-2 text-emerald-700">
                <span className="material-symbols-outlined text-xl">workspace_premium</span>
                <h2 className="font-bold text-base text-[#0E1424]">Bản In Chứng Chỉ Điện Tử Độc Quyền</h2>
              </div>
              <button
                type="button"
                onClick={() => setCertPreviewModal({ isOpen: false, certCode: '', courseTitle: '' })}
                className="text-[#6E6E7A] hover:text-[#17171C] cursor-pointer"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>

            <div className="border-4 border-double border-[#0E1424] p-8 sm:p-10 rounded-2xl bg-gradient-to-br from-amber-50/20 via-white to-slate-50 relative text-center space-y-6">
              <div className="text-[11px] tracking-widest font-mono text-[#6E6E7A] uppercase">
                HỌC VIỆN KỸ SƯ HỆ THỐNG PHẦN MỀM • BRAINZONE LMS
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-[#0E1424] font-serif">
                GIẤY CHỨNG NHẬN HOÀN THÀNH
              </div>
              <div className="text-xs text-[#6E6E7A]">Chứng nhận học viên xuất sắc:</div>
              <div className="text-2xl font-bold text-[#E5382E] tracking-tight">{displayName.toUpperCase()}</div>
              <div className="text-xs text-[#3F3F49] max-w-lg mx-auto leading-relaxed">
                Đã xuất sắc hoàn thành trọn vẹn chương trình đào tạo chuyên sâu và vượt qua kỳ thi khảo thí độc lập môn học:
              </div>
              <div className="text-lg font-bold text-[#0E1424] max-w-md mx-auto">
                {certPreviewModal.courseTitle}
              </div>

              <div className="pt-6 border-t border-[#ECECF1] grid grid-cols-3 gap-4 text-xs font-mono">
                <div>
                  <div className="text-[11px] text-[#6E6E7A]">MÃ XÁC THỰC UUID</div>
                  <div className="font-bold text-[#0E1424] mt-0.5">{certPreviewModal.certCode}</div>
                </div>
                <div>
                  <div className="text-[11px] text-[#6E6E7A]">CHỮ KÝ MẬT MÃ</div>
                  <div className="font-bold text-emerald-600 mt-0.5">ED25519 VERIFIED</div>
                </div>
                <div>
                  <div className="text-[11px] text-[#6E6E7A]">NGÀY PHÁT HÀNH</div>
                  <div className="font-bold text-[#0E1424] mt-0.5">18/09/2026</div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <Link
                to={`/certificate-verify?cert=${encodeURIComponent(certPreviewModal.certCode)}`}
                className="text-xs text-[#E5382E] font-bold hover:underline flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-sm">qr_code_scanner</span>
                <span>Kiểm tra chữ ký tại Cổng Thẩm Định</span>
              </Link>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCertPreviewModal({ isOpen: false, certCode: '', courseTitle: '' })}
                  className="px-4 py-2 rounded-xl border border-[#ECECF1] text-xs font-semibold text-[#6E6E7A] cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadCertPdf(certPreviewModal.certCode, certPreviewModal.courseTitle)}
                  className="tactile-btn px-5 py-2.5 rounded-xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs shadow-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-sm">download</span>
                  <span>Tải Bản In PDF Gốc</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
