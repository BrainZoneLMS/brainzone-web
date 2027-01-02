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
import CertificateTemplate from '../../components/common/CertificateTemplate';
import RecommendedCoursesSection from '../../components/common/RecommendedCoursesSection';
import { StatCard, EnrolledCourseCard, CertificateCard } from '../../components/cards';
import {
  extractRolesFromToken,
  getRoleRedirectPath,
  hasRequiredRole,
  SYSTEM_ROLES,
} from '../../utils/roleRouting';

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
    certCode: '',
    courseTitle: '',
    issuedDate: '',
    studentName: '',
    downloadUrl: ''
  });
  const certDialogRef = useRef(null);
  const certDialogPressedOutsideRef = useRef(false);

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
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .slice(-2)
    .join('')
    .toUpperCase() || 'HV';

  // Base list of enrolled courses: chuẩn hóa field từ backend enrollments (courseTitle, instructorName, progressPercent, certificateUuid)
  const baseCourses = useMemo(() => {
    return (enrollments || []).map((e) => {
      const progressVal = Math.min(100, Math.max(0, Number(e.progressPercent ?? e.progress ?? e.completionRate ?? 0)));
      const rawStatus = String(e.status || '').toUpperCase();
      const isCompleted = rawStatus === 'COMPLETED' || progressVal >= 100 || Boolean(e.certificateUuid);
      const instructorStr =
        typeof e.instructor === 'string' && e.instructor.trim()
          ? e.instructor
          : (e.instructor?.fullName || e.instructor?.name || e.instructorName || 'Giảng viên phụ trách');
      return {
        ...e,
        id: e.id || e.courseId || e.enrollmentId,
        courseId: e.courseId || e.id,
        title: e.title || e.courseTitle || e.courseName || 'Khóa học',
        instructor: instructorStr,
        progress: progressVal,
        progressPercent: progressVal,
        normalizedStatus: isCompleted ? 'completed' : 'in_progress',
        certCode: e.certificate?.certificateUuid || e.certificateUuid || e.certCode || e.certificateId || '',
        certStudentName: e.certificate?.studentName || e.studentName || '',
        certDownloadUrl: e.certificate?.downloadUrl || '',
        issuedDate: (e.certificate?.issuedAt || e.completedAt)
          ? new Date(e.certificate?.issuedAt || e.completedAt).toLocaleDateString('vi-VN')
          : (e.issuedDate || ''),
      };
    });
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
        return course.normalizedStatus === 'in_progress';
      }
      if (statusFilter === 'completed') {
        return course.normalizedStatus === 'completed';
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

  const handleOpenCertPreview = (certCode, courseTitle, issuedDate, studentName, downloadUrl = '') => {
    if (!certCode) {
      if (typeof window.showToast === 'function') {
        window.showToast(
          'Chứng chỉ đang được xử lý',
          'Chưa có mã chứng chỉ cho khóa học này. Vui lòng thử bấm Làm mới sau ít giây.',
          'info'
        );
      }
      return;
    }
    setCertPreviewModal({
      isOpen: true,
      certCode,
      courseTitle: courseTitle || 'Khóa học hoàn thành',
      issuedDate: issuedDate || new Date().toLocaleDateString('vi-VN'),
      studentName: studentName || '',
      downloadUrl: downloadUrl || ''
    });
  };

  const handleCloseCertPreview = useCallback(() => {
    setCertPreviewModal((prev) => ({ ...prev, isOpen: false }));
  }, []);

  useEffect(() => {
    const dialog = certDialogRef.current;
    if (!dialog) return;
    if (certPreviewModal.isOpen) {
      if (!dialog.open && typeof dialog.showModal === 'function') {
        dialog.showModal();
      }
    } else if (dialog.open && typeof dialog.close === 'function') {
      dialog.close();
    }
  }, [certPreviewModal.isOpen]);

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
    fetchCertificates();
  }, [activeTab, fetchCertificates]);

  // Tải bản in PDF chứng chỉ số qua Enrollment Service (STT 10: GET /api/v1/certificates/{certificateUuid}/download)
  const handleDownloadCertPdf = useCallback(async (certCode, courseTitle, downloadUrl = '') => {
    if (!certCode) {
      if (typeof window.showToast === 'function') {
        window.showToast('Chưa có mã chứng chỉ', 'Không tìm thấy mã chứng chỉ hợp lệ để tải PDF.', 'warning');
      }
      return;
    }
    if (typeof window.showToast === 'function') {
      window.showToast('Tải chứng chỉ PDF', `Đang kết nối xuất chứng chỉ ${certCode}...`, 'info');
    }
    if (downloadUrl && /^https?:\/\//i.test(downloadUrl)) {
      window.open(downloadUrl, '_blank');
      return;
    }
    try {
      const res = await enrollmentService.downloadCertificate(certCode);
      const blob = res instanceof Blob ? res : new Blob([res], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Certificate_${certCode}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      if (typeof window.showToast === 'function') {
        window.showToast('Tải thành công', `Đã lưu bản in chứng chỉ PDF cho "${courseTitle || certCode}".`, 'success');
      }
    } catch (err) {
      console.warn('[handleDownloadCertPdf] Thử mở link trực tiếp:', err.message);
      try {
        const directUrl = enrollmentService.getCertificateDownloadUrl(certCode);
        window.open(directUrl, '_blank');
      } catch {
        navigate(`/certificate-verify?cert=${encodeURIComponent(certCode)}`);
      }
    }
  }, [navigate]);

  // Danh sách chứng chỉ hợp lệ (kết hợp backend certificates và completed enrollments có certificateUuid thật)
  const displayCertificates = useMemo(() => {
    const source = (certificatesList && certificatesList.length > 0)
      ? certificatesList
      : (enrollments || []).filter((e) => e.status === 'COMPLETED' || e.progress >= 100 || e.certificateUuid || e.certificate?.certificateUuid);

    return source
      .map((c) => {
        const certObj = c.certificate || {};
        const certCode = certObj.certificateUuid || c.certificateUuid || c.certCode || c.code || '';
        const issuedRaw = certObj.issuedAt || c.issuedAt || c.completedAt;
        return {
          certCode,
          certificateUuid: certCode,
          studentName: certObj.studentName || c.studentName || '',
          courseTitle: certObj.courseTitle || c.courseTitle || c.title || c.courseName || 'Khóa học hoàn thành',
          issuedDate: issuedRaw ? new Date(issuedRaw).toLocaleDateString('vi-VN') : (c.issuedDate || ''),
          status: 'verified',
          score: c.score ?? c.finalScore ?? null,
          signature: c.signature || c.verificationHash || '',
          downloadUrl: certObj.downloadUrl || c.downloadUrl || ''
        };
      })
      .filter((c) => Boolean(c.certCode));
  }, [certificatesList, enrollments]);

  // =========================================================================
  // DỮ LIỆU THẬT CHO 4 THẺ KPI DASHBOARD HỌC VIÊN
  // 1. Streak liên tục (tính từ ngày hoạt động và mốc học tập thực tế)
  // 2. Khóa học (tổng số ghi danh thực tế từ backend)
  // 3. Chứng chỉ đạt (tổng số chứng chỉ hoàn thành đã cấp mã số)
  // 4. Tổng giờ học (tích lũy từ thời lượng bài giảng và tiến độ thực tế)
  // =========================================================================

  // 1. Số khóa học đã ghi danh thực tế
  const enrolledCoursesCount = useMemo(() => {
    return Array.isArray(baseCourses) ? baseCourses.length : 0;
  }, [baseCourses]);

  // 2. Số chứng chỉ thực tế đã đạt
  const completedCertificatesCount = useMemo(() => {
    return Array.isArray(displayCertificates) ? displayCertificates.length : 0;
  }, [displayCertificates]);

  // 3. Tổng giờ học thực tế (tích lũy từ playback session hoặc tiến độ % khóa học)
  const totalStudyHours = useMemo(() => {
    if (user?.totalStudyHours !== undefined && user?.totalStudyHours !== null && user?.totalStudyHours > 0) {
      return Math.round(Number(user.totalStudyHours));
    }
    if (user?.studySeconds !== undefined && user?.studySeconds !== null && user?.studySeconds > 0) {
      return Math.max(1, Math.round(user.studySeconds / 3600));
    }

    const uid = user?.userId || user?.id || 'current';

    let storedStudySeconds = 0;
    try {
      const rawSecs = localStorage.getItem(`brainzone_study_seconds_${uid}`);
      if (rawSecs) {
        storedStudySeconds = parseInt(rawSecs, 10) || 0;
      }
    } catch {}

    let progressHours = 0;
    if (Array.isArray(enrollments) && enrollments.length > 0) {
      enrollments.forEach((e) => {
        let cHours = 0;
        if (typeof e.durationHours === 'number' && e.durationHours > 0) {
          cHours = e.durationHours;
        } else if (typeof e.totalDurationSeconds === 'number' && e.totalDurationSeconds > 0) {
          cHours = e.totalDurationSeconds / 3600;
        } else if (typeof e.duration === 'string') {
          const match = e.duration.match(/(\d+(\.\d+)?)/);
          if (match) cHours = parseFloat(match[1]);
        } else if (typeof e.duration === 'number') {
          cHours = e.duration;
        }

        if (!cHours || isNaN(cHours)) {
          const lessonCount = e.totalLessons || e.lessonsCount || 8;
          cHours = (lessonCount * 25) / 60;
        }

        const pct = Math.min(100, Math.max(0, Number(e.progressPercent ?? e.progress ?? 0)));
        progressHours += (cHours * pct) / 100;
      });
    }

    const storedHours = storedStudySeconds / 3600;
    const computedTotal = Math.max(storedHours, progressHours);

    if (computedTotal <= 0) return 0;
    return computedTotal >= 10 ? Math.round(computedTotal) : Math.round(computedTotal * 10) / 10;
  }, [user, enrollments]);

  // 4. Chuỗi ngày học liên tục (Streak)
  const streakDays = useMemo(() => {
    if (user?.streakDays !== undefined && user?.streakDays !== null && user?.streakDays > 0) {
      return Number(user.streakDays);
    }
    if (user?.currentStreak !== undefined && user?.currentStreak !== null && user?.currentStreak > 0) {
      return Number(user.currentStreak);
    }

    const uid = user?.userId || user?.id || 'current';
    const activityDatesSet = new Set();

    try {
      const stored = localStorage.getItem(`brainzone_activity_dates_${uid}`);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          parsed.forEach((d) => activityDatesSet.add(d));
        }
      }
    } catch {}

    // Ghi nhận ngày hôm nay khi học viên đang online học tập
    const todayStr = new Date().toISOString().split('T')[0];
    activityDatesSet.add(todayStr);

    try {
      localStorage.setItem(`brainzone_activity_dates_${uid}`, JSON.stringify(Array.from(activityDatesSet)));
    } catch {}

    // Bổ sung các mốc thời gian học tập thực tế từ enrollments
    if (Array.isArray(enrollments)) {
      enrollments.forEach((e) => {
        if (e.lastAccessedAt) {
          try {
            activityDatesSet.add(new Date(e.lastAccessedAt).toISOString().split('T')[0]);
          } catch {}
        }
        if (e.completedAt) {
          try {
            activityDatesSet.add(new Date(e.completedAt).toISOString().split('T')[0]);
          } catch {}
        }
        if (e.enrolledAt) {
          try {
            activityDatesSet.add(new Date(e.enrolledAt).toISOString().split('T')[0]);
          } catch {}
        }
      });
    }

    // Tính toán chuỗi ngày liên tiếp ngược về quá khứ
    let streak = 0;
    let checkDate = new Date();

    while (true) {
      const dateKey = checkDate.toISOString().split('T')[0];
      if (activityDatesSet.has(dateKey)) {
        streak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        if (streak === 0) {
          checkDate.setDate(checkDate.getDate() - 1);
          const yesterdayKey = checkDate.toISOString().split('T')[0];
          if (activityDatesSet.has(yesterdayKey)) {
            streak++;
            checkDate.setDate(checkDate.getDate() - 1);
            continue;
          }
        }
        break;
      }
    }

    return streak;
  }, [user, enrollments]);

  // Khóa học đang học chờ điều kiện cấp chứng chỉ
  const pendingCertCourses = useMemo(() => {
    return (enrolledCourses || [])
      .filter((e) => e.normalizedStatus !== 'completed' && (e.progress ?? 0) < 100)
      .slice(0, 2);
  }, [enrolledCourses]);

  // Tổng hợp ghi chú thực tế từ Backend API (GET /api/v1/me/notes)
  const [studentNotes, setStudentNotes] = useState([]);
  const [notesLoading, setNotesLoading] = useState(false);
  const [notesTypeFilter, setNotesTypeFilter] = useState('all'); // 'all' | 'VIDEO' | 'READING'

  const formatNoteTimestamp = (secs) => {
    if (typeof secs !== 'number' || Number.isNaN(secs) || secs < 0) return '00:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const fetchStudentNotes = useCallback(async () => {
    if (!tokenStorage.getAccessToken()) {
      setStudentNotes([]);
      return;
    }
    setNotesLoading(true);
    try {
      const res = await enrollmentService.getMyNotes();
      const list = Array.isArray(res) ? res : (Array.isArray(res?.data) ? res.data : []);
      setStudentNotes(list);
    } catch (err) {
      console.warn('[StudentDashboard] fetchStudentNotes notice:', err?.message);
      setStudentNotes([]);
    } finally {
      setNotesLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStudentNotes();
  }, [fetchStudentNotes, activeTab]);

  const filteredStudentNotes = useMemo(() => {
    if (notesTypeFilter === 'all') return studentNotes;
    return studentNotes.filter((n) => String(n.lessonType || 'VIDEO').toUpperCase() === notesTypeFilter);
  }, [studentNotes, notesTypeFilter]);

  const handleDeleteStudentNote = async (noteId) => {
    try {
      await enrollmentService.deleteNote(noteId);
      setStudentNotes((prev) => prev.filter((n) => n.id !== noteId));
      if (typeof window.showToast === 'function') {
        window.showToast('Đã xóa ghi chú', 'Ghi chú đã được gỡ khỏi sổ tay của bạn.', 'info');
      }
    } catch (err) {
      if (typeof window.showToast === 'function') {
        window.showToast('Không thể xóa ghi chú', err?.message || 'Vui lòng thử lại.', 'error');
      }
    }
  };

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
            <Link to="/" className="navlink text-base">Trang chủ</Link>
            <Link to="/courses" className="navlink text-base">Khóa học</Link>
            <Link to="/about" className="navlink text-base">Về chúng tôi</Link>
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
              displayName={displayName}
              subtitle="Học viên"
              onOpenProfile={() => {
                setProfileModalTab('info');
                setIsProfileModalOpen(true);
              }}
              onOpenSecurity={() => {
                setProfileModalTab('security');
                setIsProfileModalOpen(true);
              }}
              buttonClassName="tactile-btn flex items-center gap-2 p-1.5 sm:px-3 sm:py-1.5 rounded-xl border border-[#ECECF1] bg-[#F7F7F9] hover:bg-slate-100 cursor-pointer transition-colors"
            />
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
          {/* User Profile Summary (static display only) */}
          <div className="px-3 pt-3.5 pb-1 shrink-0">
            <div className="relative overflow-hidden flex items-center gap-3 px-3 py-3 rounded-xl border border-[#ECECF1] bg-[#F7F7F9]">
              <svg
                aria-hidden="true"
                viewBox="0 0 120 80"
                fill="none"
                className="pointer-events-none select-none absolute -right-4 -top-4 h-24 w-24"
              >
                <circle cx="80" cy="24" r="28" stroke="rgba(23,23,28,0.055)" strokeWidth="1" />
                <circle cx="80" cy="24" r="46" stroke="rgba(23,23,28,0.038)" strokeWidth="1" />
                <circle cx="80" cy="24" r="64" stroke="rgba(23,23,28,0.025)" strokeWidth="1" />
              </svg>
              <div
                className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm overflow-hidden shrink-0 ${
                  user?.avatarUrl ? 'bg-white' : 'bg-[#E5382E] text-white'
                }`}
              >
                {user?.avatarUrl ? (
                  <img
                    src={resolveAvatarUrl(user.avatarUrl)}
                    alt={displayName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  initials
                )}
              </div>
              <div className="relative z-10 flex flex-col text-left min-w-0 flex-1">
                <span className="text-sm font-bold text-[#17171C] truncate leading-tight">
                  {displayName}
                </span>
                <span className="text-[11px] text-[#6E6E7A] font-medium truncate leading-tight mt-0.5">
                  Học viên
                </span>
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
                {displayCertificates.length}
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
                {studentNotes.length}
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
                to={enrolledCourses[0]?.courseId || enrolledCourses[0]?.id ? `/learn-player?courseId=${enrolledCourses[0].courseId || enrolledCourses[0].id}` : '/courses'}
                className="tactile-btn relative shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/95 text-[#A8241D] font-bold text-sm shadow-md hover:bg-white"
              >
                <span className="material-symbols-outlined text-lg">play_arrow</span>
                <span>Tiếp tục học</span>
              </Link>
            </div>

            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
              <StatCard
                title="Streak liên tục"
                value={`${streakDays} ngày`}
                icon="local_fire_department"
                iconColor="text-[#E5382E]"
                valueColor="text-[#E5382E]"
              />
              <StatCard
                title="Khóa học"
                value={`${enrolledCoursesCount} Khóa`}
                icon="menu_book"
                iconColor="text-[#E5382E]"
              />
              <StatCard
                title="Chứng chỉ đạt"
                value={`${completedCertificatesCount < 10 ? `0${completedCertificatesCount}` : completedCertificatesCount} Bản`}
                icon="verified"
                iconColor="text-[#E5382E]"
              />
              <StatCard
                title="Tổng giờ học"
                value={`${totalStudyHours} giờ`}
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
                    Đang học ({baseCourses.filter(c => c.normalizedStatus === 'in_progress').length})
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
                    Đã hoàn thành ({baseCourses.filter(c => c.normalizedStatus === 'completed').length})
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
                      key={c.enrollmentId || c.courseId || c.id}
                      course={c}
                      onContinue={() => navigate(`/learn-player?courseId=${c.courseId || c.id}`)}
                      onViewProgress={handleOpenProgressModal}
                      onViewCertificate={(course) => handleOpenCertPreview(course.certCode || course.certificateUuid, course.title || course.courseTitle, course.issuedDate, course.certStudentName, course.certDownloadUrl)}
                      onDownloadPdf={() => handleDownloadCertPdf(c.certCode || c.certificateUuid, c.title || c.courseTitle, c.certDownloadUrl)}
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
                    to="/courses"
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
              {/* Khối Gợi ý Khóa học Cá nhân hóa (UC-REC-01) */}
              <div className="pt-2">
                <RecommendedCoursesSection
                  placement="DASHBOARD"
                  enrolledCourseIds={enrolledCourses.map((c) => c.courseId)}
                  maxItems={4}
                />
              </div>
            </section>
          )}

          {/* ================= PANE 2: CERTIFICATES ================= */}
          {activeTab === 'certs' && (
            <section className="space-y-6">
              <div className="bg-white rounded-2xl border border-[#ECECF1] p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-bold text-sm text-[#0E1424]">Kho Chứng Chỉ Số Mật Mã (Ed25519)</h2>
                  <p className="text-xs text-[#6E6E7A]">Chứng chỉ điện tử kèm mã xác thực vĩnh viễn sẽ được cấp tự động ngay khi bạn hoàn thành 100% khóa học</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={fetchCertificates}
                    disabled={certificatesLoading}
                    className="tactile-btn px-3 py-2 rounded-xl border border-[#ECECF1] bg-white hover:bg-slate-50 text-xs font-semibold text-[#17171C] flex items-center gap-1.5 cursor-pointer shadow-2xs"
                    title="Cập nhật danh sách chứng chỉ"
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
                  <div>Đang tải danh sách chứng chỉ của bạn...</div>
                </div>
              ) : displayCertificates.length === 0 && pendingCertCourses.length === 0 ? (
                <div className="bg-white rounded-2xl border border-dashed border-[#D0D5DD] p-10 text-center space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-slate-50 text-[#667085] flex items-center justify-center mx-auto border border-[#EAECF0]">
                    <span className="material-symbols-outlined text-2xl">workspace_premium</span>
                  </div>
                  <h3 className="text-sm font-bold text-[#0E1424]">Bạn chưa có chứng chỉ số nào</h3>
                  <p className="text-xs text-[#6E6E7A] max-w-md mx-auto">
                    Hãy ghi danh khóa học, hoàn thành tối thiểu 90% thời lượng bài giảng và vượt qua bài đánh giá cuối khóa để nhận chứng chỉ xác thực Ed25519.
                  </p>
                  <div className="pt-1">
                    <Link
                      to="/courses#danh-sach"
                      className="tactile-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#E5382E] text-white font-bold text-xs shadow-xs"
                    >
                      <span className="material-symbols-outlined text-sm">explore</span>
                      <span>Khám phá khóa học</span>
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Verified Certificates from Backend / Completed Courses */}
                  {displayCertificates.map((cert, idx) => (
                    <CertificateCard
                      key={cert.certCode || idx}
                      certificate={cert}
                      onPreview={(c) => handleOpenCertPreview(c.certCode, c.courseTitle, c.issuedDate, c.studentName, c.downloadUrl)}
                      onDownloadPdf={(c) => handleDownloadCertPdf(c?.certCode || cert.certCode, c?.courseTitle || cert.courseTitle, c?.downloadUrl || cert.downloadUrl)}
                    />
                  ))}

                  {/* In-progress courses pending completion */}
                  {pendingCertCourses.map((pc, idx) => (
                    <CertificateCard
                      key={pc.id || pc.courseId || `pending-${idx}`}
                      certificate={{
                        courseTitle: pc.title || pc.courseTitle || 'Khóa học đang học',
                        status: 'pending',
                        progress: pc.progress ?? 0,
                        remainingItems:
                          pc.remainingItems ||
                          `Bạn đã hoàn thành ${pc.progress ?? 0}%. Hãy hoàn thành 100% bài học và thi đạt để được cấp chứng chỉ.`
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
              <div className="bg-white rounded-2xl border border-[#ECECF1] p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-bold text-sm text-[#0E1424]">Sổ Tay Ghi Chú Cá Nhân (Video &amp; Bài Đọc)</h2>
                  <p className="text-xs text-[#6E6E7A]">Tổng hợp toàn bộ ghi chú của bạn theo từng bài học, đồng bộ trực tiếp trên hệ thống</p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {[
                    { id: 'all', label: `Tất cả (${studentNotes.length})` },
                    { id: 'VIDEO', label: `Video (${studentNotes.filter((n) => String(n.lessonType || 'VIDEO').toUpperCase() === 'VIDEO').length})` },
                    { id: 'READING', label: `Bài đọc (${studentNotes.filter((n) => String(n.lessonType || '').toUpperCase() === 'READING').length})` }
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setNotesTypeFilter(f.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                        notesTypeFilter === f.id
                          ? 'bg-[#E5382E] text-white'
                          : 'bg-slate-100 text-[#3F3F49] hover:bg-slate-200'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                {notesLoading ? (
                  <div className="bg-white rounded-2xl border border-[#ECECF1] p-8 text-center text-[#6E6E7A]">
                    Đang tải sổ tay ghi chú...
                  </div>
                ) : filteredStudentNotes.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-dashed border-[#D0D5DD] p-10 text-center space-y-2.5">
                    <span className="material-symbols-outlined text-3xl text-[#98A2B3]">edit_note</span>
                    <h3 className="text-sm font-bold text-[#0E1424]">Chưa có ghi chú bài học nào</h3>
                    <p className="text-xs text-[#6E6E7A] max-w-md mx-auto">
                      Trong lúc học bài Video hoặc Bài đọc, bạn có thể lưu ghi chú cá nhân để ôn tập nhanh tại đây.
                    </p>
                  </div>
                ) : (
                  filteredStudentNotes.map((note) => {
                    const isReadingNote = String(note.lessonType || 'VIDEO').toUpperCase() === 'READING';
                    const timeLabel = isReadingNote ? null : formatNoteTimestamp(note.timestampSeconds ?? 0);
                    const noteBody = note.content || note.text || '';
                    const params = new URLSearchParams();
                    if (note.courseId) params.set('courseId', note.courseId);
                    if (note.lessonId) params.set('lessonId', note.lessonId);
                    if (!isReadingNote && typeof note.timestampSeconds === 'number' && note.timestampSeconds > 0) {
                      params.set('t', String(note.timestampSeconds));
                    }
                    const targetUrl = `/learn-player${params.toString() ? `?${params.toString()}` : ''}`;

                    return (
                      <div
                        key={note.id}
                        data-testid="dashboard-note-card"
                        data-lesson-type={isReadingNote ? 'READING' : 'VIDEO'}
                        className="p-4 bg-white rounded-2xl border border-[#ECECF1] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs hover:border-[#D0D5DD] transition-all"
                      >
                        <div className="space-y-1 min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            {isReadingNote ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-bold">
                                <span className="material-symbols-outlined text-xs">article</span>
                                <span>Bài đọc</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FDECEB] text-[#E5382E] border border-[#FBD8D6] font-mono text-[11px] font-bold">
                                <span className="material-symbols-outlined text-xs">play_circle</span>
                                <span>Video • {timeLabel}</span>
                              </span>
                            )}
                            <span className="font-bold text-[#0E1424] text-sm truncate">
                              {note.lessonTitle || 'Bài học'}
                            </span>
                          </div>
                          <div className="text-[#6E6E7A] text-[11px]">
                            Khóa học: {note.courseTitle || 'Khóa học của bạn'}
                          </div>
                          <p className="text-[#3F3F49] text-xs leading-relaxed mt-1 break-words">
                            {noteBody}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Link
                            to={targetUrl}
                            className={`tactile-btn px-3 py-1.5 rounded-lg font-bold text-xs flex items-center gap-1 transition-colors ${
                              isReadingNote
                                ? 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                                : 'bg-[#FDECEB] text-[#E5382E] hover:bg-[#FCD8D5]'
                            }`}
                          >
                            <span className="material-symbols-outlined text-sm">
                              {isReadingNote ? 'article' : 'play_circle'}
                            </span>
                            <span>{isReadingNote ? 'Mở bài đọc' : `Mở tại mốc ${timeLabel}`}</span>
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDeleteStudentNote(note.id)}
                            title="Xóa ghi chú"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-base">delete</span>
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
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
                  Giảng viên: <strong className="text-[#0E1424]">{progressModal.course?.instructor || 'Giảng viên phụ trách'}</strong> • Đã hoàn thành {Number(progressModal.course?.courseProgressPercent ?? progressModal.course?.progressPercent ?? progressModal.course?.progress ?? 0)}%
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

            {(() => {
              const pCourse = progressModal.course || {};
              const lessonsList = Array.isArray(pCourse.lessons) ? pCourse.lessons : [];
              const completedCount = pCourse.completedLessonsCount ?? lessonsList.filter((l) => String(l.status || '').toUpperCase() === 'COMPLETED' || l.isCompleted).length;
              const totalCount = pCourse.totalLessonsCount ?? pCourse.totalLessons ?? lessonsList.length;
              const pctVal = Number(pCourse.courseProgressPercent ?? pCourse.progressPercent ?? pCourse.progress ?? 0);
              const quizzesList = Array.isArray(pCourse.quizzes) ? pCourse.quizzes : [];
              const highestQuiz = quizzesList.length > 0
                ? Math.max(...quizzesList.map((q) => Number(q.bestScorePercent ?? q.scorePercent ?? q.score ?? 0)))
                : (pCourse.finalScore ?? null);

              return (
                <>
                  <div className="p-4 bg-[#F8FAFC] rounded-2xl border border-[#ECECF1] grid grid-cols-3 gap-3 text-center text-xs">
                    <div>
                      <div className="text-[11px] text-[#6E6E7A]">BÀI GIẢNG HOÀN THÀNH</div>
                      <div className="text-base font-bold font-mono text-[#0E1424] mt-0.5">
                        {totalCount > 0 ? `${completedCount} / ${totalCount} Bài` : `${pctVal}%`}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#6E6E7A]">TIẾN ĐỘ KHÓA HỌC</div>
                      <div className="text-base font-bold font-mono text-[#E5382E] mt-0.5">{pctVal}%</div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#6E6E7A]">ĐIỂM QUIZ CAO NHẤT</div>
                      <div className="text-base font-bold font-mono text-emerald-600 mt-0.5">
                        {highestQuiz !== null ? `${highestQuiz}%` : 'Chưa thi'}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3 text-xs">
                    <h3 className="font-bold text-xs uppercase tracking-wider text-[#6E6E7A]">Chi Tiết Tiến Độ Bài Giảng</h3>
                    {lessonsList.length === 0 ? (
                      <div className="p-4 rounded-xl border border-[#ECECF1] bg-[#F8FAFC] text-[#6E6E7A] text-center">
                        Chi tiết từng bài học đang được cập nhật (Tiến độ hiện tại của bạn: <strong>{pctVal}%</strong>).
                      </div>
                    ) : (
                      lessonsList.map((les, idx) => {
                        const isDone = String(les.status || '').toUpperCase() === 'COMPLETED' || Boolean(les.isCompleted);
                        return (
                          <div
                            key={les.lessonId || les.id || idx}
                            className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 ${
                              isDone ? 'border-emerald-200 bg-emerald-50/20' : 'border-[#ECECF1] bg-slate-50/50'
                            }`}
                          >
                            <span className="flex items-center gap-2 font-semibold text-[#0E1424] truncate">
                              <span className={`material-symbols-outlined text-sm ${isDone ? 'text-emerald-600' : 'text-[#E5382E]'}`}>
                                {isDone ? 'check_circle' : 'pending'}
                              </span>
                              <span className="truncate">{les.lessonTitle || les.title || `Bài học ${idx + 1}`}</span>
                            </span>
                            <span className={`font-mono text-[11px] font-bold shrink-0 ${isDone ? 'text-emerald-700' : 'text-[#E5382E]'}`}>
                              {isDone ? 'HOÀN THÀNH' : `${Math.round(Number(les.watchProgressPercent ?? 0))}%`}
                            </span>
                          </div>
                        );
                      })
                    )}
                  </div>
                </>
              );
            })()}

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
              Chứng chỉ điện tử (PDF) kèm mã xác thực sẽ được cấp tự động ngay khi bạn hoàn thành đầy đủ các tiêu chí sau:
            </p>

            {(() => {
              const currentCourse =
                pendingCertCourses.find((c) => (c.courseId || c.id) === certIncompleteCourseId) ||
                pendingCertCourses[0];
              const pct = Math.round(currentCourse?.progress ?? 0);
              const isLessonsDone = pct >= 100;
              return (
                <div className="space-y-2.5 text-xs">
                  <div className={`p-3 rounded-xl border flex items-center justify-between ${isLessonsDone ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-amber-50 border-amber-200 text-amber-900'}`}>
                    <div className="flex items-center gap-2">
                      <span className={`material-symbols-outlined text-sm ${isLessonsDone ? 'text-emerald-600' : 'text-amber-600'}`}>
                        {isLessonsDone ? 'check_circle' : 'pending'}
                      </span>
                      <span>Hoàn thành 100% bài giảng (Video &amp; Bài đọc)</span>
                    </div>
                    <span className="font-mono font-bold text-xs">{pct}%</span>
                  </div>

                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-between text-rose-900">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-sm text-[#E5382E]">cancel</span>
                      <span>Vượt qua bài kiểm tra trắc nghiệm (Quiz)</span>
                    </div>
                    <span className="badge badge-red font-mono text-[11px]">CHƯA ĐẠT</span>
                  </div>
                </div>
              );
            })()}

            <div className="pt-3 border-t border-[#ECECF1] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setCertIncompleteModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-[#ECECF1] text-xs font-semibold text-[#6E6E7A] cursor-pointer"
              >
                Đã Hiểu
              </button>
              <Link
                to={certIncompleteCourseId ? `/learn-player?courseId=${certIncompleteCourseId}` : (enrolledCourses[0]?.courseId || enrolledCourses[0]?.id ? `/learn-player?courseId=${enrolledCourses[0].courseId || enrolledCourses[0].id}` : '/courses')}
                className="tactile-btn px-4 py-2 rounded-xl bg-[#E5382E] text-white font-bold text-xs shadow-xs hover:bg-[#CC2E25] cursor-pointer"
              >
                Vào Học Tiếp Để Hoàn Thành
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL 3: CERTIFICATE PREVIEW MODAL ================= */}
      <dialog
        ref={certDialogRef}
        closedby="any"
        aria-labelledby="cert-preview-dialog-title"
        onClose={handleCloseCertPreview}
        onPointerDown={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          certDialogPressedOutsideRef.current =
            e.clientX < rect.left ||
            e.clientX > rect.right ||
            e.clientY < rect.top ||
            e.clientY > rect.bottom;
        }}
        onPointerUp={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const outside =
            e.clientX < rect.left ||
            e.clientX > rect.right ||
            e.clientY < rect.top ||
            e.clientY > rect.bottom;
          if (certDialogPressedOutsideRef.current && outside) {
            e.currentTarget.close();
          }
          certDialogPressedOutsideRef.current = false;
        }}
        className="lms-dialog m-auto bg-white rounded-3xl border border-[#ECECF1] shadow-2xl w-[min(1080px,94vw)] max-w-none max-h-[92vh] p-0 overflow-hidden flex-col animate-pop-in"
      >
        <div className="flex items-center justify-between px-6 sm:px-8 py-4 border-b border-[#ECECF1] shrink-0 bg-white">
          <div className="flex items-center gap-2.5 text-[#102b55]">
            <span className="material-symbols-outlined text-xl text-[#c38a22]">workspace_premium</span>
            <h1 id="cert-preview-dialog-title" className="font-bold text-base text-[#0E1424]">
              Bản In Chứng Chỉ Điện Tử BrainZone
            </h1>
          </div>
          <button
            type="button"
            onClick={handleCloseCertPreview}
            aria-label="Đóng cửa sổ xem trước chứng chỉ"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[#6E6E7A] hover:text-[#17171C] hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        <div className="p-4 sm:p-6 bg-[#e9e9e9] overflow-y-auto custom-scrollbar flex-1">
          {certPreviewModal.isOpen && (
            <CertificateTemplate
              studentName={certPreviewModal.studentName || displayName}
              courseTitle={certPreviewModal.courseTitle}
              issuedAt={certPreviewModal.issuedDate || new Date().toLocaleDateString('vi-VN')}
              certificateUuid={certPreviewModal.certCode}
              headingAs="h2"
              enablePrintPortal={certPreviewModal.isOpen}
            />
          )}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 sm:px-8 py-4 border-t border-[#ECECF1] bg-white shrink-0">
          <Link
            to={`/certificate-verify?cert=${encodeURIComponent(certPreviewModal.certCode)}`}
            className="text-xs text-[#E5382E] font-bold hover:underline flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-sm">qr_code_scanner</span>
            <span>Kiểm tra chữ ký tại Cổng Thẩm Định</span>
          </Link>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={handleCloseCertPreview}
              className="px-4 py-2 rounded-xl border border-[#ECECF1] text-xs font-semibold text-[#6E6E7A] hover:bg-slate-50 cursor-pointer"
            >
              Đóng
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="tactile-btn px-4 py-2.5 rounded-xl border border-[#ECECF1] bg-white hover:bg-slate-50 text-[#0E1424] font-bold text-xs shadow-2xs flex items-center gap-1.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-sm text-[#102b55]">print</span>
              <span>In Chứng Chỉ (A4)</span>
            </button>
            <button
              type="button"
              onClick={() => handleDownloadCertPdf(certPreviewModal.certCode, certPreviewModal.courseTitle, certPreviewModal.downloadUrl)}
              className="tactile-btn px-5 py-2.5 rounded-xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs shadow-xs flex items-center gap-1.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-sm">download</span>
              <span>Tải Bản In PDF Gốc</span>
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
