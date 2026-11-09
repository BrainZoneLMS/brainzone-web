import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import '../../styles/student-dashboard.css';
import { useAuth, useEnrollment, useNotifications } from '../../hooks';
import { tokenStorage } from '../../api/axiosClientApi';
import ProfileModal from '../../components/common/ProfileModal';
import { StatCard, EnrolledCourseCard, CertificateCard } from '../../components/cards';

export default function StudentDashboardPage() {
  const navigate = useNavigate();

  // Hook lấy thông tin người dùng hiện tại (UserController: GET /api/v1/user/me)
  const { user, fetchMe, updateProfile, logout } = useAuth();
  // Hook Enrollment Service & Notification Service
  const { enrollments } = useEnrollment();
  const { notifications } = useNotifications();

  // State điều khiển Profile Modal dạng React Component
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [profileModalTab, setProfileModalTab] = useState('info');

  const isDemo = Boolean(user?.isDemo);

  // Bắt buộc xác thực: Nếu chưa đăng nhập (không có token), chuyển hướng ngay về /login
  useEffect(() => {
    if (!tokenStorage.getAccessToken()) {
      if (window.showToast) {
        window.showToast('Yêu cầu xác thực', 'Vui lòng đăng nhập để truy cập Góc học tập cá nhân.', 'warning');
      }
      navigate('/login', { replace: true });
      return;
    }
    fetchMe();
  }, [fetchMe, navigate]);

  // Expose mở Profile Modal cho các tương tác
  useEffect(() => {
    window.__openReactProfileModal = (tab = 'info') => {
      setProfileModalTab(tab);
      setIsProfileModalOpen(true);
    };
    return () => {
      window.__openReactProfileModal = null;
    };
  }, []);

  const displayName = user?.fullName || 'Học viên';
  const firstName = displayName.split(' ').slice(-1)[0] || 'Học viên';
  const userBio = user?.bio || (isDemo ? 'Học viên chuyên sâu • BrainZone Demo' : 'Học viên StudioLMS');
  const userCode = user?.userId ? '#' + user.userId.slice(0, 8).toUpperCase() : '#STU-MEMBER';
  const userEmail = user?.email || '';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .slice(-2)
    .join('')
    .toUpperCase() || 'HV';

  useEffect(() => {
    const scriptEl = document.createElement('script');
    scriptEl.src = '/scripts/StudentDashboardPage.js';
    document.body.appendChild(scriptEl);
    if (typeof window.initDashboard === 'function') {
      window.initDashboard();
    }
    return () => {
      scriptEl.remove();
    };
  }, []);

  // Xử lý chuyển đổi vai trò an toàn - không chuyển trang nếu không có quyền
  const handleRoleSwitch = (requiredRole, targetPath) => {
    const menu = document.getElementById('roleSwitcherMenu');
    if (menu) menu.classList.add('hidden');

    const userRoles = user?.roles || [];
    if (!userRoles.includes(requiredRole) && !userRoles.includes('ROLE_ADMIN')) {
      if (window.showToast) {
        const roleLabel = requiredRole === 'ROLE_INSTRUCTOR' ? 'Giảng viên (ROLE_INSTRUCTOR)' : 'Quản trị viên (ROLE_ADMIN)';
        window.showToast('Từ chối quyền hạn', `Tài khoản của bạn không có vai trò ${roleLabel}.`, 'warning');
      }
      return;
    }
    navigate(targetPath);
  };

  return (
    <div className="studentdashboardpage-wrapper h-[100dvh] max-h-[100dvh] flex flex-col bg-white text-[#17171C] font-sans antialiased overflow-hidden">
      {/* React Profile & Security Settings Modal */}
      <ProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        initialTab={profileModalTab}
      />

      {/* ================= TOP GLOBAL NAVIGATION HEADER (full-bleed, rigid pinned) ================= */}
      <header className="shrink-0 h-20 bg-white/95 backdrop-blur border-b border-[#ECECF1] shadow-xs z-50 w-full">
        <div className="wrap h-20 flex items-center justify-between gap-6">
          {/* Brand Logo & Mobile Trigger */}
          <div className="flex items-center gap-3 shrink-0">
            <Link to="/" className="flex items-center shrink-0" aria-label="StudioLMS">
              <img
                src="https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/icon-header.png"
                alt="StudioLMS"
                className="h-12 sm:h-14 w-auto object-contain"
                onError={(e) => {
                  try {
                    (new Function('event', 'e', "this.style.display='none';this.nextElementSibling.style.display='block'")).call(e.currentTarget, e, e);
                  } catch (err) {
                    console.error(err);
                  }
                }}
              />
              <span style={{ display: 'none' }} className="font-mono font-bold text-2xl text-navy-900">
                STUDIO<span className="text-brand-500">.LMS</span>
              </span>
            </Link>
            <button
              onClick={(e) => {
                try {
                  (new Function('event', 'e', 'toggleSidebar()')).call(e.currentTarget, e, e);
                } catch (err) {
                  console.error(err);
                }
              }}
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

          {/* Action Area: Notification Bell, Role Switcher, Profile */}
          <div className="flex items-center gap-3.5">
            {/* Notification Bell */}
            <div className="relative" id="notifCenterContainer">
              <button
                id="notifBellBtn"
                onClick={(e) => {
                  try {
                    (new Function('event', 'e', 'toggleNotificationDropdown()')).call(e.currentTarget, e, e);
                  } catch (err) {
                    console.error(err);
                  }
                }}
                className="tactile-btn relative p-2.5 rounded-xl border border-[#ECECF1] bg-[#F7F7F9] hover:bg-slate-100 text-[#17171C] transition-colors cursor-pointer flex items-center justify-center"
                title="Trung tâm thông báo"
              >
                <span className="material-symbols-outlined text-xl text-[#6E6E7A]">notifications</span>
                {isDemo && (
                  <span className="notif-badge-count absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-[#E5382E] text-white text-[10px] font-bold rounded-full flex items-center justify-center font-mono border-2 border-white">
                    3
                  </span>
                )}
              </button>

              {/* Notification Dropdown Popover */}
              <div id="notifDropdown" className="hidden absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-[#ECECF1] rounded-2xl shadow-2xl p-4 z-50 text-xs animate-pop-in space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-[#ECECF1]">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[#E5382E] text-base">notifications_active</span>
                    <span className="font-bold text-sm text-[#0E1424]">Thông Báo Cá Nhân</span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px]">
                    <button
                      onClick={(e) => {
                        try {
                          (new Function('event', 'e', 'markAllNotifsAsRead()')).call(e.currentTarget, e, e);
                        } catch (err) {
                          console.error(err);
                        }
                      }}
                      className="text-[#E5382E] hover:underline font-semibold cursor-pointer"
                    >
                      Đọc tất cả
                    </button>
                    <span className="text-slate-300">|</span>
                    <button
                      onClick={(e) => {
                        try {
                          (new Function('event', 'e', 'clearAllReadNotifs()')).call(e.currentTarget, e, e);
                        } catch (err) {
                          console.error(err);
                        }
                      }}
                      className="text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      Xóa đã đọc
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 pb-1" id="notifTabs">
                  <button
                    onClick={(e) => {
                      try {
                        (new Function('event', 'e', "switchNotifTab('all')")).call(e.currentTarget, e, e);
                      } catch (err) {
                        console.error(err);
                      }
                    }}
                    data-tab="all"
                    className="notif-tab-btn px-3 py-1.5 rounded-lg text-xs font-bold bg-[#E5382E] text-white transition-colors cursor-pointer"
                  >
                    Tất cả
                  </button>
                  <button
                    onClick={(e) => {
                      try {
                        (new Function('event', 'e', "switchNotifTab('unread')")).call(e.currentTarget, e, e);
                      } catch (err) {
                        console.error(err);
                      }
                    }}
                    data-tab="unread"
                    className="notif-tab-btn px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#F8FAFC] text-[#6E6E7A] hover:text-[#17171C] transition-colors cursor-pointer border border-[#ECECF1]"
                  >
                    Chưa đọc
                  </button>
                </div>

                <div id="notifListContainer" className="space-y-2 max-h-72 overflow-y-auto custom-scrollbar pr-0.5"></div>

                <div className="pt-2 border-t border-[#ECECF1]">
                  <button
                    onClick={(e) => {
                      try {
                        (new Function('event', 'e', 'openAllNotificationsModal()')).call(e.currentTarget, e, e);
                      } catch (err) {
                        console.error(err);
                      }
                    }}
                    className="tactile-btn w-full py-2.5 px-3 rounded-xl bg-[#F7F7F9] hover:bg-[#FDECEB] text-[#17171C] hover:text-[#E5382E] font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 border border-[#ECECF1] hover:border-[#FBD8D6] cursor-pointer"
                  >
                    <span>Xem chi tiết</span>
                    <span className="material-symbols-outlined text-base">arrow_forward</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Role Switcher */}
            <div className="relative" id="roleSwitcherContainer">
              <button
                id="roleSwitcherBtn"
                onClick={(e) => {
                  try {
                    (new Function('event', 'e', 'toggleRoleDropdown()')).call(e.currentTarget, e, e);
                  } catch (err) {
                    console.error(err);
                  }
                }}
                className="tactile-btn flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold rounded-xl border border-[#ECECF1] bg-[#F7F7F9] hover:bg-slate-100 text-[#17171C] transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-base text-[#E5382E]">manage_accounts</span>
                <span className="hidden sm:inline">Học viên</span>
                <span className="material-symbols-outlined text-xs text-[#6E6E7A]">expand_more</span>
              </button>
              <div id="roleSwitcherMenu" className="hidden absolute right-0 mt-1.5 w-64 bg-white border border-[#ECECF1] rounded-2xl shadow-xl p-2 z-50 text-xs">
                <div className="px-2.5 py-1 text-[10px] text-[#6E6E7A] uppercase tracking-wider border-b border-slate-100 mb-1 font-bold">
                  Chuyển đổi phân hệ làm việc
                </div>
                <Link to="/" className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-[#F7F7F9] text-[#17171C] transition-colors mb-1">
                  <span className="material-symbols-outlined text-sm text-[#6E6E7A]">person_outline</span>
                  <span>Khách vãng lai &amp; Khám phá</span>
                </Link>
                <button
                  type="button"
                  onClick={() => handleRoleSwitch('ROLE_INSTRUCTOR', '/instructor-studio')}
                  className="w-full text-left flex items-center gap-2.5 p-2 rounded-lg hover:bg-[#F7F7F9] text-[#17171C] transition-colors mb-1 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-sm text-indigo-600">draw</span>
                  <span>Studio Giảng viên</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRoleSwitch('ROLE_ADMIN', '/admin-console')}
                  className="w-full text-left flex items-center gap-2.5 p-2 rounded-lg hover:bg-[#F7F7F9] text-[#17171C] transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-sm text-amber-600">admin_panel_settings</span>
                  <span>Trung tâm Quản trị viên</span>
                </button>
              </div>
            </div>

            {/* Profile Button - Mở Hồ Sơ Cá Nhân & Cài Đặt Bảo Mật */}
            <button
              onClick={() => {
                setProfileModalTab('info');
                setIsProfileModalOpen(true);
              }}
              className="tactile-btn flex items-center gap-2 p-1.5 sm:px-3 sm:py-2 rounded-xl border border-[#ECECF1] bg-[#F7F7F9] hover:bg-slate-100 cursor-pointer"
              title="Mở hồ sơ cá nhân & cài đặt bảo mật"
            >
              <div className="w-8 h-8 rounded-full bg-[#E5382E] text-white flex items-center justify-center font-bold text-xs">{initials}</div>
              <span className="hidden sm:inline text-base font-bold text-[#17171C]">{displayName}</span>
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 flex w-full min-h-0 overflow-hidden relative">
        {/* Mobile Sidebar Backdrop */}
        <div
          id="sidebarBackdrop"
          onClick={(e) => {
            try {
              (new Function('event', 'e', 'toggleSidebar()')).call(e.currentTarget, e, e);
            } catch (err) {
              console.error(err);
            }
          }}
          className="lg:hidden fixed inset-0 bg-slate-900/40 z-35 backdrop-blur-xs hidden transition-opacity"
        ></div>

        {/* ================= SIDEBAR (Cố định cứng 100% vị trí, không di chuyển khi cuộn) ================= */}
        <aside id="sidebar" className="bg-white border-r border-[#F1DAD8] flex flex-col h-full overflow-y-auto custom-scrollbar select-none z-30 shrink-0">
          {/* 1. Mô tả đối tượng */}
          <div className="p-3 flex items-center gap-2.5 border-b border-[#F1DAD8]">
            <div className="min-w-0">
              <div className="text-lg font-bold text-[#0E1424] truncate">{displayName}</div>
              <div className="text-[12px] text-[#6E6E7A] truncate">{userBio}</div>
              <div className="text-[11px] text-[#A6A6B0] font-mono truncate">{userCode} {userEmail ? `• ${userEmail}` : ''}</div>
            </div>
          </div>
          {/* 2-4. Điều hướng */}
          <nav className="p-3 space-y-1" aria-label="Góc học tập">
            <button
              onClick={(e) => {
                try {
                  (new Function('event', 'e', "switchDashTab('courses')")).call(e.currentTarget, e, e);
                } catch (err) {
                  console.error(err);
                }
              }}
              id="nav-courses"
              className="side-item is-active"
            >
              <span className="material-symbols-outlined text-lg shrink-0">school</span>
              <span className="truncate min-w-0">Khóa học của tôi</span>
              <span className="side-count" id="tabCountCourses">{isDemo ? 4 : 0}</span>
            </button>
            <button
              onClick={(e) => {
                try {
                  (new Function('event', 'e', "switchDashTab('certs')")).call(e.currentTarget, e, e);
                } catch (err) {
                  console.error(err);
                }
              }}
              id="nav-certs"
              className="side-item"
            >
              <span className="material-symbols-outlined text-lg shrink-0">workspace_premium</span>
              <span className="truncate min-w-0">Kho chứng chỉ số</span>
              <span className="side-count">{isDemo ? 1 : 0}</span>
            </button>
            <button
              onClick={(e) => {
                try {
                  (new Function('event', 'e', "switchDashTab('notes')")).call(e.currentTarget, e, e);
                } catch (err) {
                  console.error(err);
                }
              }}
              id="nav-notes"
              className="side-item"
            >
              <span className="material-symbols-outlined text-lg shrink-0">edit_note</span>
              <span className="truncate min-w-0">Ghi chú tổng hợp</span>
              <span className="side-count">{isDemo ? 3 : 0}</span>
            </button>
          </nav>
          {/* 5. Video lặp liên tục */}
          <div className="flex-1 min-h-0 p-3 flex items-end">
            <video className="sidebar-video w-full max-h-full object-contain" src="https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/VIDEO/learning.webm" autoPlay muted loop playsInline preload="auto" aria-hidden="true">ko hỗ trợ</video>
          </div>
          {/* 6. footer */}
          <footer className="p-4 text-center text-sm text-[#A6A6B0]">
            © Học cùng BrainZone nhé !!!
          </footer>
        </aside>

        {/* ================= MAIN CONTENT (Vùng duy nhất cuộn lên xuống) ================= */}
        <main id="appMain" className="flex-1 h-full overflow-y-auto min-w-0 px-4 sm:px-6 py-6 space-y-6 custom-scrollbar">
          {/* HERO + KPI */}
          <section className="space-y-4">
            <div className="relative overflow-hidden rounded-2xl text-white px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4" style={{ background: 'linear-gradient(120deg,#6E1712 0%,#A8241D 55%,#CC3A30 100%)', boxShadow: '0 14px 28px -14px rgba(110,23,18,.65),0 4px 10px -4px rgba(110,23,18,.35)' }}>
              <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(circle at 92% 0%,rgba(255,255,255,.14),transparent 55%)' }}></div>
              <div className="relative">
                <h1 className="text-xl font-bold">Chào mừng trở lại, {firstName}!</h1>
                <p className="text-sm text-white/80 mt-0.5">
                  {isDemo ? 'Bạn đang giữ chuỗi học 12 ngày liên tục.' : 'Chào mừng bạn đến với StudioLMS! Hãy chọn khóa học bên dưới để bắt đầu.'}
                </p>
              </div>
              <Link to="/learn-player" className="tactile-btn relative shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/95 text-[#A8241D] font-bold text-sm shadow-md hover:bg-white">
                <span className="material-symbols-outlined text-lg">play_arrow</span><span>Tiếp tục học</span>
              </Link>
            </div>
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
              <StatCard
                title="Streak liên tục"
                value={isDemo ? '12 ngày' : '0 ngày'}
                icon="local_fire_department"
                iconColor="text-[#E5382E]"
                valueColor="text-[#E5382E]"
              />
              <StatCard
                title="Khóa học"
                value={isDemo ? '04 Khóa' : '0 Khóa'}
                icon="menu_book"
                iconColor="text-[#E5382E]"
              />
              <StatCard
                title="Chứng chỉ đạt"
                value={isDemo ? '01 Bản' : '0 Bản'}
                icon="verified"
                iconColor="text-[#E5382E]"
              />
              <StatCard
                title="Tổng giờ học"
                value={isDemo ? '68 giờ' : '0 giờ'}
                icon="schedule"
                iconColor="text-[#E5382E]"
              />
            </div>
          </section>
          <h2 id="paneHeading" className="accent-title text-xl font-bold text-[#0E1424]">Khóa Học Của Tôi</h2>

          {/* ================= PANE 1: ENROLLED COURSES (UC-STU-09) ================= */}
          <section id="paneCourses" className="space-y-6">
            {/* Search, Filters, and Sorting Controls (UX-FIRST) */}
            <div id="courseControlsBar" className="bg-white rounded-2xl border border-[#ECECF1] p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              {/* Search Input */}
              <div className="relative flex-1">
                <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6E6E7A] text-lg">search</span>
                <input
                  type="text"
                  id="courseSearchInput"
                  onInput={(e) => {
                    try {
                      (new Function('event', 'e', 'filterAndRenderCourses()')).call(e.currentTarget, e, e);
                    } catch (err) {
                      console.error(err);
                    }
                  }}
                  placeholder="Tìm kiếm theo tên khóa học hoặc giảng viên..."
                  className="w-full pl-10 pr-4 py-2 bg-[#F8FAFC] border border-[#ECECF1] rounded-xl text-xs text-[#0E1424] placeholder-[#A6A6B0] focus:bg-white focus:outline-none focus:border-[#E5382E] transition-all"
                />
              </div>

              {/* Filter Buttons (Tất cả, Đang học, Đã hoàn thành) */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0" id="courseFilterPills">
                <button
                  onClick={(e) => {
                    try {
                      (new Function('event', 'e', "setCourseStatusFilter('all')")).call(e.currentTarget, e, e);
                    } catch (err) {
                      console.error(err);
                    }
                  }}
                  data-status="all"
                  className="course-filter-pill px-3 py-1.5 rounded-lg text-xs font-bold bg-[#E5382E] text-white shadow-xs cursor-pointer transition-all"
                >
                  Tất cả ({isDemo ? 4 : 0})
                </button>
                <button
                  onClick={(e) => {
                    try {
                      (new Function('event', 'e', "setCourseStatusFilter('in_progress')")).call(e.currentTarget, e, e);
                    } catch (err) {
                      console.error(err);
                    }
                  }}
                  data-status="in_progress"
                  className="course-filter-pill px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#F8FAFC] text-[#6E6E7A] hover:text-[#17171C] border border-[#ECECF1] cursor-pointer transition-all"
                >
                  Đang học ({isDemo ? 3 : 0})
                </button>
                <button
                  onClick={(e) => {
                    try {
                      (new Function('event', 'e', "setCourseStatusFilter('completed')")).call(e.currentTarget, e, e);
                    } catch (err) {
                      console.error(err);
                    }
                  }}
                  data-status="completed"
                  className="course-filter-pill px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#F8FAFC] text-[#6E6E7A] hover:text-[#17171C] border border-[#ECECF1] cursor-pointer transition-all"
                >
                  Đã hoàn thành ({isDemo ? 1 : 0})
                </button>
              </div>

              {/* Sort Dropdown */}
              <div className="flex items-center gap-2 shrink-0 text-xs">
                <span className="text-[#6E6E7A] hidden lg:inline font-medium">Sắp xếp:</span>
                <select
                  id="courseSortSelect"
                  onChange={(e) => {
                    try {
                      (new Function('event', 'e', 'filterAndRenderCourses()')).call(e.currentTarget, e, e);
                    } catch (err) {
                      console.error(err);
                    }
                  }}
                  className="px-3 py-2 bg-[#F8FAFC] border border-[#ECECF1] rounded-xl text-xs font-semibold text-[#0E1424] focus:bg-white focus:outline-none focus:border-[#E5382E] cursor-pointer"
                >
                  <option value="recent">Mới truy cập gần nhất</option>
                  <option value="progress_desc">Tiến độ: Cao → Thấp</option>
                  <option value="progress_asc">Tiến độ: Thấp → Cao</option>
                  <option value="title_asc">Tên khóa học (A → Z)</option>
                </select>
              </div>
            </div>

            {/* Course Cards Container */}
            <div id="courseListGrid" className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Rendered via JS */}
            </div>

            {/* Pagination Container (UX-FIRST) */}
            <div id="coursePaginationBar" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-[#ECECF1] text-xs text-[#6E6E7A]">
              <div>
                Hiển thị <span className="font-bold text-[#0E1424]" id="pageRangeText">{isDemo ? '1 - 4' : '0'}</span> trong tổng số <span className="font-bold text-[#0E1424]" id="totalCoursesText">{isDemo ? 4 : 0}</span> khóa học
              </div>
              <div className="flex items-center gap-1.5" id="paginationControls">
                {/* Rendered via JS */}
              </div>
            </div>

            {/* Empty State View (UC-STU-09 Luồng phụ TH1: Học viên chưa ghi danh khóa học nào) */}
            <div id="emptyEnrolledView" className={`${isDemo ? 'hidden' : ''} bg-white rounded-3xl border border-[#ECECF1] p-12 text-center space-y-5 shadow-xs animate-pop-in`}>
              <div className="w-16 h-16 rounded-2xl bg-rose-50 text-[#E5382E] flex items-center justify-center mx-auto">
                <span className="material-symbols-outlined text-3xl">school</span>
              </div>
              <div className="space-y-1.5 max-w-md mx-auto">
                <h3 className="text-lg font-bold text-[#0E1424]">Bạn chưa theo học khóa học nào</h3>
                <p className="text-xs text-[#6E6E7A] leading-relaxed">
                  Khám phá danh mục các khóa học chuyên sâu về Microservices, Kafka, và Cloud Native để bắt đầu nâng tầm kiến trúc phần mềm ngay hôm nay.
                </p>
              </div>
              <Link to="/#khoa-hoc" className="tactile-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs shadow-xs transition-colors">
                <span className="material-symbols-outlined text-base">explore</span>
                <span>Khám Phá Khóa Học Ngay</span>
              </Link>
            </div>
          </section>

    {/* ================= PANE 2: CERTIFICATES (UC-STU-10) ================= */}
    <section id="paneCerts" className="hidden space-y-6">

      {/* Cert Search & Info Bar */}
      <div className="bg-white rounded-2xl border border-[#ECECF1] p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-bold text-sm text-[#0E1424]">Kho Chứng Chỉ Số Mật Mã (Ed25519)</h2>
          <p className="text-xs text-[#6E6E7A]">Tự động phát hành và gắn mã xác thực vĩnh viễn khi đạt đủ 100% điều kiện khóa học</p>
        </div>
        <Link to="/certificate-verify" className="tactile-btn px-4 py-2 rounded-xl border border-[#ECECF1] bg-[#F8FAFC] hover:bg-slate-100 text-xs font-semibold text-[#17171C] flex items-center gap-1.5 shrink-0">
          <span className="material-symbols-outlined text-sm text-blue-600">verified</span>
          <span>Cổng Thẩm Định Công Khai</span>
        </Link>
      </div>

      {/* Certificates Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <CertificateCard
          certificate={{
            certCode: 'LMS-CERT-2026-8821',
            courseTitle: 'Distributed Tracing & Observability Specialist',
            issuedDate: '18/09/2026',
            status: 'verified',
            score: 92,
            signature: '4f8a92bc71e3...d82a10c9e',
          }}
          onPreview={(c) => {
            try {
              if (typeof window.openCertPreviewModal === 'function') {
                window.openCertPreviewModal(c.certCode, c.courseTitle);
              }
            } catch (err) {
              console.error(err);
            }
          }}
          onDownloadPdf={() => {
            try {
              if (typeof window.showToast === 'function') {
                window.showToast('Tải PDF', 'Đang tải bản in chứng chỉ PDF chất lượng cao...', 'success');
              }
            } catch (err) {
              console.error(err);
            }
          }}
        />

        <CertificateCard
          certificate={{
            courseTitle: 'Microservices Architecture Master',
            status: 'pending',
            progress: 65,
            remainingItems: 'Bạn cần hoàn thành thêm 5 bài video còn lại và đạt điểm ≥ 80% ở Bài thi trắc nghiệm cuối khóa để mở khóa chứng chỉ số.',
          }}
          onViewRequirements={() => {
            try {
              if (typeof window.openCertIncompleteModal === 'function') {
                window.openCertIncompleteModal();
              }
            } catch (err) {
              console.error(err);
            }
          }}
        />
      </div>

    </section>

    {/* ================= PANE 3: AGGREGATED NOTES (UC-STU-05/06) ================= */}
    <section id="paneNotes" className="hidden space-y-4 text-xs">
      <div className="bg-white rounded-2xl border border-[#ECECF1] p-4 shadow-xs flex items-center justify-between">
        <div>
          <h2 className="font-bold text-sm text-[#0E1424]">Sổ Tay Ghi Chú Cá Nhân Kèm Mốc Video (Timestamp)</h2>
          <p className="text-xs text-[#6E6E7A]">Tổng hợp tất cả các ghi chú bạn đã lưu trong suốt quá trình theo dõi bài giảng VOD</p>
        </div>
      </div>

      <div className="space-y-3">
        <div className="p-4 bg-white rounded-2xl border border-[#ECECF1] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="space-y-1">
            <div className="font-bold text-[#0E1424]">Compensating Transaction trong Saga Orchestration</div>
            <div className="text-[#6E6E7A]">Khóa học: Thiết Kế Kiến Trúc Microservices Chịu Tải Cao • Bài 3.2 • Mốc 04:15</div>
            <p className="text-[#3F3F49] text-xs">Lưu ý: Không thể rollback trực tiếp DB của service khác, bắt buộc dispatch semantic compensation qua message broker.</p>
          </div>
          <Link to="/learn-player" className="tactile-btn px-3 py-1.5 rounded-lg bg-[#FDECEB] text-[#E5382E] font-bold text-xs shrink-0 flex items-center gap-1">
            <span className="material-symbols-outlined text-sm">play_circle</span>
            <span>Mở tại mốc 04:15</span>
          </Link>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-[#ECECF1] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="space-y-1">
            <div className="font-bold text-[#0E1424]">Context Propagation qua OpenTelemetry Header (traceparent)</div>
            <div className="text-[#6E6E7A]">Khóa học: Distributed Tracing &amp; Observability • Bài 4.1 • Mốc 12:40</div>
            <p className="text-[#3F3F49] text-xs">Header W3C Trace Context chuẩn gồm 4 trường: version, trace-id, parent-id/span-id, trace-flags.</p>
          </div>
          <Link to="/learn-player" className="tactile-btn px-3 py-1.5 rounded-lg bg-[#FDECEB] text-[#E5382E] font-bold text-xs shrink-0 flex items-center gap-1">
            <span className="material-symbols-outlined text-sm">play_circle</span>
            <span>Mở tại mốc 12:40</span>
          </Link>
        </div>
      </div>
    </section>

  </main>
  </div>


  
{/* ================= MODAL 1: DETAILED PROGRESS BREAKDOWN (UC-STU-09 Luồng chính bước 4) ================= */}

  
<div id="courseProgressModal" className="lms-modal hidden fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
    <div className="bg-white rounded-3xl border border-[#ECECF1] shadow-2xl w-full max-w-2xl p-6 sm:p-7 space-y-6 animate-pop-in max-h-[90vh] overflow-y-auto custom-scrollbar">
      
      <div className="flex items-start justify-between pb-4 border-b border-[#ECECF1]">
        <div className="space-y-1">
          <span className="badge badge-red font-mono text-[11px]">TIẾN ĐỘ THỜI GIAN THỰC</span>
          <h2 className="text-lg font-bold text-[#0E1424]" id="modalCourseTitle">Thiết Kế Kiến Trúc Microservices Chịu Tải Cao</h2>
          <p className="text-xs text-[#6E6E7A]">Giảng viên: <strong className="text-[#0E1424]">TS. Nguyễn Hoàng Nam</strong> • Đã hoàn thành 65%</p>
        </div>
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('courseProgressModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-[#6E6E7A] hover:text-[#17171C] p-1 cursor-pointer">
          <span className="material-symbols-outlined text-xl">close</span>
        </button>
      </div>

      {/* Progress Metric Bar */}
      <div className="p-4 bg-[#F8FAFC] rounded-2xl border border-[#ECECF1] grid grid-cols-3 gap-3 text-center text-xs">
        <div>
          <div className="text-[11px] text-[#6E6E7A]">BÀI GIẢNG HOÀN THÀNH</div>
          <div className="text-base font-bold font-mono text-[#0E1424] mt-0.5">18 / 28 Bài</div>
        </div>
        <div>
          <div className="text-[11px] text-[#6E6E7A]">THỜI GIAN TÍCH LŨY</div>
          <div className="text-base font-bold font-mono text-[#E5382E] mt-0.5">31h 15m</div>
        </div>
        <div>
          <div className="text-[11px] text-[#6E6E7A]">ĐIỂM QUIZ CAO NHẤT</div>
          <div className="text-base font-bold font-mono text-emerald-600 mt-0.5">85% ĐẠT</div>
        </div>
      </div>

      {/* Modules Tree */}
      <div className="space-y-4 text-xs">
        <h3 className="font-bold text-xs uppercase tracking-wider text-[#6E6E7A]">Bảng Điều Kiện Hoàn Thành Từng Chương Mục</h3>
        
        {/* Module 1 */}
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/20 p-4 space-y-3">
          <div className="flex items-center justify-between font-bold text-emerald-950">
            <span className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-emerald-600 text-sm">check_circle</span>
              <span>Chương 1: Phân Rã Domain Driven Design (DDD)</span>
            </span>
            <span className="font-mono text-xs text-emerald-700 font-bold">100% HOÀN THÀNH</span>
          </div>
          <div className="divide-y divide-emerald-100/60 pl-5 text-[#3F3F49] text-xs">
            <div className="py-1.5 flex items-center justify-between">
              <span>1.1 Bounded Contexts &amp; Context Mapping (Video)</span>
              <span className="text-emerald-700 font-semibold font-mono">Đã xem 100% • Tích xanh</span>
            </div>
            <div className="py-1.5 flex items-center justify-between">
              <span>1.2 Aggregate Roots &amp; Domain Events (Video)</span>
              <span className="text-emerald-700 font-semibold font-mono">Đã xem 100% • Tích xanh</span>
            </div>
          </div>
        </div>

        {/* Module 2 */}
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/20 p-4 space-y-3">
          <div className="flex items-center justify-between font-bold text-emerald-950">
            <span className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-emerald-600 text-sm">check_circle</span>
              <span>Chương 2: Giao Tiếp Bất Đồng Bộ &amp; Message Broker</span>
            </span>
            <span className="font-mono text-xs text-emerald-700 font-bold">100% HOÀN THÀNH</span>
          </div>
          <div className="divide-y divide-emerald-100/60 pl-5 text-[#3F3F49] text-xs">
            <div className="py-1.5 flex items-center justify-between">
              <span>2.1 Message Broker vs Event Streaming (Bài đọc)</span>
              <span className="text-emerald-700 font-semibold font-mono">Đã đọc xong</span>
            </div>
            <div className="py-1.5 flex items-center justify-between">
              <span>2.2 Bài kiểm tra Quiz giữa kỳ: Messaging Models</span>
              <span className="text-emerald-700 font-bold font-mono">Đạt 85% (Lần 1)</span>
            </div>
          </div>
        </div>

        {/* Module 3 (Current) */}
        <div className="rounded-xl border border-[#E5382E] bg-[#FDECEB]/20 p-4 space-y-3">
          <div className="flex items-center justify-between font-bold text-[#0E1424]">
            <span className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[#E5382E] text-sm">pending</span>
              <span>Chương 3: Distributed Transactions &amp; Saga Pattern</span>
            </span>
            <span className="badge badge-red font-mono text-[11px]">ĐANG HỌC DỞ • 50%</span>
          </div>
          <div className="divide-y divide-slate-200 pl-5 text-xs">
            <div className="py-1.5 flex items-center justify-between">
              <span className="text-emerald-700 font-medium">3.1 Two-Phase Commit (2PC) Antipattern</span>
              <span className="text-emerald-700 font-mono">Đã xong • Tích xanh</span>
            </div>
            <div className="py-1.5 flex items-center justify-between font-bold text-[#E5382E]">
              <span>3.2 Saga Choreography vs Orchestration</span>
              <span className="font-mono">Đang học • Vị trí 07:12</span>
            </div>
            <div className="py-1.5 flex items-center justify-between text-[#6E6E7A]">
              <span className="flex items-center gap-1">
                <span className="material-symbols-outlined text-xs">lock</span>
                <span>3.3 Transactional Outbox Pattern</span>
              </span>
              <span className="font-mono">Chưa mở khóa</span>
            </div>
          </div>
        </div>

        {/* Module 4 & 5 (Locked) */}
        <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 text-[#6E6E7A] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-sm">lock</span>
            <span className="font-bold">Chương 4: Đánh Giá Cuối Khóa &amp; Cấp Bằng</span>
          </div>
          <span className="font-mono text-[11px] uppercase font-bold">Khóa theo quy trình tuần tự</span>
        </div>

      </div>

      {/* Action */}
      <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#ECECF1]">
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('courseProgressModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-4 py-2 rounded-xl border border-[#ECECF1] text-xs font-semibold text-[#6E6E7A] cursor-pointer">
          Đóng
        </button>
        <a href="learn-player.html" className="tactile-btn px-5 py-2.5 rounded-xl bg-[#E5382E] text-white font-bold text-xs shadow-xs hover:bg-[#CC2E25] flex items-center gap-1.5 cursor-pointer">
          <span className="material-symbols-outlined text-sm">play_arrow</span>
          <span>Tiếp Tục Học Ngay</span>
        </a>
      </div>

    </div>
  </div>


  
{/* ================= MODAL 2: INCOMPLETE CERTIFICATE REQUIREMENTS (UC-STU-10 TH1) ================= */}

  
<div id="certIncompleteModal" className="lms-modal hidden fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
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
        Theo quy tắc khảo thí <strong>BR-PROGRESS-02</strong>, hệ thống chỉ tự động sinh mã số và tệp PDF chứng chỉ số sau khi học viên đáp ứng đầy đủ $100\%$ các tiêu chí sau:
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
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('certIncompleteModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-4 py-2 rounded-xl border border-[#ECECF1] text-xs font-semibold text-[#6E6E7A] cursor-pointer">
          Đã Hiểu
        </button>
        <a href="learn-player.html" className="tactile-btn px-4 py-2 rounded-xl bg-[#E5382E] text-white font-bold text-xs shadow-xs hover:bg-[#CC2E25] cursor-pointer">
          Vào Học Tiếp Để Hoàn Thành
        </a>
      </div>

    </div>
  </div>


  
{/* ================= MODAL 3: CERTIFICATE PREVIEW MODAL (UC-STU-10) ================= */}

  
<div id="certPreviewModal" className="lms-modal hidden fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
    <div className="bg-white rounded-3xl border border-[#ECECF1] shadow-2xl w-full max-w-3xl p-6 sm:p-8 space-y-6 animate-pop-in max-h-[90vh] overflow-y-auto custom-scrollbar">
      
      <div className="flex items-center justify-between pb-3 border-b border-[#ECECF1]">
        <div className="flex items-center gap-2 text-emerald-700">
          <span className="material-symbols-outlined text-xl">workspace_premium</span>
          <h2 className="font-bold text-base text-[#0E1424]">Bản In Chứng Chỉ Điện Tử Độc Quyền</h2>
        </div>
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('certPreviewModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-[#6E6E7A] hover:text-[#17171C] cursor-pointer">
          <span className="material-symbols-outlined text-lg">close</span>
        </button>
      </div>

      {/* Certificate Visual Bordered Canvas */}
      <div className="border-4 border-double border-[#0E1424] p-8 sm:p-10 rounded-2xl bg-gradient-to-br from-amber-50/20 via-white to-slate-50 relative text-center space-y-6">
        <div className="text-[11px] tracking-widest font-mono text-[#6E6E7A] uppercase">
          HỌC VIỆN KỸ SƯ HỆ THỐNG PHẦN MỀM • STUDIOLMS
        </div>
        <div className="text-2xl sm:text-3xl font-extrabold text-[#0E1424] font-serif">
          GIẤY CHỨNG NHẬN HOÀN THÀNH
        </div>
        <div className="text-xs text-[#6E6E7A]">Chứng nhận học viên xuất sắc:</div>
        <div className="text-2xl font-bold text-[#E5382E] tracking-tight">{displayName.toUpperCase()}</div>
        <div className="text-xs text-[#3F3F49] max-w-lg mx-auto leading-relaxed">
          Đã xuất sắc hoàn thành trọn vẹn chương trình đào tạo chuyên sâu và vượt qua kỳ thi khảo thí độc lập môn học:
        </div>
        <div className="text-lg font-bold text-[#0E1424] max-w-md mx-auto" id="previewCertTitle">
          Distributed Tracing &amp; Observability với OpenTelemetry &amp; Grafana
        </div>
        
        <div className="pt-6 border-t border-[#ECECF1] grid grid-cols-3 gap-4 text-xs font-mono">
          <div>
            <div className="text-[11px] text-[#6E6E7A]">MÃ XÁC THỰC UUID</div>
            <div className="font-bold text-[#0E1424] mt-0.5" id="previewCertCode">LMS-CERT-2026-8821</div>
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

      {/* Action Area */}
      <div className="flex items-center justify-between pt-2">
        <a href="certificate-verify.html?cert=LMS-CERT-2026-8821" className="text-xs text-[#E5382E] font-bold hover:underline flex items-center gap-1">
          <span className="material-symbols-outlined text-sm">qr_code_scanner</span>
          <span>Kiểm tra chữ ký tại Cổng Thẩm Định</span>
        </a>
        <div className="flex items-center gap-2">
          <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('certPreviewModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-4 py-2 rounded-xl border border-[#ECECF1] text-xs font-semibold text-[#6E6E7A] cursor-pointer">
            Đóng
          </button>
          <button onClick={(e) => { try { (new Function('event', 'e', "showToast('Tải PDF', 'Đang tải tệp PDF chứng chỉ có nhúng chữ ký số...', 'success')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-5 py-2.5 rounded-xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs shadow-xs flex items-center gap-1.5 cursor-pointer">
            <span className="material-symbols-outlined text-sm">download</span>
            <span>Tải Bản In PDF Gốc</span>
          </button>
        </div>
      </div>

    </div>
  </div>


  
{/* Shared Global Modals & JS Components */}

  



  
{/* Dashboard Controller Script (UC-STU-09 & UC-STU-10) */}

  





    </div>
  );
}
