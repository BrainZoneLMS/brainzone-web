import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import '../../styles/instructor-studio.css';
import { useAuth, useCourses, useCommunity } from '../../hooks';
import { tokenStorage } from '../../api/axiosClientApi';
import ProfileModal from '../../components/common/ProfileModal';

export default function InstructorStudioPage() {
  const navigate = useNavigate();

  // Hook thông tin Giảng viên (UserController) & Quản lý khóa học (Course Service)
  const { user, fetchMe, logout } = useAuth();
  const { courses } = useCourses();
  // TODO: Gọi courseService.createCourse() / updateCourse() cho Studio giảng viên khi API sẵn sàng

  // Bắt buộc xác thực & Phân quyền ROLE_INSTRUCTOR / ROLE_ADMIN
  useEffect(() => {
    const token = tokenStorage.getAccessToken();
    if (!token) {
      if (window.showToast) {
        window.showToast('Yêu cầu xác thực', 'Vui lòng đăng nhập bằng tài khoản Giảng viên để truy cập Studio.', 'warning');
      }
      navigate('/login', { replace: true });
      return;
    }
    const currentRoles = user?.roles || tokenStorage.getCurrentUser()?.roles || [];
    if (currentRoles.length > 0 && !currentRoles.includes('ROLE_INSTRUCTOR') && !currentRoles.includes('ROLE_ADMIN')) {
      if (window.showToast) {
        window.showToast('Từ chối quyền hạn', 'Tài khoản của bạn không có vai trò Giảng viên (ROLE_INSTRUCTOR).', 'error');
      }
      navigate('/student-dashboard', { replace: true });
      return;
    }
    fetchMe();
  }, [user, fetchMe, navigate]);

  const instructorName = user?.fullName || 'Giảng viên';
  const instructorEmail = user?.email || 'instructor@brainzone.vn';
  const instructorCode = user?.userId ? '#' + user.userId.slice(0, 8).toUpperCase() : '#INS-STUDIO';
  const instructorBio = user?.bio || 'Lead Architect & Giảng viên • BrainZone';
  const instructorInitials = instructorName.split(' ').filter(Boolean).map(w => w[0]).slice(-2).join('').toUpperCase() || 'GV';

  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [profileModalTab, setProfileModalTab] = useState('info');

  useEffect(() => {
    window.__openReactProfileModal = (tab = 'info') => {
      setProfileModalTab(tab);
      setIsProfileModalOpen(true);
    };
    window.openProfileModal = window.__openReactProfileModal;
    window.openInstructorProfileModal = window.__openReactProfileModal;
    return () => {
      window.__openReactProfileModal = null;
      window.openProfileModal = null;
      window.openInstructorProfileModal = null;
    };
  }, []);

  useEffect(() => {
    const scriptEl = document.createElement('script');
    scriptEl.src = '/scripts/InstructorStudioPage.js';
    document.body.appendChild(scriptEl);
    return () => {
      scriptEl.remove();
    };
  }, []);

  return (
    <div className="instructorstudiopage-wrapper h-[100dvh] max-h-[100dvh] flex flex-col font-sans antialiased text-[#17171C] overflow-hidden bg-[#F8FAFC]">
      {/* Profile & Security Modal */}
      <ProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        initialTab={profileModalTab}
      />

{/* ================= TOP GLOBAL / STUDIO NAVIGATION HEADER (full-bleed, rigid pinned) ================= */}

<header className="shrink-0 h-20 bg-white/95 backdrop-blur border-b border-[#ECECF1] shadow-xs flex items-center justify-between px-4 sm:px-6 lg:px-8 gap-3 sm:gap-4 z-50 w-full">
    
    {/* Left: Mobile Menu Toggle, Brand Logo & Course Title Display */}
    <div className="flex items-center gap-6 sm:gap-9 min-w-0">
      <div className="flex items-center gap-3 shrink-0">
        {/* Mobile Sidebar Toggle */}
        <button onClick={(e) => { try { (new Function('event', 'e', "toggleMobileSidebar()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="lg:hidden p-2 rounded-xl border border-[#ECECF1] text-slate-600 hover:bg-slate-100 cursor-pointer" aria-label="Mở menu">
          <span className="material-symbols-outlined text-xl">menu</span>
        </button>

        {/* Brand Logo (Giữ kích thước chuẩn logo lớn như student-dashboard.html) */}
        <a href="index.html" className="flex items-center shrink-0" aria-label="StudioLMS">
          <img src="https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/icon-header.png" alt="StudioLMS" className="h-12 sm:h-14 w-auto object-contain" onError={(e) => { try { (new Function('event', 'e', "this.style.display='none';this.nextElementSibling.style.display='block'")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} />
          <span style={{"display":"none"}} className="font-mono font-bold text-2xl text-navy-900">STUDIO<span className="text-brand-500">.LMS</span></span>
        </a>
      </div>

      {/* Course Title Dropdown Selector (Giảm lại xíu vừa vặn, thanh thoát, không tràn đè) */}
      <div className="relative min-w-0 shrink" id="courseDropdownContainer">
        <button id="courseDropdownBtn" onClick={(e) => { try { (new Function('event', 'e', "toggleCourseDropdown()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn group flex items-center gap-1.5 p-1 sm:px-2 sm:py-1 rounded-xl border border-transparent hover:border-[#ECECF1] hover:bg-slate-50 transition-all cursor-pointer text-left max-w-[190px] sm:max-w-[260px] lg:max-w-[320px] shrink" title="Bấm để chuyển đổi khóa học đang thiết kế">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span id="headerCourseCode" className="text-[10px] font-mono font-bold text-[#6E6E7A]">#CRS-8821</span>
              <span id="courseStatusBadge" className="badge badge-green font-mono text-[9px] font-bold px-1.5 py-0.2">ĐÃ XUẤT BẢN</span>
            </div>
            <div className="flex items-center gap-1 mt-0.5">
              <h1 id="currentCourseTitleDisplay" className="text-xs sm:text-sm font-bold text-[#0E1424] truncate tracking-tight group-hover:text-[#E5382E] transition-colors max-w-[140px] sm:max-w-[200px] lg:max-w-[260px]">
                Thiết Kế Kiến Trúc Microservices Chịu Tải Cao
              </h1>
              <span id="courseDropdownArrow" className="material-symbols-outlined text-base text-[#6E6E7A] group-hover:text-[#0E1424] transition-transform duration-200 shrink-0">expand_more</span>
            </div>
          </div>
        </button>

        {/* Course Dropdown Popover Menu */}
        <div id="courseDropdownMenu" className="hidden absolute left-0 mt-4 w-[340px] sm:w-[400px] bg-white border border-[#ECECF1] rounded-none shadow-2xl p-4 z-50 animate-pop-in space-y-2.5">
          
          <div className="px-1 py-1 flex items-center justify-between border-b border-slate-100">
            <div className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-sm text-[#E5382E]">history</span>
              <span className="text-[11px] font-bold text-[#6E6E7A] uppercase tracking-wider">3 Thiết kế mới nhất</span>
            </div>
            <span className="badge badge-amber font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-none">Gần đây</span>
          </div>

          {/* 3 Latest Designs List (Dynamic from JS) */}
          <div className="space-y-2" id="latestCoursesList">
            {/* Course 1 (Active) */}
            <button onClick={(e) => { try { (new Function('event', 'e', "selectCourseFromDropdown('CRS-8821')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="w-full text-left p-2.5 rounded-none bg-[#FDECEB]/70 border border-[#FBD8D6] hover:bg-[#FDECEB] transition-all cursor-pointer flex items-center justify-between gap-3 group">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono font-bold text-[#E5382E]">#CRS-8821</span>
                  <span className="badge badge-green font-mono text-[9px] font-bold px-1.5 py-0.2 rounded-none">LIVE</span>
                  <span className="text-[10px] text-[#6E6E7A] font-medium">Vừa chỉnh sửa</span>
                </div>
                <div className="text-xs font-bold text-[#0E1424] truncate mt-0.5 group-hover:text-[#E5382E]">
                  Thiết Kế Kiến Trúc Microservices Chịu Tải Cao
                </div>
              </div>
              <span className="material-symbols-outlined text-sm text-[#E5382E] shrink-0">check_circle</span>
            </button>

            {/* Course 2 */}
            <button onClick={(e) => { try { (new Function('event', 'e', "selectCourseFromDropdown('CRS-2048')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="w-full text-left p-2.5 rounded-none bg-white border border-transparent hover:border-[#ECECF1] hover:bg-slate-50 transition-all cursor-pointer flex items-center justify-between gap-3 group">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono font-bold text-[#6E6E7A]">#CRS-2048</span>
                  <span className="badge badge-amber font-mono text-[9px] font-bold px-1.5 py-0.2 rounded-none">NHÁP v0.4</span>
                  <span className="text-[10px] text-[#6E6E7A] font-medium">2 giờ trước</span>
                </div>
                <div className="text-xs font-bold text-[#0E1424] truncate mt-0.5 group-hover:text-[#E5382E]">
                  Lập Trình Go &amp; Distributed Systems Core
                </div>
              </div>
              <span className="material-symbols-outlined text-sm text-[#A6A6B0] shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">arrow_forward</span>
            </button>

            {/* Course 3 */}
            <button onClick={(e) => { try { (new Function('event', 'e', "selectCourseFromDropdown('CRS-1002')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="w-full text-left p-2.5 rounded-none bg-white border border-transparent hover:border-[#ECECF1] hover:bg-slate-50 transition-all cursor-pointer flex items-center justify-between gap-3 group">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono font-bold text-[#6E6E7A]">#CRS-1002</span>
                  <span className="badge badge-green font-mono text-[9px] font-bold px-1.5 py-0.2 rounded-none">LIVE</span>
                  <span className="text-[10px] text-[#6E6E7A] font-medium">Hôm qua</span>
                </div>
                <div className="text-xs font-bold text-[#0E1424] truncate mt-0.5 group-hover:text-[#E5382E]">
                  Hướng Dẫn Docker &amp; K8s Từ Cơ Bản Đến Nâng Cao
                </div>
              </div>
              <span className="material-symbols-outlined text-sm text-[#A6A6B0] shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">arrow_forward</span>
            </button>
          </div>

          {/* Bottom Action: Xem thêm (show ra hết tất cả) */}
          <div className="pt-2 border-t border-[#ECECF1] flex items-center gap-2">
            <button onClick={(e) => { try { (new Function('event', 'e', "openAllCoursesModal()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn flex-1 py-2 px-3 rounded-none bg-white hover:bg-[#FDECEB] text-[#17171C] hover:text-[#E5382E] font-bold text-xs transition-colors flex items-center justify-center gap-1.5 border border-[#ECECF1] hover:border-[#FBD8D6] cursor-pointer">
              <span className="material-symbols-outlined text-base">apps</span>
              <span>Xem thêm (Tất cả 12 khóa học)</span>
            </button>
          </div>
        </div>
      </div>
    </div>

    {/* Right: Version Mode Switcher & Quick Actions (Giảm lại xíu gọn gàng, tinh tế) */}
    <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
      
      {/* Live vs Shadow Draft Version Switcher */}
      <div className="bg-white border border-[#ECECF1] rounded-xl p-1 flex items-center gap-1 text-xs">
        <button id="btnVersionLive" onClick={(e) => { try { (new Function('event', 'e', "setVersionMode('live')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-2.5 sm:px-3 py-1.5 rounded-lg text-[#6E6E7A] hover:text-[#17171C] font-bold transition-all flex items-center gap-1 cursor-pointer">
          <span className="material-symbols-outlined text-base text-emerald-600">verified</span>
          <span className="hidden md:inline">Bản trực tiếp</span> v1.2
        </button>
        <button id="btnVersionDraft" onClick={(e) => { try { (new Function('event', 'e', "setVersionMode('draft')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-2.5 sm:px-3 py-1.5 rounded-lg bg-amber-100 text-amber-950 font-bold border border-amber-300 transition-all flex items-center gap-1 cursor-pointer shadow-2xs">
          <span className="material-symbols-outlined text-base text-amber-700">edit_document</span>
          <span className="hidden md:inline">Bản nháp</span> v1.3
        </button>
      </div>

      {/* Action Button: Discard Draft */}
      <button id="btnDiscardDraft" onClick={(e) => { try { (new Function('event', 'e', "openDiscardDraftModal()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs transition-all flex items-center gap-1 cursor-pointer" title="Hủy toàn bộ bản nháp song song">
        <span className="material-symbols-outlined text-base text-rose-700">delete_sweep</span>
        <span className="hidden lg:inline">Hủy Nháp</span>
      </button>

      {/* Dynamic Action Button: Submit for Review */}
      <button id="btnSubmitReview" onClick={(e) => { try { (new Function('event', 'e', "handleSubmitReviewClick()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-[11px] sm:text-[13px] shadow-xs flex items-center gap-1 cursor-pointer transition-all">
        <span className="material-symbols-outlined text-base">send</span>
        <span id="btnSubmitReviewText" className="hidden sm:inline">Gửi Duyệt</span>
        <span className="sm:hidden">Gửi Duyệt</span>
      </button>

      {/* Notification Bell */}
      <div className="relative" id="notifCenterContainer">
        <button id="notifBellBtn" onClick={(e) => { try { (new Function('event', 'e', "toggleNotificationDropdown()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn relative p-2 sm:p-2.5 rounded-xl border border-[#ECECF1] bg-white hover:bg-slate-50 text-[#17171C] transition-colors cursor-pointer flex items-center justify-center" title="Trung tâm thông báo">
          <span className="material-symbols-outlined text-xl text-[#6E6E7A]">notifications</span>
          <span className="notif-badge-count absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 bg-[#E5382E] text-white text-[10px] font-bold rounded-full flex items-center justify-center font-mono border-2 border-white">
            3
          </span>
        </button>

        {/* Notification Dropdown Popover */}
        <div id="notifDropdown" className="hidden absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-[#ECECF1] rounded-2xl shadow-2xl p-4 z-50 text-xs animate-pop-in space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-[#ECECF1]">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[#E5382E] text-base">notifications_active</span>
              <span className="font-bold text-sm text-[#0E1424]">Thông Báo Cá Nhân</span>
            </div>
            <div className="flex items-center gap-2 text-[11px]">
              <button onClick={(e) => { try { (new Function('event', 'e', "markAllNotifsAsRead()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-[#E5382E] hover:underline font-semibold cursor-pointer">
                Đọc tất cả
              </button>
              <span className="text-slate-300">|</span>
              <button onClick={(e) => { try { (new Function('event', 'e', "clearAllReadNotifs()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-slate-500 hover:text-slate-800 cursor-pointer">
                Xóa đã đọc
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5 pb-1" id="notifTabs">
            <button onClick={(e) => { try { (new Function('event', 'e', "switchNotifTab('all')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} data-tab="all" className="notif-tab-btn px-3 py-1.5 rounded-xl text-xs font-bold bg-[#E5382E] text-white transition-colors cursor-pointer">Tất cả</button>
            <button onClick={(e) => { try { (new Function('event', 'e', "switchNotifTab('unread')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} data-tab="unread" className="notif-tab-btn px-3 py-1.5 rounded-xl text-xs font-semibold bg-white text-[#6E6E7A] hover:text-[#17171C] transition-colors cursor-pointer border border-[#ECECF1]">Chưa đọc</button>
          </div>

          <div id="notifListContainer" className="space-y-2 max-h-72 overflow-y-auto custom-scrollbar pr-0.5"></div>

          <div className="pt-2 border-t border-[#ECECF1]">
            <button onClick={(e) => { try { (new Function('event', 'e', "openAllNotificationsModal()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn w-full py-2.5 px-3 rounded-xl bg-white hover:bg-[#FDECEB] text-[#17171C] hover:text-[#E5382E] font-bold text-xs transition-colors flex items-center justify-center gap-1.5 border border-[#ECECF1] hover:border-[#FBD8D6] cursor-pointer">
              <span>Xem chi tiết</span>
              <span className="material-symbols-outlined text-base">arrow_forward</span>
            </button>
          </div>
        </div>
      </div>

      {/* Role Switcher */}
      <div className="relative" id="roleSwitcherContainer">
        <button id="roleSwitcherBtn" onClick={(e) => { try { (new Function('event', 'e', "toggleRoleDropdown()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold rounded-xl border border-[#ECECF1] bg-white hover:bg-slate-50 text-[#17171C] transition-colors cursor-pointer">
          <span className="material-symbols-outlined text-base text-[#E5382E]">manage_accounts</span>
          <span className="hidden md:inline">Giảng viên</span>
          <span className="material-symbols-outlined text-sm text-[#6E6E7A]">expand_more</span>
        </button>
        <div id="roleSwitcherMenu" className="hidden absolute right-0 mt-2 w-64 bg-white border border-[#ECECF1] rounded-2xl shadow-xl p-2 z-50 text-xs">
          <div className="px-2.5 py-1 text-[10px] text-[#6E6E7A] uppercase tracking-wider border-b border-slate-100 mb-1 font-bold">
            Chuyển đổi phân hệ làm việc
          </div>
          <a href="index.html" className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-slate-50 text-[#17171C] transition-colors mb-1 font-medium">
            <span className="material-symbols-outlined text-sm text-[#6E6E7A]">person_outline</span>
            <span>Khách vãng lai &amp; Khám phá</span>
          </a>
          <a href="student-dashboard.html" className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-slate-50 text-[#17171C] transition-colors mb-1 font-medium">
            <span className="material-symbols-outlined text-sm text-blue-600">school</span>
            <span>Dashboard Sinh viên</span>
          </a>
          <a href="admin-console.html" className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-slate-50 text-[#17171C] transition-colors font-medium">
            <span className="material-symbols-outlined text-sm text-amber-600">admin_panel_settings</span>
            <span>Trung tâm Quản trị viên</span>
          </a>
          <div className="border-t border-slate-100 mt-1 pt-1">
            <button
              onClick={() => {
                logout();
                navigate('/login');
              }}
              className="w-full flex items-center gap-2.5 p-2 rounded-xl text-rose-600 hover:bg-rose-50 font-bold transition-colors cursor-pointer text-xs"
            >
              <span className="material-symbols-outlined text-sm">logout</span>
              <span>Đăng xuất Giảng viên</span>
            </button>
          </div>
        </div>
      </div>

      {/* User Profile Button (Hồ Sơ Cá Nhân & Cài Đặt Bảo Mật) */}
      <button
        onClick={() => {
          setProfileModalTab('info');
          setIsProfileModalOpen(true);
        }}
        id="userProfileBtn"
        className="tactile-btn flex items-center gap-2 p-1 sm:px-2.5 sm:py-1.5 rounded-xl border border-[#ECECF1] bg-white hover:bg-slate-50 text-[#0E1424] cursor-pointer transition-colors shadow-2xs"
        title="Hồ Sơ Cá Nhân & Cài Đặt Bảo Mật"
      >
        <div className="w-8 h-8 rounded-full bg-[#0E1424] text-white flex items-center justify-center font-bold text-xs shadow-2xs shrink-0">
          {instructorInitials}
        </div>
        <div className="hidden sm:flex flex-col text-left min-w-0">
          <span className="text-xs sm:text-sm font-bold text-[#0E1424] truncate leading-tight">{instructorName}</span>
          <span className="text-[10px] text-[#6E6E7A] font-medium leading-none">{instructorCode}</span>
        </div>
      </button>

    </div>
  </header>


  
{/* ================= WORKSPACE WRAPPER (SIDEBAR + MAIN CONTENT) ================= */}

<div className="flex-1 flex w-full min-h-0 overflow-hidden relative">

    {/* ================= STUDIO SIDEBAR NAVIGATION (Cố định cứng vị trí, không di chuyển khi cuộn) ================= */}
  <aside id="studioSidebar" className="hidden lg:flex w-60 xl:w-[17rem] shrink-0 bg-white border-r border-[#F1DAD8] flex-col h-full overflow-y-auto custom-scrollbar select-none shadow-xs z-30">
    
    {/* 1. Thông Tin Giảng Viên (tương tự student-dashboard.html) */}
    <div
      onClick={() => {
        setProfileModalTab('info');
        setIsProfileModalOpen(true);
      }}
      className="p-3.5 sm:p-4 flex items-center justify-between gap-2.5 border-b border-[#F1DAD8] bg-white cursor-pointer hover:bg-slate-50 transition-colors"
      title="Mở Hồ Sơ Cá Nhân & Cài Đặt Bảo Mật"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-9 h-9 shrink-0 rounded-xl bg-[#0E1424] text-white flex items-center justify-center font-bold text-xs shadow-2xs">
          {instructorInitials}
        </div>
        <div className="min-w-0">
          <div className="text-sm font-bold text-[#0E1424] truncate">{instructorName}</div>
          <div className="text-[11px] text-[#6E6E7A] truncate">{instructorBio}</div>
          <div className="text-[10px] text-[#A6A6B0] font-mono truncate">{instructorCode} • {instructorEmail}</div>
        </div>
      </div>
      <button onClick={(e) => { try { (new Function('event', 'e', "toggleMobileSidebar()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="lg:hidden p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer" title="Đóng menu">
        <span className="material-symbols-outlined text-lg">close</span>
      </button>
    </div>

    {/* 2. Navigation Tabs Nghiệp Vụ */}
    
    <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto custom-scrollbar">
        <div className="px-2.5 pb-1 text-[10px] font-bold text-[#6E6E7A] uppercase tracking-wider">Tổng quan &amp; Điều hành</div>
        
        {/* Tab 0: TRANG CHỦ & THÔNG TIN ƯU TIÊN (Active by default) */}
        <button onClick={(e) => { try { (new Function('event', 'e', "switchStudioTab('home')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} id="tabNavHome" className="w-full text-left px-3.5 py-2.5 text-xs font-bold rounded-xl text-white bg-[#A8241D] border border-[#A8241D] transition-all flex items-center gap-2.5 cursor-pointer shadow-2xs relative">
          <span className="material-symbols-outlined text-lg">dashboard</span>
          <span className="flex-1">Trang Chủ &amp; Ưu Tiên</span>
          <span className="badge badge-red font-mono text-[9px] font-bold px-1.5 py-0.2">3 GẤP</span>
        </button>

        <div className="px-2.5 pt-2 pb-1 text-[10px] font-bold text-[#6E6E7A] uppercase tracking-wider">Nghiệp vụ giảng dạy</div>

        <button onClick={(e) => { try { (new Function('event', 'e', "switchStudioTab('curriculum')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} id="tabNavCurriculum" className="w-full text-left px-3.5 py-2.5 text-xs font-semibold rounded-xl text-[#6E6E7A] hover:text-[#0E1424] hover:bg-slate-50 border border-transparent transition-all flex items-center gap-2.5 cursor-pointer relative">
          <span className="material-symbols-outlined text-lg">account_tree</span>
          <span className="flex-1">Đề Cương &amp; Bài Học</span>
        </button>

        <button onClick={(e) => { try { (new Function('event', 'e', "switchStudioTab('media')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} id="tabNavMedia" className="w-full text-left px-3.5 py-2.5 text-xs font-semibold rounded-xl text-[#6E6E7A] hover:text-[#0E1424] hover:bg-slate-50 border border-transparent transition-all flex items-center gap-2.5 cursor-pointer">
          <span className="material-symbols-outlined text-lg">video_library</span>
          <span className="flex-1">Video &amp; Tài Liệu</span>
        </button>

        <button onClick={(e) => { try { (new Function('event', 'e', "switchStudioTab('quizbank')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} id="tabNavQuizbank" className="w-full text-left px-3.5 py-2.5 text-xs font-semibold rounded-xl text-[#6E6E7A] hover:text-[#0E1424] hover:bg-slate-50 border border-transparent transition-all flex items-center gap-2.5 cursor-pointer">
          <span className="material-symbols-outlined text-lg">quiz</span>
          <span className="flex-1">Ngân Hàng Đề Thi</span>
        </button>

        <button onClick={(e) => { try { (new Function('event', 'e', "switchStudioTab('qa')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} id="tabNavQa" className="w-full text-left px-3.5 py-2.5 text-xs font-semibold rounded-xl text-[#6E6E7A] hover:text-[#0E1424] hover:bg-slate-50 border border-transparent transition-all flex items-center gap-2.5 cursor-pointer relative">
          <span className="material-symbols-outlined text-lg">question_answer</span>
          <span className="flex-1">Hỏi Đáp Học Viên</span>
          <span id="qaUnreadBadge" className="px-1.5 py-0.5 rounded-full bg-[#E5382E] text-white text-[10px] font-bold font-mono">3</span>
        </button>

        <button onClick={(e) => { try { (new Function('event', 'e', "switchStudioTab('announcements')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} id="tabNavAnnouncements" className="w-full text-left px-3.5 py-2.5 text-xs font-semibold rounded-xl text-[#6E6E7A] hover:text-[#0E1424] hover:bg-slate-50 border border-transparent transition-all flex items-center gap-2.5 cursor-pointer">
          <span className="material-symbols-outlined text-lg">campaign</span>
          <span className="flex-1">Bản Tin Khóa Học</span>
        </button>

        <button onClick={(e) => { try { (new Function('event', 'e', "switchStudioTab('analytics')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} id="tabNavAnalytics" className="w-full text-left px-3.5 py-2.5 text-xs font-semibold rounded-xl text-[#6E6E7A] hover:text-[#0E1424] hover:bg-slate-50 border border-transparent transition-all flex items-center gap-2.5 cursor-pointer">
          <span className="material-symbols-outlined text-lg">analytics</span>
          <span className="flex-1">Báo Cáo &amp; Thống Kê</span>
        </button>
      </nav>

    {/* 4. Sidebar Footer */}
    <div className="p-3 border-t border-[#ECECF1] bg-white flex items-center justify-between text-xs">
      <a href="index.html" className="flex items-center gap-1.5 text-xs text-[#6E6E7A] hover:text-[#E5382E] transition-colors py-1 px-2 rounded-lg hover:bg-white" title="Trở về cổng chính">
        <span className="material-symbols-outlined text-base">arrow_back</span>
        <span className="font-medium">Về trang chủ</span>
      </a>
      <span className="text-[10px] text-[#A6A6B0] font-mono">v1.2 Studio</span>
    </div>
  </aside>

  {/* Mobile Sidebar Backdrop */}
  <div id="sidebarBackdrop" onClick={(e) => { try { (new Function('event', 'e', "toggleMobileSidebar()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="fixed inset-0 bg-black/50 backdrop-blur-xs z-[65] lg:hidden hidden"></div>

    {/* ================= RIGHT COLUMN: MAIN WORKSPACE ================= */}
    <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
      
      {/* Mobile course title fallback if screen is very small (< sm) */}
      <div className="sm:hidden px-4 pt-3 pb-2 border-b border-[#ECECF1] bg-white">
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono font-bold text-[#6E6E7A]">#CRS-8821</span>
          <span className="badge badge-green font-mono text-[9px] font-bold px-1.5 py-0.2">ĐÃ XUẤT BẢN</span>
        </div>
        <div className="text-sm font-bold text-[#0E1424] truncate">Thiết Kế Kiến Trúc Microservices Chịu Tải Cao</div>
      </div>

    {/* DYNAMIC NOTICE BANNER (SHADOW DRAFT / FROZEN / REJECTED) */}
    <div id="noticeBannerContainer" className="px-4 sm:px-6 lg:px-7 pt-3.5 w-full">
      {/* Will be injected or toggled dynamically */}
      <div id="shadowDraftInfoBanner" className="p-4 bg-amber-50/80 border border-amber-200 rounded-2xl flex items-start justify-between gap-3 text-xs sm:text-sm text-amber-900 shadow-2xs">
        <div className="flex items-start gap-3">
          <span className="material-symbols-outlined text-lg sm:text-xl text-amber-700 shrink-0 mt-0.5">info</span>
          <div>
            <strong className="font-bold text-amber-950">Chế độ Bản Nháp Song Song (Shadow Draft v1.3)</strong>
            <p className="mt-0.5 text-amber-800 leading-relaxed">
              Mọi thao tác thêm mới bài giảng, sửa đề cương và đính kèm tài liệu ở chế độ này hoàn toàn độc lập và không gây gián đoạn đến 14,820 học viên đang học bản trực tiếp v1.2.
            </p>
          </div>
        </div>
        <button onClick={(e) => { try { (new Function('event', 'e', "setVersionMode('live')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-xs sm:text-sm font-bold text-amber-900 hover:underline shrink-0 cursor-pointer">
          Xem Bản Trực Tiếp →
        </button>
      </div>

      <div id="rejectionFeedbackBanner" className="hidden p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-start justify-between gap-3 text-xs sm:text-sm text-rose-900 mt-2 shadow-2xs">
        <div className="flex items-start gap-3">
          <span className="material-symbols-outlined text-lg sm:text-xl text-[#E5382E] shrink-0 mt-0.5">report_problem</span>
          <div>
            <strong className="font-bold text-[#E5382E]">Góp ý từ chối của Quản trị viên (Kiểm duyệt trước)</strong>
            <p className="mt-0.5 text-rose-800 leading-relaxed" id="rejectionReasonText">
              "Vui lòng bổ sung đầy đủ video bài giảng cho bài 3.3 và cập nhật tài liệu mẫu docker-compose.yml trước khi nộp duyệt lại."
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button onClick={(e) => { try { (new Function('event', 'e', "dismissRejectionBanner()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-3 py-1.5 rounded-xl bg-white text-rose-700 border border-rose-200 hover:bg-rose-50 font-bold text-xs cursor-pointer">
            Đã hiểu, tiếp tục sửa
          </button>
        </div>
      </div>

      <div id="frozenReviewBanner" className="hidden p-4 bg-blue-50 border border-blue-200 rounded-2xl flex items-center gap-3 text-xs sm:text-sm text-blue-900 mt-2 shadow-2xs">
        <span className="material-symbols-outlined text-lg sm:text-xl text-blue-600 shrink-0">lock_clock</span>
        <div>
          <strong className="font-bold text-blue-950">Khóa học đang trong hàng đợi kiểm duyệt</strong>
          <span>Toàn bộ thao tác chỉnh sửa đề cương và bài giảng tạm thời bị đóng băng để Quản trị viên thẩm định chất lượng.</span>
        </div>
      </div>
    </div>

    {/* ================= MAIN STUDIO WORKSPACE (Vùng duy nhất cuộn nội dung) ================= */}
    <main className="flex-1 p-4 sm:p-6 lg:p-7 w-full max-w-[1720px] mx-auto overflow-y-auto custom-scrollbar h-full">

            {/* =========================================================================
           TAB 0: STUDIO HOME & HIGH PRIORITY CONTROL HUB (TRANG CHỦ ƯU TIÊN)
           ========================================================================= */}
      <section id="paneHome" className="space-y-6 mt-0">
        
        {/* Welcome & Priority Summary Header */}
        <div id="instructorWelcomeSummary" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-[#ECECF1] shadow-xs">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#0E1424] text-white flex items-center justify-center font-bold text-base shadow-xs shrink-0">
              NN
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-mono font-bold text-[#6E6E7A]">#INS-8821</span>
                <span className="badge badge-green font-mono text-[10px] font-bold px-2 py-0.5">TRỰC TUYẾN</span>
                <span className="badge badge-amber font-mono text-[10px] font-bold px-2 py-0.5">3 VIỆC GẤP</span>
              </div>
              <h1 className="text-lg sm:text-xl font-extrabold text-[#0E1424] tracking-tight mt-0.5">
                Trang Chủ Giảng Viên • Tổng Quan Ưu Tiên
              </h1>
              <p className="text-xs text-[#6E6E7A] mt-0.5">
                Theo dõi tiến độ khóa học, xử lý các phản hồi khẩn cấp và kiểm soát bản nháp song song v1.3.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button id="btnComposeCourse" onClick={(e) => { try { (new Function('event', 'e', "switchStudioTab('curriculum')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-4 py-2.5 rounded-xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs shadow-xs flex items-center gap-1.5 cursor-pointer transition-all">
              <span className="material-symbols-outlined text-base">edit_note</span>
              <span>Soạn Khóa Học</span>
            </button>
            <button id="btnViewReports" onClick={(e) => { try { (new Function('event', 'e', "switchStudioTab('analytics')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] hover:bg-slate-100 text-[#0E1424] border border-[#ECECF1] font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-all">
              <span className="material-symbols-outlined text-base">analytics</span>
              <span>Xem Báo Cáo</span>
            </button>
          </div>
        </div>

        {/* Dual High-Priority Cards Grid (Main Centerpiece) */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          
          {/* Card 1: Shadow Draft Publishing Control Hub (Center-Left / 7 cols) */}
          <div id="draftPublishingCard" className="xl:col-span-7 rounded-2xl border border-amber-300 bg-gradient-to-br from-amber-50/90 via-white to-amber-50/30 p-5 sm:p-6 shadow-xs space-y-4 relative overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <span className="material-symbols-outlined text-2xl">layers</span>
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="badge badge-amber font-mono text-[10px] font-bold px-2.5 py-0.5">TRỌNG TÂM QUẢN TRỊ</span>
                    <span className="text-[11px] font-bold text-amber-800 bg-amber-100/90 px-2 py-0.5 rounded-full">Bản nháp v1.3</span>
                  </div>
                  <h2 className="text-base sm:text-lg font-bold text-[#0E1424] mt-1 tracking-tight">
                    Kiểm Soát Phiên Bản Khóa Học &amp; Xuất Bản
                  </h2>
                </div>
              </div>
              <button onClick={(e) => { try { (new Function('event', 'e', "setVersionMode('live')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-3 py-1.5 rounded-xl bg-white border border-amber-200 text-amber-900 hover:bg-amber-50 font-bold text-xs shrink-0 cursor-pointer shadow-2xs transition-all">
                Xem Bản Live v1.2 →
              </button>
            </div>

            <p className="text-xs text-amber-950/85 leading-relaxed">
              Khóa học đang hoạt động ở chế độ <strong>Bản Nháp Song Song (Shadow Draft v1.3)</strong>. Toàn bộ nội dung cập nhật, chỉnh sửa chương mục và thêm mới video được cách ly độc lập, cam kết <strong>không gây gián đoạn đến 14,820 học viên</strong> đang theo học trên bản Live v1.2.
            </p>

            {/* Central High-Impact CTAs & Progress */}
            <div className="pt-3 flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-t border-amber-200/70">
              <div className="flex flex-col items-start gap-2">
                <div className="flex items-center gap-3">
                  <div className="text-2xl font-bold font-mono text-amber-800 leading-none">92%</div>
                  <div className="text-xs text-amber-950">
                    Tiến độ hoàn thiện bản nháp<br />
                    <span className="text-emerald-700 font-bold">✓ Đã sẵn sàng gửi duyệt</span>
                  </div>
                </div>
                <img src="https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/icon-present.png" alt="" aria-hidden="true" className="relative top-5 sm:top-6 w-14 h-14 sm:w-16 sm:h-16 object-contain" />
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <button onClick={(e) => { try { (new Function('event', 'e', "handleSubmitReviewClick()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-4 py-2 rounded-xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs shadow-md flex items-center gap-1.5 cursor-pointer transition-all">
                  <span className="material-symbols-outlined text-base">verified</span>
                  <span>Gửi Duyệt Cập Nhật Ngay</span>
                </button>
                <button onClick={(e) => { try { (new Function('event', 'e', "switchStudioTab('curriculum')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-3.5 py-2 rounded-xl bg-white hover:bg-amber-50 text-[#0E1424] border border-amber-200 font-bold text-xs cursor-pointer shadow-2xs transition-all">
                  Soạn Bài Giảng
                </button>
              </div>
            </div>
          </div>

          {/* Card 2: Priority Instructor Actions (Center-Right / 5 cols) */}
          <div className="xl:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-2.5 border-b border-[#ECECF1]">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-rose-50 text-[#E5382E] flex items-center justify-center shrink-0 border border-rose-100">
                    <span className="material-symbols-outlined text-xl">priority_high</span>
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-[#0E1424]">Cần Giảng Viên Xử Lý Gấp</h3>
                    <span className="text-xs text-[#6E6E7A]">3 công việc ưu tiên cần phản hồi</span>
                  </div>
                </div>
                <span className="w-2.5 h-2.5 rounded-full bg-[#E5382E] animate-ping"></span>
              </div>

              <div className="space-y-2.5 pt-2">
                {/* Action 1 */}
                <div onClick={(e) => { try { (new Function('event', 'e', "switchStudioTab('qa')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="p-3 rounded-xl bg-white hover:bg-rose-50/60 border border-[#ECECF1] hover:border-rose-200 transition-all flex items-center justify-between cursor-pointer group">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-white border border-[#ECECF1] flex items-center justify-center text-[#E5382E] shrink-0 font-bold">
                      <span className="material-symbols-outlined text-base">question_answer</span>
                    </div>
                    <div>
                      <div className="text-xs font-bold text-[#0E1424] group-hover:text-[#E5382E] transition-colors">3 thắc mắc mới từ học viên</div>
                      <div className="text-[11px] text-[#6E6E7A]">Bài 3.2: Kiến trúc Microservices phân tán</div>
                    </div>
                  </div>
                  <span className="badge badge-red font-mono text-[10px] font-bold px-2 py-0.5">24h</span>
                </div>

                {/* Action 2 */}
                <div onClick={(e) => { try { (new Function('event', 'e', "switchStudioTab('quizbank')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="p-3 rounded-xl bg-white hover:bg-blue-50/60 border border-[#ECECF1] hover:border-blue-200 transition-all flex items-center justify-between cursor-pointer group">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-white border border-[#ECECF1] flex items-center justify-center text-blue-600 shrink-0 font-bold">
                      <span className="material-symbols-outlined text-base">quiz</span>
                    </div>
                    <div>
                      <div className="text-xs font-bold text-[#0E1424] group-hover:text-blue-600 transition-colors">1 bài kiểm tra trắc nghiệm</div>
                      <div className="text-[11px] text-[#6E6E7A]">Học viên Lê Quốc Bảo phúc khảo câu 14</div>
                    </div>
                  </div>
                  <span className="badge badge-blue font-mono text-[10px] font-bold px-2 py-0.5">Chấm bài</span>
                </div>

                {/* Action 3 */}
                <div onClick={(e) => { try { (new Function('event', 'e', "switchStudioTab('media')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="p-3 rounded-xl bg-white hover:bg-amber-50/60 border border-[#ECECF1] hover:border-amber-200 transition-all flex items-center justify-between cursor-pointer group">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-white border border-[#ECECF1] flex items-center justify-center text-amber-600 shrink-0 font-bold">
                      <span className="material-symbols-outlined text-base">video_library</span>
                    </div>
                    <div>
                      <div className="text-xs font-bold text-[#0E1424] group-hover:text-amber-700 transition-colors">Bài 3.3 thiếu file thực hành Lab</div>
                      <div className="text-[11px] text-[#6E6E7A]">Bổ sung file lab-14-debezium.zip</div>
                    </div>
                  </div>
                  <span className="badge badge-amber font-mono text-[10px] font-bold px-2 py-0.5">Tải file</span>
                </div>
              </div>
            </div>

            <div className="pt-2.5 flex items-center justify-between text-xs text-[#6E6E7A] border-t border-[#ECECF1]">
              <span>Dung lượng lưu trữ bài giảng:</span>
              <strong className="font-mono text-[#0E1424] font-bold text-xs">16.8 GB / 50 GB</strong>
            </div>
          </div>

        </div>

        {/* 4 Core Live Metrics Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          
          {/* Metric 1 */}
          <div className="p-5 rounded-2xl bg-white border border-[#ECECF1] hover:border-slate-300 shadow-xs transition-all space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#6E6E7A]">Doanh thu tích lũy</span>
              <span className="material-symbols-outlined text-xl text-emerald-600">payments</span>
            </div>
            <div className="text-xl font-bold text-[#0E1424] font-mono mt-1" id="metricRevenue">889.2M ₫</div>
            <div className="flex items-center gap-1 text-[11px] text-emerald-600 font-semibold">
              <span className="material-symbols-outlined text-xs">trending_up</span>
              <span>+18.4% so với tháng trước</span>
            </div>
          </div>

          {/* Metric 2 */}
          <div className="p-5 rounded-2xl bg-white border border-[#ECECF1] hover:border-slate-300 shadow-xs transition-all space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#6E6E7A]">Học viên ghi danh</span>
              <span className="material-symbols-outlined text-xl text-blue-600">group</span>
            </div>
            <div className="text-xl font-bold text-[#0E1424] font-mono mt-1" id="metricEnrolledCount">14,820</div>
            <div className="flex items-center gap-1.5 text-[11px] text-blue-600 font-semibold">
              <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
              <span>420 học viên đang học</span>
            </div>
          </div>

          {/* Metric 3 */}
          <div className="p-5 rounded-2xl bg-white border border-[#ECECF1] hover:border-slate-300 shadow-xs transition-all space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#6E6E7A]">Tỷ lệ hoàn thành</span>
              <span className="material-symbols-outlined text-xl text-amber-600">school</span>
            </div>
            <div className="text-xl font-bold text-[#0E1424] font-mono mt-1" id="metricCompletionRate">86.5%</div>
            <div className="text-[11px] text-[#6E6E7A]">Chuẩn hoàn thành xuất sắc (≥ 80%)</div>
          </div>

          {/* Metric 4 */}
          <div className="p-5 rounded-2xl bg-white border border-[#ECECF1] hover:border-slate-300 shadow-xs transition-all space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#6E6E7A]">Đánh giá khóa học</span>
              <span className="material-symbols-outlined text-xl text-purple-600">star</span>
            </div>
            <div className="text-xl font-bold text-[#0E1424] font-mono mt-1">4.9 / 5.0</div>
            <div className="text-[11px] text-[#6E6E7A]">Từ 1,248 học viên đánh giá 5 sao</div>
          </div>

        </div>

        {/* 2-Column Priority Grid: Timeline & Shortcuts */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          
          {/* Column 1: Lịch Trình Ưu Tiên Trong Tuần (7 cols) */}
          <div className="xl:col-span-7 rounded-2xl border border-[#ECECF1] bg-white p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-2.5 border-b border-[#ECECF1]">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#E5382E] text-xl">event_upcoming</span>
                <h3 className="text-sm sm:text-base font-bold text-[#0E1424]">Lịch Trình Ưu Tiên Trong Tuần</h3>
              </div>
              <span className="text-xs font-semibold text-[#6E6E7A]">Tuần 42 • Tháng 10</span>
            </div>
            <div className="space-y-3 text-xs">
              <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold shrink-0 font-mono text-xs shadow-2xs">
                  15/10
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-amber-950 flex items-center justify-between">
                    <span className="text-xs">Hạn chót gửi duyệt bản nháp v1.3</span>
                    <span className="badge badge-amber text-[10px] font-bold px-2 py-0.5">Còn 2 ngày</span>
                  </div>
                  <p className="text-[#6E6E7A] text-[11px] mt-0.5">Hoàn thiện video bài giảng 3.3 và gửi Ban Quản trị phê duyệt trước khi lên lịch phát hành chính thức.</p>
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-white border border-[#ECECF1] flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold shrink-0 font-mono text-xs shadow-2xs">
                  17/10
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-[#0E1424] flex items-center justify-between">
                    <span className="text-xs">Buổi Livestream Q&amp;A: Microservices Resiliency</span>
                    <span className="badge badge-blue text-[10px] font-bold px-2 py-0.5">20:00 Tối</span>
                  </div>
                  <p className="text-[#6E6E7A] text-[11px] mt-0.5">142 học viên đã đăng ký tham gia đặt câu hỏi trực tiếp về Circuit Breaker và Kafka Outbox.</p>
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-white border border-[#ECECF1] flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold shrink-0 font-mono text-xs shadow-2xs">
                  19/10
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-[#0E1424] flex items-center justify-between">
                    <span className="text-xs">Đợt cấp chứng chỉ số đợt 4</span>
                    <span className="badge badge-green text-[10px] font-bold px-2 py-0.5">Tự động</span>
                  </div>
                  <p className="text-[#6E6E7A] text-[11px] mt-0.5">85 học viên vượt qua bài thi trắc nghiệm cuối khóa sẽ được cấp chứng chỉ số định danh SHA-256.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Column 2: Lối Tắt Thao Tác Nhanh (5 cols) */}
          <div className="xl:col-span-5 rounded-2xl border border-[#ECECF1] bg-white p-5 sm:p-6 shadow-xs space-y-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-2.5 border-b border-[#ECECF1]">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#0E1424] text-xl">bolt</span>
                  <h3 className="text-sm sm:text-base font-bold text-[#0E1424]">Lối Tắt Thao Tác Nhanh</h3>
                </div>
                <span className="text-[11px] text-[#6E6E7A] font-mono">Shortcuts</span>
              </div>
              <div className="grid grid-cols-1 gap-2 pt-2.5 text-xs">
                <button onClick={(e) => { try { (new Function('event', 'e', "openAddModuleModal()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="w-full p-2.5 rounded-xl border border-[#ECECF1] hover:border-[#E5382E] hover:bg-[#FDECEB]/40 text-left font-bold text-[#0E1424] flex items-center gap-2.5 transition-all cursor-pointer">
                  <div className="w-8 h-8 rounded-lg bg-rose-50 text-[#E5382E] flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-base">create_new_folder</span>
                  </div>
                  <span className="flex-1">Thêm chương mục đề cương</span>
                  <span className="material-symbols-outlined text-sm text-[#6E6E7A]">chevron_right</span>
                </button>
                <button onClick={(e) => { try { (new Function('event', 'e', "switchStudioTab('media')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="w-full p-2.5 rounded-xl border border-[#ECECF1] hover:border-blue-400 hover:bg-blue-50/40 text-left font-bold text-[#0E1424] flex items-center gap-2.5 transition-all cursor-pointer">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-base">cloud_upload</span>
                  </div>
                  <span className="flex-1">Tải video bài giảng lên MinIO</span>
                  <span className="material-symbols-outlined text-sm text-[#6E6E7A]">chevron_right</span>
                </button>
                <button onClick={(e) => { try { (new Function('event', 'e', "openAddQuestionModal()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="w-full p-2.5 rounded-xl border border-[#ECECF1] hover:border-purple-400 hover:bg-purple-50/40 text-left font-bold text-[#0E1424] flex items-center gap-2.5 transition-all cursor-pointer">
                  <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-base">add_circle</span>
                  </div>
                  <span className="flex-1">Tạo câu hỏi trắc nghiệm mới</span>
                  <span className="material-symbols-outlined text-sm text-[#6E6E7A]">chevron_right</span>
                </button>
                <button onClick={(e) => { try { (new Function('event', 'e', "openNewAnnouncementModal()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="w-full p-2.5 rounded-xl border border-[#ECECF1] hover:border-emerald-400 hover:bg-emerald-50/40 text-left font-bold text-[#0E1424] flex items-center gap-2.5 transition-all cursor-pointer">
                  <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-base">campaign</span>
                  </div>
                  <span className="flex-1">Đăng bản tin gửi 14,820 học viên</span>
                  <span className="material-symbols-outlined text-sm text-[#6E6E7A]">chevron_right</span>
                </button>
              </div>
            </div>
            <div className="pt-3 border-t border-[#ECECF1] flex items-center justify-between text-xs text-[#6E6E7A]">
              <span>Khóa học đang biên soạn:</span>
              <span className="font-mono font-bold text-[#0E1424]">#CRS-8821</span>
            </div>
          </div>

        </div>

        {/* Recent Priority Inquiries & Reviews Feed */}
        <div className="rounded-2xl border border-[#ECECF1] bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-2.5 border-b border-[#ECECF1]">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[#E5382E] text-xl">reviews</span>
              <h3 className="text-sm sm:text-base font-bold text-[#0E1424]">Hỏi Đáp &amp; Đánh Giá Mới Nhất Cần Quan Tâm</h3>
            </div>
            <button onClick={(e) => { try { (new Function('event', 'e', "switchStudioTab('qa')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-xs font-bold text-[#E5382E] hover:underline cursor-pointer flex items-center gap-1">
              <span>Xem tất cả câu hỏi</span> →
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-4 rounded-xl bg-white border border-rose-100 hover:border-rose-300 transition-all space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-[#E5382E] text-white flex items-center justify-center font-bold text-xs">
                    LB
                  </div>
                  <div>
                    <div className="font-bold text-[#0E1424]">Lê Quốc Bảo • <span className="text-[#6E6E7A] font-normal">Bài 3.2</span></div>
                    <div className="text-[10px] text-[#A6A6B0] font-mono">15 phút trước • Chưa trả lời</div>
                  </div>
                </div>
                <span className="badge badge-red font-mono text-[9px] font-bold px-2 py-0.5">Ưu tiên cao</span>
              </div>
              <p className="text-[#0E1424] font-medium leading-relaxed">
                "Thầy ơi cho em hỏi nếu Saga Choreography bị lỗi ở bước thanh toán thì sự kiện bù trừ (Compensating Transaction) phát sinh như thế nào ạ?"
              </p>
              <div className="pt-1 flex items-center justify-end gap-2">
                <button onClick={(e) => { try { (new Function('event', 'e', "switchStudioTab('qa')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-3.5 py-1.5 rounded-lg bg-[#E5382E] text-white font-bold text-xs hover:bg-[#CC2E25] cursor-pointer shadow-2xs">
                  Trả lời ngay →
                </button>
              </div>
            </div>
            <div className="p-4 rounded-xl bg-white border border-slate-200 hover:border-slate-300 transition-all space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-xs">
                    HT
                  </div>
                  <div>
                    <div className="font-bold text-[#0E1424]">Hoàng Tuấn • <span className="text-[#6E6E7A] font-normal">Đánh giá 5 sao</span></div>
                    <div className="text-[10px] text-[#A6A6B0] font-mono">1 giờ trước</div>
                  </div>
                </div>
                <div className="flex items-center text-amber-500 text-sm">
                  ★★★★★
                </div>
              </div>
              <p className="text-[#0E1424] font-medium leading-relaxed">
                "Bài giảng về Outbox Pattern và Debezium CDC của thầy Nam rất thực chiến, giải quyết triệt để vấn đề Dual-write trong dự án của công ty em!"
              </p>
              <div className="pt-1 flex items-center justify-between text-[#6E6E7A] text-[11px]">
                <span>Khóa học: Kiến trúc Microservices</span>
                <span className="text-emerald-600 font-bold">✓ Đã duyệt hiển thị</span>
              </div>
            </div>
          </div>
        </div>

      </section>

{/* =========================================================================
           TAB 1: CURRICULUM & SYLLABUS BUILDER (UC-INS-02 & UC-INS-11)
           ========================================================================= */}
      <section id="paneCurriculum" className="hidden space-y-6 mt-0" hidden="">
        
        {/* Action Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-[#ECECF1] shadow-xs">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#0E1424] flex items-center gap-2.5">
              <span>Cây Đề Cương Phân Cấp</span>
              <span id="curriculumVersionBadge" className="badge badge-amber text-[10px] font-mono font-bold px-2.5 py-0.5">BẢN NHÁP v1.3</span>
            </h2>
            <p className="text-xs text-[#6E6E7A] mt-0.5">
              Quản trị chương mục, bài giảng video, bài đọc lý thuyết và cấu hình học thử Free Preview.
            </p>
          </div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <button onClick={(e) => { try { (new Function('event', 'e', "openNewCourseModal()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-4 py-2 rounded-xl border border-[#E5382E] bg-white hover:bg-[#FDECEB] text-[#E5382E] text-xs font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer transition-all">
              <span className="material-symbols-outlined text-base">add_circle</span>
              <span>Tạo Khóa Học Mới</span>
            </button>
            <button onClick={(e) => { try { (new Function('event', 'e', "openAddModuleModal()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-4 py-2 rounded-xl bg-[#E5382E] hover:bg-[#CC2E25] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer transition-all">
              <span className="material-symbols-outlined text-base">create_new_folder</span>
              <span>Thêm Chương Mục</span>
            </button>
          </div>
        </div>

        {/* Quick Curriculum Stats Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 text-xs">
          <div className="p-4 bg-white rounded-2xl border border-[#ECECF1] flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold shrink-0">
              <span className="material-symbols-outlined text-xl">folder</span>
            </div>
            <div>
              <div className="text-[11px] font-semibold text-[#6E6E7A] uppercase tracking-wider">Tổng chương mục</div>
              <div className="font-bold text-[#0E1424] text-base font-mono mt-0.5" id="statModuleCount">3 Chương</div>
            </div>
          </div>
          <div className="p-4 bg-white rounded-2xl border border-[#ECECF1] flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold shrink-0">
              <span className="material-symbols-outlined text-xl">movie</span>
            </div>
            <div>
              <div className="text-[11px] font-semibold text-[#6E6E7A] uppercase tracking-wider">Bài giảng Video</div>
              <div className="font-bold text-[#0E1424] text-base font-mono mt-0.5" id="statVideoCount">6 Video (HLS 1080p)</div>
            </div>
          </div>
          <div className="p-4 bg-white rounded-2xl border border-[#ECECF1] flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold shrink-0">
              <span className="material-symbols-outlined text-xl">menu_book</span>
            </div>
            <div>
              <div className="text-[11px] font-semibold text-[#6E6E7A] uppercase tracking-wider">Bài đọc tài liệu</div>
              <div className="font-bold text-[#0E1424] text-base font-mono mt-0.5" id="statReadingCount">2 Bài đọc</div>
            </div>
          </div>
          <div className="p-4 bg-white rounded-2xl border border-[#ECECF1] flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold shrink-0">
              <span className="material-symbols-outlined text-xl">quiz</span>
            </div>
            <div>
              <div className="text-[11px] font-semibold text-[#6E6E7A] uppercase tracking-wider">Bài thi trắc nghiệm</div>
              <div className="font-bold text-[#0E1424] text-base font-mono mt-0.5" id="statQuizCount">2 Bài Quiz</div>
            </div>
          </div>
        </div>

      {/* Curriculum Tree Container (Rendered dynamically) */}
      <div id="curriculumModulesList" className="space-y-4"></div>

    </section>

    {/* =========================================================================
         TAB 2: VIDEO & ATTACHMENTS MANAGER (UC-INS-03 & UC-INS-04)
         ========================================================================= */}
    <section id="paneMedia" className="hidden space-y-6 mt-0" hidden="">
      
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#ECECF1] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[#0E1424] flex items-center gap-3">
            <span>Quản Lý Video Bài Giảng &amp; Tài Liệu Đính Kèm</span>
          </h2>
          <p className="text-xs text-[#6E6E7A] mt-0.5">
            Tải video bài giảng lên máy chủ MinIO, chuyển mã HLS, dán link YouTube và đính kèm tài liệu học tập.
          </p>
        </div>
        <div className="flex items-center gap-2.5 text-xs">
          <label className="font-bold text-[#6E6E7A]">Đang chọn bài học:</label>
          <select id="mediaTargetLessonSelect" onChange={(e) => { try { (new Function('event', 'e', "handleMediaTargetChange(this.value)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-xs font-semibold rounded-xl border border-[#ECECF1] bg-[#F8FAFC] px-3 py-1.5 focus:border-[#E5382E] shadow-2xs">
            <option value="les-1-1">1.1 Strategic Design: Bounded Contexts</option>
            <option value="les-1-2">1.2 Aggregate Roots &amp; Consistency</option>
            <option value="les-3-2">3.2 Saga Choreography vs Orchestration</option>
            <option value="les-3-3">3.3 Transactional Outbox Pattern với Debezium</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Part A: Video Source Management (MinIO vs YouTube) */}
        <div className="bg-white rounded-3xl border border-[#ECECF1] p-6 sm:p-7 shadow-xs space-y-5">
          <div className="flex items-center justify-between border-b border-[#ECECF1] pb-4">
            <div className="flex items-center gap-2.5">
              <span className="material-symbols-outlined text-xl text-[#E5382E]">video_settings</span>
              <h3 className="font-bold text-sm sm:text-base text-[#0E1424]">Nguồn Video Bài Giảng</h3>
            </div>
            <span id="currentVideoStatusTag" className="badge badge-green font-mono text-[10px] font-bold px-2.5 py-1">SẴN SÀNG PHÁT</span>
          </div>

          {/* Free Preview Switch (UC-INS-03) */}
          <div className="p-4 bg-white rounded-2xl border border-[#ECECF1] flex items-center justify-between">
            <div>
              <div className="font-bold text-sm text-[#0E1424] flex items-center gap-2">
                <span className="material-symbols-outlined text-base text-emerald-600">visibility</span>
                <span>Cho phép xem thử miễn phí (Free Preview)</span>
              </div>
              <p className="text-xs text-[#6E6E7A] mt-0.5">Khách vãng lai và học viên chưa ghi danh có thể xem video này để trải nghiệm thử.</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" id="chkFreePreview" onChange={(e) => { try { (new Function('event', 'e', "toggleLessonFreePreview(this.checked)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} checked="" className="sr-only peer" />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#E5382E]"></div>
            </label>
          </div>

          {/* Source Selection Tabs: MinIO Upload vs YouTube */}
          <div className="flex border-b border-[#ECECF1] text-xs">
            <button onClick={(e) => { try { (new Function('event', 'e', "switchVideoSourceTab('minio')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} id="btnSourceTabMinio" className="flex-1 py-2.5 font-bold border-b-2 border-[#E5382E] text-[#E5382E] flex items-center justify-center gap-2 cursor-pointer">
              <span className="material-symbols-outlined text-base">cloud_upload</span>
              <span>Tải file lên MinIO</span>
            </button>
            <button onClick={(e) => { try { (new Function('event', 'e', "switchVideoSourceTab('youtube')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} id="btnSourceTabYoutube" className="flex-1 py-2.5 font-semibold text-[#6E6E7A] hover:text-[#17171C] flex items-center justify-center gap-2 cursor-pointer">
              <span className="material-symbols-outlined text-base">smart_display</span>
              <span>Gắn liên kết YouTube</span>
            </button>
          </div>

          {/* Tab Pane: MinIO Upload */}
          <div id="videoSourcePaneMinio" className="space-y-4">
            <div id="videoDropzone" onClick={(e) => { try { (new Function('event', 'e', "simulateVideoUpload()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="p-8 rounded-2xl border border-dashed border-[#ECECF1] hover:border-[#E5382E] transition-all text-center space-y-3 cursor-pointer bg-[#F8FAFC]">
              <div className="w-12 h-12 rounded-full bg-[#FDECEB] text-[#E5382E] flex items-center justify-center mx-auto">
                <span className="material-symbols-outlined text-2xl">upload_file</span>
              </div>
              <div className="font-bold text-sm text-[#0E1424]">Kéo thả file video bài giảng (.mp4, .mov) vào đây</div>
              <div className="text-xs text-[#6E6E7A]">Dung lượng tối đa 4GB • Chuẩn tỷ lệ 16:9 • Tối thiểu 1080p</div>
              <button type="button" className="tactile-btn px-3.5 py-2 rounded-xl bg-[#E5382E] text-white font-bold text-xs shadow-xs">
                Chọn File Video Từ Máy
              </button>
            </div>

            {/* Upload Progress Bar Container */}
            <div id="videoUploadProgressBox" className="hidden p-4 bg-white rounded-2xl border border-[#ECECF1] space-y-2 text-xs">
              <div className="flex items-center justify-between font-bold">
                <span id="uploadStatusLabel" className="text-[#0E1424]">Đang tải lên MinIO...</span>
                <span id="uploadPercentLabel" className="font-mono text-[#E5382E]">0%</span>
              </div>
              <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                <div id="uploadProgressBar" className="h-2.5 bg-[#E5382E] rounded-full transition-all duration-300 w-0"></div>
              </div>
              <div className="flex items-center justify-between text-xs text-[#6E6E7A]">
                <span id="uploadSpeedLabel">Tốc độ: 18.5 MB/s • Còn lại: 45s</span>
                <button type="button" onClick={(e) => { try { (new Function('event', 'e', "cancelOrRetryUpload()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} id="btnUploadAction" className="text-rose-600 hover:underline font-semibold">Hủy</button>
              </div>
            </div>

            {/* Video Player Preview Container */}
            <div id="videoPlayerPreviewCard" className="p-4 bg-slate-900 rounded-2xl text-white space-y-3 text-xs">
              <div className="flex items-center justify-between text-xs text-slate-300 font-mono">
                <span className="flex items-center gap-1.5 text-emerald-400">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span>Pre-signed URL sẵn sàng (HLS .m3u8)</span>
                </span>
                <span>Thời lượng: 15:00</span>
              </div>
              <div className="relative aspect-video bg-black/60 rounded-xl flex items-center justify-center overflow-hidden group">
                <img src="https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=600&auto=format&fit=crop&q=80" alt="Video preview" className="w-full h-full object-cover opacity-60" />
                <button onClick={(e) => { try { (new Function('event', 'e', "showToast('Xem trước video', 'Đang phát thử bài giảng qua luồng HLS bảo mật...', 'info')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="absolute w-12 h-12 rounded-full bg-[#E5382E]/90 text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-all cursor-pointer">
                  <span className="material-symbols-outlined text-2xl">play_arrow</span>
                </button>
              </div>
            </div>
          </div>

          {/* Tab Pane: YouTube Link */}
          <div id="videoSourcePaneYoutube" className="hidden space-y-4 text-xs">
            <div>
              <label className="block font-bold text-[#17171C] mb-1.5">Đường dẫn video YouTube</label>
              <div className="flex gap-2">
                <input type="url" id="youtubeUrlInput" placeholder="https://www.youtube.com/watch?v=xyz123" className="flex-1 px-3 py-2 rounded-xl border border-[#ECECF1] bg-[#F8FAFC] text-xs focus:border-[#E5382E]" />
                <button onClick={(e) => { try { (new Function('event', 'e', "handleSaveYoutubeLink()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-3.5 py-2 rounded-xl bg-[#E5382E] text-white font-bold text-xs cursor-pointer shadow-xs">
                  Gắn Link
                </button>
              </div>
            </div>
            <div id="youtubePreviewCard" className="p-4 bg-white rounded-2xl border border-[#ECECF1] text-xs text-[#6E6E7A] space-y-1">
              <div className="font-bold text-[#0E1424]">Quy chuẩn nguồn YouTube:</div>
              <div>• Hệ thống tự động trích xuất Video ID và kiểm tra định dạng URL.</div>
              <div>• Video phải ở chế độ Công khai (Public) hoặc Không công khai (Unlisted).</div>
            </div>
          </div>
        </div>

        {/* Part B: Attachment Manager (UC-INS-04) */}
        <div className="bg-white rounded-3xl border border-[#ECECF1] p-6 sm:p-7 shadow-xs space-y-5">
          <div className="flex items-center justify-between border-b border-[#ECECF1] pb-4">
            <div className="flex items-center gap-2.5">
              <span className="material-symbols-outlined text-xl text-[#E5382E]">attach_file</span>
              <h3 className="font-bold text-sm sm:text-base text-[#0E1424]">Tài Liệu Học Tập Đính Kèm</h3>
            </div>
            <button onClick={(e) => { try { (new Function('event', 'e', "triggerAddAttachment()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-3 py-1.5 rounded-xl bg-[#FDECEB] text-[#E5382E] font-bold text-xs border border-[#FBD8D6] flex items-center gap-1.5 cursor-pointer">
              <span className="material-symbols-outlined text-base">add</span>
              <span>Thêm Tài Liệu</span>
            </button>
          </div>

          {/* Upload New Attachment Form */}
          <div id="addAttachmentBox" className="p-4 bg-white rounded-2xl border border-[#ECECF1] space-y-3 text-xs">
            <div className="font-bold text-[#0E1424]">Tải lên tài liệu mới cho bài học</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input type="text" id="attDisplayName" placeholder="Tên hiển thị tài liệu (vd: Slide Bài Giảng)" className="px-3 py-2 rounded-xl border border-[#ECECF1] bg-white text-xs" />
              <input type="file" id="attFileInput" accept=".pdf,.pptx,.zip,.docx,.png,.jpg" className="text-xs file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-[#E5382E] file:text-white" />
            </div>
            <div className="flex items-center justify-between pt-1">
              <span className="text-xs text-[#6E6E7A]">Hỗ trợ PDF, PPTX, ZIP, DOCX, PNG (Tối đa 50MB)</span>
              <button onClick={(e) => { try { (new Function('event', 'e', "handleSaveAttachment()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-3.5 py-2 rounded-xl bg-[#E5382E] text-white font-bold text-xs cursor-pointer shadow-xs">
                Lưu Đính Kèm
              </button>
            </div>
          </div>

          {/* Existing Attachments List */}
          <div className="space-y-3" id="attachmentsListContainer">
            {/* Dynamic items rendered by JS */}
          </div>
        </div>

      </div>

      {/* Part C: Reading Lesson Editor (FR-COURSE-14) */}
      <div className="bg-white rounded-3xl border border-[#ECECF1] p-6 sm:p-7 shadow-xs space-y-5">
        <div className="flex items-center justify-between border-b border-[#ECECF1] pb-4">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-xl text-[#E5382E]">article</span>
            <h3 className="font-bold text-sm sm:text-base text-[#0E1424]">Biên Soạn Bài Học Dạng Bài Đọc (Reading Content)</h3>
          </div>
          <span className="text-xs text-[#6E6E7A] font-mono">Định dạng Markdown / Code Highlight</span>
        </div>
        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-bold text-[#17171C] mb-1">Tiêu Đề Bài Đọc</label>
            <input type="text" id="readingLessonTitleInput" value="Hướng dẫn cấu hình Docker Compose cụm Kafka 3 Nodes & Schema Registry" className="w-full px-3 py-2 rounded-lg border border-[#ECECF1] bg-[#F8FAFC] font-semibold" />
          </div>
          <div>
            <label className="block font-bold text-[#17171C] mb-1">Nội Dung Bài Đọc Chi Tiết</label>
            <textarea id="readingContentTextarea" rows="6" className="w-full px-3 py-2 rounded-lg border border-[#ECECF1] bg-[#F8FAFC] font-mono text-xs">## Kiến Trúc Cụm Kafka Phân Tán

Trong bài học này, chúng ta sẽ thiết lập cụm Apache Kafka phân tán gồm 3 Brokers với Zookeeper:

```yaml
version: '3.8'
services:
  zookeeper:
    image: confluentinc/cp-zookeeper:7.3.0
    environment:
      ZOOKEEPER_CLIENT_PORT: 2181
  kafka-1:
    image: confluentinc/cp-kafka:7.3.0
    depends_on: [zookeeper]
    ports: ["9092:9092"]
```

### Các bước thực nghiệm:
1. Chạy lệnh `docker compose up -d`
2. Kiểm tra trạng thái cụm bằng `kcat -b localhost:9092 -L`
3. Quan sát cơ chế In-Sync Replicas (ISR)</textarea>
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={(e) => { try { (new Function('event', 'e', "showToast('Xem trước bài đọc', 'Đã mở chế độ xem trước bài đọc của học viên.', 'info')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-3 py-2 rounded-lg border border-[#ECECF1] text-xs font-semibold text-[#6E6E7A] hover:bg-slate-50 cursor-pointer">
              Xem Trước
            </button>
            <button onClick={(e) => { try { (new Function('event', 'e', "saveReadingLessonContent()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-4 py-2 rounded-lg bg-[#E5382E] text-white font-bold text-xs shadow-xs cursor-pointer">
              Lưu Nội Dung Bài Đọc
            </button>
          </div>
        </div>
      </div>

    </section>

    {/* =========================================================================
         TAB 3: QUESTION BANK & EXAM SETUP (UC-INS-05 & UC-INS-06)
         ========================================================================= */}
    <section id="paneQuizbank" className="hidden space-y-6 mt-0" hidden="">
      
      {/* Question Bank Header & Filters */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#ECECF1] shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#0E1424] flex items-center gap-3">
              <span>Ngân Hàng Câu Hỏi &amp; Thiết Lập Bài Thi Quiz</span>
            </h2>
            <p className="text-xs text-[#6E6E7A] mt-0.5">
              Quản lý ngân hàng câu hỏi trắc nghiệm đa dạng (1 đáp án, nhiều đáp án, đúng/sai) và cấu hình bài kiểm tra qua môn.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button onClick={(e) => { try { (new Function('event', 'e', "openQuestionModal()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-3.5 py-2 rounded-xl bg-[#E5382E] text-white text-xs font-bold flex items-center gap-2 shadow-xs cursor-pointer">
              <span className="material-symbols-outlined text-base">add</span>
              <span>Tạo Câu Hỏi Mới</span>
            </button>
          </div>
        </div>

        {/* Filter & Search Toolbar (UC-INS-05 TH1) */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs pt-4 border-t border-[#ECECF1]">
          <div>
            <label className="block font-bold text-[#6E6E7A] mb-1.5">Tìm kiếm nội dung</label>
            <div className="relative">
              <input type="text" id="qSearchInput" onInput={(e) => { try { (new Function('event', 'e', "filterQuestionBank()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} placeholder="Nhập từ khóa câu hỏi..." className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-[#ECECF1] bg-[#F8FAFC] text-xs focus:border-[#E5382E]" />
              <span className="material-symbols-outlined text-base text-[#A6A6B0] absolute left-3 top-2">search</span>
            </div>
          </div>
          <div>
            <label className="block font-bold text-[#6E6E7A] mb-1.5">Chương mục liên kết</label>
            <select id="qModuleFilter" onChange={(e) => { try { (new Function('event', 'e', "filterQuestionBank()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="w-full px-3 py-1.5 rounded-xl border border-[#ECECF1] bg-[#F8FAFC] text-xs focus:border-[#E5382E]">
              <option value="all">Tất cả chương mục</option>
              <option value="Module 1">Module 1: Nền tảng DDD</option>
              <option value="Module 2">Module 2: Event-Driven</option>
              <option value="Module 3">Module 3: Saga &amp; Transactions</option>
            </select>
          </div>
          <div>
            <label className="block font-bold text-[#6E6E7A] mb-1.5">Dạng câu hỏi</label>
            <select id="qTypeFilter" onChange={(e) => { try { (new Function('event', 'e', "filterQuestionBank()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="w-full px-3 py-1.5 rounded-xl border border-[#ECECF1] bg-[#F8FAFC] text-xs focus:border-[#E5382E]">
              <option value="all">Tất cả định dạng</option>
              <option value="single">Một đáp án đúng (Single)</option>
              <option value="multiple">Nhiều đáp án đúng (Multiple)</option>
              <option value="boolean">Đúng / Sai (True / False)</option>
            </select>
          </div>
          <div>
            <label className="block font-bold text-[#6E6E7A] mb-1.5">Mức độ khó</label>
            <select id="qDiffFilter" onChange={(e) => { try { (new Function('event', 'e', "filterQuestionBank()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="w-full px-3 py-1.5 rounded-xl border border-[#ECECF1] bg-[#F8FAFC] text-xs focus:border-[#E5382E]">
              <option value="all">Tất cả độ khó</option>
              <option value="easy">Dễ (Cơ bản)</option>
              <option value="medium">Trung bình</option>
              <option value="hard">Khó (Chuyên sâu)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Question Bank Cards Container */}
      <div id="questionBankCardsContainer" className="space-y-4">
        {/* Rendered dynamically by JS */}
      </div>

      {/* Exam Configuration Section (UC-INS-06) */}
      <div className="bg-white rounded-3xl border border-[#ECECF1] p-6 sm:p-7 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#ECECF1] pb-4">
          <div>
            <h3 className="font-bold text-sm sm:text-base text-[#0E1424] flex items-center gap-2.5">
              <span className="material-symbols-outlined text-xl text-[#E5382E]">settings_suggest</span>
              <span>Cấu Hình Bài Kiểm Tra Khảo Thí (Quiz Cuối Khóa)</span>
            </h3>
            <p className="text-xs text-[#6E6E7A] mt-0.5">Tiêu chuẩn qua môn, thời gian làm bài và số câu hỏi trắc nghiệm ngẫu nhiên.</p>
          </div>
          <button onClick={(e) => { try { (new Function('event', 'e', "saveQuizConfig()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-3.5 py-2 rounded-xl bg-[#E5382E] text-white font-bold text-xs shadow-xs cursor-pointer">
            Lưu Cấu Hình Bài Thi
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-mono">
          <div>
            <label className="block font-bold text-[#17171C] font-sans mb-1.5">THỜI GIAN LÀM BÀI (PHÚT)</label>
            <input type="number" id="quizDurationInput" value="45" min="1" max="180" className="w-full px-3 py-2 rounded-xl border border-[#ECECF1] bg-[#F8FAFC] text-xs" />
          </div>
          <div>
            <label className="block font-bold text-[#17171C] font-sans mb-1.5">ĐIỂM ĐẠT TỐI THIỂU (PASS SCORE %)</label>
            <input type="number" id="quizPassScoreInput" value="80" min="1" max="100" className="w-full px-3 py-2 rounded-xl border border-[#ECECF1] bg-[#F8FAFC] text-xs" />
          </div>
          <div>
            <label className="block font-bold text-[#17171C] font-sans mb-1.5">SỐ LẦN THI LẠI TỐI ĐA</label>
            <select id="quizMaxRetakesSelect" className="w-full px-3 py-2 rounded-xl border border-[#ECECF1] bg-[#F8FAFC] font-sans text-xs font-semibold">
              <option value="unlimited">Không giới hạn</option>
              <option value="3">Tối đa 3 lần</option>
              <option value="1">Chỉ 1 lần duy nhất</option>
            </select>
          </div>
        </div>

        {/* Shuffling & Anti-cheat Options */}
        <div className="p-4 bg-white rounded-2xl border border-[#ECECF1] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-[#E5382E] text-xl">shuffle</span>
            <div>
              <span className="font-bold text-[#0E1424]">Xáo trộn ngẫu nhiên câu hỏi và phương án</span>
              <div className="text-xs text-[#6E6E7A] mt-0.5">Mỗi học viên khi bắt đầu bài thi sẽ nhận được thứ tự câu hỏi và thứ tự đáp án khác nhau.</div>
            </div>
          </div>
          <label className="relative inline-flex items-center cursor-pointer shrink-0">
            <input type="checkbox" id="chkShuffleQuiz" checked="" className="sr-only peer" />
            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#E5382E]"></div>
          </label>
        </div>

        {/* Assigned Questions Counter */}
        <div className="p-4 rounded-2xl border border-emerald-300 bg-emerald-50/60 flex items-center justify-between text-xs text-emerald-950">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-emerald-600 text-lg">task_alt</span>
            <span>Đã gán <strong className="font-mono text-emerald-800" id="assignedQuestionCountDisplay">20 / 20 câu hỏi</strong> từ ngân hàng vào bài thi.</span>
          </div>
          <button onClick={(e) => { try { (new Function('event', 'e', "openAssignQuestionsModal()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer">
            Chọn Lại Danh Sách →
          </button>
        </div>
      </div>

    </section>

    {/* =========================================================================
         TAB 4: INSTRUCTOR Q&A MODERATION (UC-INS-08)
         ========================================================================= */}
    <section id="paneQa" className="hidden space-y-6 mt-0" hidden="">
      
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#ECECF1] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[#0E1424] flex items-center gap-3">
            <span>Điều Phối Thảo Luận &amp; Hỏi Đáp Học Viên</span>
          </h2>
          <p className="text-xs text-[#6E6E7A] mt-0.5">
            Giải đáp thắc mắc chuyên môn, ghim câu hỏi quan trọng và đánh dấu trạng thái đã xử lý.
          </p>
        </div>
        
        {/* Filter Tabs for Q&A */}
        <div className="flex items-center gap-1.5 overflow-x-auto text-xs" id="qaFilterGroup">
          <button onClick={(e) => { try { (new Function('event', 'e', "filterQaList('all')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} id="qaFilterBtn-all" className="px-3.5 py-1.5 rounded-xl bg-[#E5382E] text-white font-bold cursor-pointer transition-colors shadow-2xs">Tất Cả</button>
          <button onClick={(e) => { try { (new Function('event', 'e', "filterQaList('unanswered')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} id="qaFilterBtn-unanswered" className="px-3.5 py-1.5 rounded-xl bg-[#F8FAFC] border border-[#ECECF1] text-[#6E6E7A] hover:text-[#17171C] font-semibold cursor-pointer transition-colors">Chưa Trả Lời</button>
          <button onClick={(e) => { try { (new Function('event', 'e', "filterQaList('pinned')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} id="qaFilterBtn-pinned" className="px-3.5 py-1.5 rounded-xl bg-[#F8FAFC] border border-[#ECECF1] text-[#6E6E7A] hover:text-[#17171C] font-semibold cursor-pointer transition-colors">Đã Ghim</button>
          <button onClick={(e) => { try { (new Function('event', 'e', "filterQaList('resolved')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} id="qaFilterBtn-resolved" className="px-3.5 py-1.5 rounded-xl bg-[#F8FAFC] border border-[#ECECF1] text-[#6E6E7A] hover:text-[#17171C] font-semibold cursor-pointer transition-colors">Đã Xử Lý</button>
        </div>
      </div>

      {/* Q&A Threads Container */}
      <div id="qaThreadsContainer" className="space-y-4">
        {/* Rendered dynamically by JS */}
      </div>

    </section>

    {/* =========================================================================
         TAB 5: COURSE ANNOUNCEMENTS (UC-INS-09)
         ========================================================================= */}
    <section id="paneAnnouncements" className="hidden space-y-6 mt-0" hidden="">
      
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#ECECF1] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[#0E1424] flex items-center gap-3">
            <span>Bản Tin &amp; Thông Báo Khóa Học</span>
          </h2>
          <p className="text-xs text-[#6E6E7A] mt-0.5">
            Soạn thảo và gửi thông báo mới tới toàn bộ học viên ghi danh qua ứng dụng và email giao dịch.
          </p>
        </div>
        <button onClick={(e) => { try { (new Function('event', 'e', "openCreateAnnouncementModal()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-3.5 py-2 rounded-xl bg-[#E5382E] text-white text-xs font-bold flex items-center gap-2 shadow-xs cursor-pointer">
          <span className="material-symbols-outlined text-base">campaign</span>
          <span>Đăng Bản Tin Mới</span>
        </button>
      </div>

      {/* Announcements List Container */}
      <div id="announcementsListContainer" className="space-y-4">
        {/* Rendered dynamically by JS */}
      </div>

    </section>

    {/* =========================================================================
         TAB 6: ANALYTICS & REPORTING DASHBOARD (UC-INS-10)
         ========================================================================= */}
    <section id="paneAnalytics" className="hidden space-y-6 mt-0" hidden="">
      
      {/* Analytics Header & Filter Bar */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#ECECF1] shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[#0E1424] flex items-center gap-3">
            <span>Báo Cáo Phổ Điểm &amp; Thống Kê Học Tập</span>
          </h2>
          <p className="text-xs text-[#6E6E7A] mt-0.5">
            Theo dõi tỷ lệ hoàn thành, phổ điểm bài kiểm tra Quiz, phân tích tỷ lệ đúng/sai từng câu hỏi và xuất dữ liệu.
          </p>
        </div>
        
        {/* Filter Controls: Date Range & Export */}
        <div className="flex items-center gap-3 flex-wrap text-xs">
          <select id="analyticsDateRangeSelect" onChange={(e) => { try { (new Function('event', 'e', "handleAnalyticsDateChange(this.value)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-3 py-2 rounded-xl border border-[#ECECF1] bg-[#F8FAFC] font-semibold text-xs text-[#0E1424] shadow-2xs">
            <option value="7d">7 ngày qua</option>
            <option value="30d" selected="">30 ngày qua</option>
            <option value="quarter">Quý hiện tại</option>
            <option value="custom">Tùy chọn khoảng ngày...</option>
          </select>

          {/* Custom Date Inputs (hidden by default) */}
          <div id="customDateRangeBox" className="hidden items-center gap-2 text-xs">
            <input type="date" id="dateRangeStart" value="2026-08-01" className="px-3 py-1.5 rounded-xl border border-[#ECECF1] text-xs" />
            <span className="font-bold text-[#6E6E7A]">đến</span>
            <input type="date" id="dateRangeEnd" value="2026-08-31" className="px-3 py-1.5 rounded-xl border border-[#ECECF1] text-xs" />
            <button onClick={(e) => { try { (new Function('event', 'e', "applyCustomDateRange()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-2.5 py-1.5 bg-slate-200 hover:bg-slate-300 rounded-xl font-bold text-xs">Áp dụng</button>
          </div>

          <button onClick={(e) => { try { (new Function('event', 'e', "exportAnalyticsReport()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-2 shadow-xs cursor-pointer">
            <span className="material-symbols-outlined text-base">download</span>
            <span>Xuất Báo Cáo (CSV/Excel)</span>
          </button>
        </div>
      </div>

      {/* Metric Cards (4 Core Stats) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 font-mono">
        <div className="bg-white rounded-3xl border border-[#ECECF1] p-5 shadow-xs">
          <div className="text-[11px] font-semibold text-[#6E6E7A] font-sans uppercase tracking-wider">TỔNG HỌC VIÊN GHI DANH</div>
          <div className="text-xl font-bold font-mono text-[#0E1424] mt-1" id="metricEnrolledCount">14,820</div>
          <div className="text-[11px] text-emerald-600 font-sans mt-1.5 flex items-center gap-1 font-semibold">
            <span className="material-symbols-outlined text-sm">trending_up</span>
            <span>+12.4% so với tháng trước</span>
          </div>
        </div>
        <div className="bg-white rounded-3xl border border-[#ECECF1] p-5 shadow-xs">
          <div className="text-[11px] font-semibold text-[#6E6E7A] font-sans uppercase tracking-wider">TỶ LỆ HOÀN THÀNH KHÓA HỌC</div>
          <div className="text-xl font-bold font-mono text-[#0E1424] mt-1" id="metricCompletionRate">78.4%</div>
          <div className="text-[11px] text-emerald-600 font-sans mt-1.5 font-semibold">Cao hơn trung bình sàn 14%</div>
        </div>
        <div className="bg-white rounded-3xl border border-[#ECECF1] p-5 shadow-xs">
          <div className="text-[11px] font-semibold text-[#6E6E7A] font-sans uppercase tracking-wider">BÀI THI QUIZ ĐÃ NỘP</div>
          <div className="text-xl font-bold font-mono text-blue-600 mt-1" id="metricQuizAttempts">4,210</div>
          <div className="text-[11px] text-[#6E6E7A] font-sans mt-1.5 font-medium">Điểm trung bình: 84.6 / 100</div>
        </div>
        <div className="bg-white rounded-3xl border border-[#ECECF1] p-5 shadow-xs">
          <div className="text-[11px] font-semibold text-[#6E6E7A] font-sans uppercase tracking-wider">DOANH THU THỰC NHẬN (80%)</div>
          <div className="text-xl font-bold font-mono text-[#E5382E] mt-1" id="metricRevenue">148,200,000 đ</div>
          <div className="text-[11px] text-emerald-600 font-sans mt-1.5 font-semibold">Số dư khả dụng: 84,500,000 đ</div>
        </div>
      </div>

      {/* Charts & Visual Reports Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Chart 1: Enrollment Growth Visualization */}
        <div className="bg-white rounded-3xl border border-[#ECECF1] p-6 sm:p-7 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#ECECF1] pb-3">
            <div className="font-bold text-sm sm:text-base text-[#0E1424] flex items-center gap-2">
              <span className="material-symbols-outlined text-xl text-[#E5382E]">insights</span>
              <span>Tăng Trưởng Ghi Danh Theo Thời Gian</span>
            </div>
            <span className="text-[11px] font-mono font-bold text-[#6E6E7A]">Đơn vị: Học viên</span>
          </div>

          <div className="w-full overflow-hidden">
            <svg viewBox="0 0 640 240" className="block w-full h-auto" role="img" aria-label="Biểu đồ đường tăng trưởng ghi danh: tuần 1 là 180, tuần 2 là 245, tuần 3 là 310, tuần 4 là 420 học viên">
              <g stroke="#E5E7EB" strokeWidth="1">
                <line x1="58" y1="30" x2="620" y2="30"></line>
                <line x1="58" y1="60" x2="620" y2="60"></line>
                <line x1="58" y1="90" x2="620" y2="90"></line>
                <line x1="58" y1="120" x2="620" y2="120"></line>
                <line x1="58" y1="150" x2="620" y2="150"></line>
                <line x1="58" y1="180" x2="620" y2="180"></line>
              </g>
              <g fill="#6E6E7A" fontSize="11" fontFamily="inherit" textAnchor="end">
                <text x="48" y="34">500</text>
                <text x="48" y="64">400</text>
                <text x="48" y="94">300</text>
                <text x="48" y="124">200</text>
                <text x="48" y="154">100</text>
                <text x="48" y="184">0</text>
              </g>
              <polyline points="110,126 270,106.5 430,87 590,54" fill="none" stroke="#E5382E" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"></polyline>
              <g fill="#FFFFFF" stroke="#E5382E" strokeWidth="3">
                <circle cx="110" cy="126" r="6"></circle>
                <circle cx="270" cy="106.5" r="6"></circle>
                <circle cx="430" cy="87" r="6"></circle>
              </g>
              <circle cx="590" cy="54" r="7" fill="#E5382E" stroke="#FFFFFF" strokeWidth="3"></circle>
              <g fill="#0E1424" fontSize="12" fontWeight="700" fontFamily="inherit" textAnchor="middle">
                <text x="110" y="112">180</text>
                <text x="270" y="93">245</text>
                <text x="430" y="73">310</text>
                <text x="590" y="40">420</text>
              </g>
              <g fill="#6E6E7A" fontSize="11" fontFamily="inherit" textAnchor="middle">
                <text x="110" y="215">Tuần 1</text>
                <text x="270" y="215">Tuần 2</text>
                <text x="430" y="215">Tuần 3</text>
                <text x="590" y="215">Tuần 4</text>
              </g>
            </svg>
          </div>
        </div>

        {/* Chart 2: Student Progress Breakdown */}
        <div className="bg-white rounded-3xl border border-[#ECECF1] p-6 sm:p-7 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#ECECF1] pb-3">
            <div className="font-bold text-sm sm:text-base text-[#0E1424] flex items-center gap-2">
              <span className="material-symbols-outlined text-xl text-emerald-600">pie_chart</span>
              <span>Phân Bổ Tiến Độ Học Tập Toàn Khóa</span>
            </div>
            <span className="text-[11px] font-mono font-bold text-[#6E6E7A]">14,820 Học viên</span>
          </div>

          <div className="space-y-4 pt-2 text-xs">
            <div>
              <div className="flex items-center justify-between mb-1.5 font-bold">
                <span className="text-emerald-700">Đã Hoàn Thành (100% + Đạt Quiz)</span>
                <span className="font-mono font-bold text-xs text-emerald-800">78.4% (11,618 bạn)</span>
              </div>
              <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-3 bg-emerald-500 rounded-full" style={{"width":"78.4%"}}></div>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5 font-bold">
                <span className="text-blue-700">Đang Học Tiến Độ (1% - 99%)</span>
                <span className="font-mono font-bold text-xs text-blue-800">18.2% (2,697 bạn)</span>
              </div>
              <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-3 bg-blue-500 rounded-full" style={{"width":"18.2%"}}></div>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5 font-bold">
                <span className="text-slate-600">Chưa Bắt Đầu Học (0%)</span>
                <span className="font-mono font-bold text-xs text-slate-800">3.4% (505 bạn)</span>
              </div>
              <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-3 bg-slate-400 rounded-full" style={{"width":"3.4%"}}></div>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Detailed Exam Score Distribution Table (UC-INS-10) */}
      <div className="bg-white rounded-3xl border border-[#ECECF1] p-6 sm:p-7 shadow-xs space-y-5">
        <div className="flex items-center justify-between border-b border-[#ECECF1] pb-4">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-xl text-[#E5382E]">bar_chart</span>
            <h3 className="font-bold text-sm sm:text-base text-[#0E1424]">Bảng Phổ Điểm Bài Kiểm Tra Trắc Nghiệm</h3>
          </div>
          <span className="text-xs text-[#6E6E7A] font-medium">Bấm vào bài kiểm tra để xem chi tiết biểu đồ phổ điểm</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-white border-b border-[#ECECF1] text-[#6E6E7A] uppercase font-mono text-[11px]">
              <tr>
                <th className="py-3 px-3.5 font-bold">Bài Kiểm Tra Quiz</th>
                <th className="py-3 px-3.5 font-bold">Lượt Nộp Bài</th>
                <th className="py-3 px-3.5 font-bold">Điểm Trung Bình</th>
                <th className="py-3 px-3.5 font-bold">Tỷ Lệ Đạt (Pass)</th>
                <th className="py-3 px-3.5 font-bold">Số Lần Làm Lại TB</th>
                <th className="py-3 px-3.5 text-right font-bold">Chi Tiết</th>
              </tr>
            </thead>
            <tbody className="divide-y-2 divide-[#ECECF1]">
              <tr className="hover:bg-[#F8FAFC] cursor-pointer" onClick={(e) => { try { (new Function('event', 'e', "openQuizScoreDetailModal('quiz-1')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }}>
                <td className="py-3.5 px-3.5 font-bold text-[#0E1424]">
                  Bài Kiểm Tra Khảo Sát Nền Tảng Domain-Driven Design
                  <div className="text-[11px] font-normal text-[#6E6E7A] mt-0.5">Module 1 • 20 Câu hỏi trắc nghiệm</div>
                </td>
                <td className="py-3.5 px-3.5 font-mono font-semibold">2,840 lượt</td>
                <td className="py-3.5 px-3.5 font-mono font-bold text-emerald-600 text-xs">86.2 / 100</td>
                <td className="py-3.5 px-3.5"><span className="badge badge-green font-mono font-bold text-[10px] px-2.5 py-0.5">92.4% ĐẠT</span></td>
                <td className="py-3.5 px-3.5 font-mono">1.3 lần</td>
                <td className="py-3.5 px-3.5 text-right">
                  <button className="text-[#E5382E] font-bold hover:underline">Xem phổ điểm →</button>
                </td>
              </tr>
              <tr className="hover:bg-[#F8FAFC] cursor-pointer" onClick={(e) => { try { (new Function('event', 'e', "openQuizScoreDetailModal('quiz-3')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }}>
                <td className="py-3.5 px-3.5 font-bold text-[#0E1424]">
                  Bài Kiểm Tra Chuyên Sâu: Saga &amp; Distributed Transactions
                  <div className="text-[11px] font-normal text-[#6E6E7A] mt-0.5">Module 3 • 20 Câu hỏi trắc nghiệm</div>
                </td>
                <td className="py-3.5 px-3.5 font-mono font-semibold">1,370 lượt</td>
                <td className="py-3.5 px-3.5 font-mono font-bold text-amber-600 text-xs">79.5 / 100</td>
                <td className="py-3.5 px-3.5"><span className="badge badge-amber font-mono font-bold text-[10px] px-2.5 py-0.5">81.0% ĐẠT</span></td>
                <td className="py-3.5 px-3.5 font-mono">2.1 lần</td>
                <td className="py-3.5 px-3.5 text-right">
                  <button className="text-[#E5382E] font-bold hover:underline">Xem phổ điểm →</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Question Item Analysis (Phân tích tỷ lệ đúng/sai câu hỏi - UC-INS-10) */}
      <div className="bg-white rounded-3xl border border-[#ECECF1] p-6 sm:p-7 shadow-xs space-y-5">
        <div className="flex items-center justify-between border-b border-[#ECECF1] pb-4">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-xl text-amber-600">psychology_alt</span>
            <h3 className="font-bold text-sm sm:text-base text-[#0E1424]">Phân Tích Tỷ Lệ Chọn Đúng / Sai Từng Câu Hỏi</h3>
          </div>
          <span className="text-xs text-amber-900 font-bold bg-amber-50 px-3 py-1.5 rounded-xl border border-amber-200">
            Tự động cảnh báo câu hỏi có tỷ lệ sai cao (&gt; 60%)
          </span>
        </div>

        <div className="space-y-4 text-xs">
          {/* Item 1 */}
          <div className="p-5 rounded-2xl border border-rose-200 bg-rose-50/40 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="badge badge-red font-mono text-[10px] font-bold px-2.5 py-0.5">TỶ LỆ SAI CAO: 64.2%</span>
                <h4 className="font-bold text-[#0E1424] mt-1 text-xs sm:text-sm">
                  Khi dùng Saga Orchestration, nếu Orchestrator bị crash giữa chừng thì cơ chế nào đảm bảo tính toàn vẹn trạng thái?
                </h4>
                <p className="text-[11px] text-[#6E6E7A] mt-0.5 font-mono">Thuộc bài thi: Saga &amp; Distributed Transactions • Mã: #Q-SAGA-02</p>
              </div>
              <button onClick={(e) => { try { (new Function('event', 'e', "editQuestionById('Q-SAGA-02')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-xs font-bold text-[#E5382E] hover:underline shrink-0 cursor-pointer">
                Sửa câu hỏi trong ngân hàng →
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1 font-mono text-xs">
              <div className="p-2.5 rounded-xl bg-white border border-slate-200">A. State Machine Log: <strong>35.8% (Đúng)</strong></div>
              <div className="p-2.5 rounded-xl bg-white border border-rose-300 text-rose-700 font-bold">B. 2-Phase Commit: <strong>48.6% (Hay nhầm)</strong></div>
              <div className="p-2.5 rounded-xl bg-white border border-slate-200">C. Rollback tự động DB: 12.1%</div>
              <div className="p-2.5 rounded-xl bg-white border border-slate-200">D. Thử lại vô hạn: 3.5%</div>
            </div>
            <div className="text-xs text-[#6E6E7A] italic">
              * Khuyến nghị: Bổ sung thêm 5 phút phân tích sự khác nhau giữa 2PC và Saga State Machine trong bài giảng 3.2.
            </div>
          </div>

          {/* Item 2 */}
          <div className="p-5 rounded-2xl border border-[#ECECF1] bg-white space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="badge badge-green font-mono text-[10px] font-bold px-2.5 py-0.5">TỶ LỆ ĐÚNG CAO: 89.4%</span>
                <h4 className="font-bold text-[#0E1424] mt-1 text-xs sm:text-sm">
                  Aggregate Root trong Domain-Driven Design có vai trò chính là gì?
                </h4>
                <p className="text-[11px] text-[#6E6E7A] mt-0.5 font-mono">Thuộc bài thi: Nền tảng DDD • Mã: #Q-DDD-01</p>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1 font-mono text-xs">
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 font-bold">A. Ranh giới bất biến: 89.4% (Đúng)</div>
              <div className="p-2.5 rounded-xl bg-white border border-slate-200">B. Kết nối CSDL: 4.2%</div>
              <div className="p-2.5 rounded-xl bg-white border border-slate-200">C. Bộ phát sự kiện: 3.8%</div>
              <div className="p-2.5 rounded-xl bg-white border border-slate-200">D. Xác thực người dùng: 2.6%</div>
            </div>
          </div>
        </div>
      </div>

    </section>

  </main>

    </div> {/* End Right Column: Main Workspace */}
  </div>
 
{/* End Workspace Wrapper (Sidebar + Main) */}


  
{/* =========================================================================
       MODALS & DIALOGS (100% OPERATIONAL INTERFACES)
       ========================================================================= */}


  
{/* ALL COURSES BROWSER MODAL (UC-INS-00 / Xem Thêm) */}

  
<div id="allCoursesModal" className="lms-modal hidden fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
    <div className="bg-white rounded-3xl border border-[#ECECF1] shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-pop-in">
      {/* Modal Header */}
      <div className="p-5 sm:p-6 border-b border-[#ECECF1] flex items-center justify-between gap-4 bg-white">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#FDECEB] text-[#E5382E] flex items-center justify-center font-bold shrink-0">
            <span className="material-symbols-outlined text-2xl">auto_stories</span>
          </div>
          <div>
            <h3 className="font-extrabold text-base sm:text-lg text-[#0E1424]">Tất Cả Khóa Học Đang Thiết Kế &amp; Giảng Dạy</h3>
            <p className="text-xs text-[#6E6E7A] mt-0.5">Danh sách toàn bộ 12 khóa học của bạn trong hệ thống Studio LMS</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={(e) => { try { (new Function('event', 'e', "openNewCourseModal(); closeModal('allCoursesModal');")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn hidden sm:flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#E5382E] hover:bg-[#CC2E25] text-white text-xs font-bold shadow-xs cursor-pointer transition-all">
            <span className="material-symbols-outlined text-base">add_circle</span>
            <span>Tạo Khóa Mới</span>
          </button>
          <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('allCoursesModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="p-2 text-[#6E6E7A] hover:text-[#17171C] rounded-xl hover:bg-slate-100 cursor-pointer">
            <span className="material-symbols-outlined text-xl">close</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="p-4 sm:px-6 bg-white border-b border-[#ECECF1] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0" id="allCoursesStatusFilters">
          <button onClick={(e) => { try { (new Function('event', 'e', "filterAllCoursesStatus('all', this)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-3 py-1.5 rounded-xl text-xs font-bold bg-[#E5382E] text-white cursor-pointer transition-all">Tất cả (12)</button>
          <button onClick={(e) => { try { (new Function('event', 'e', "filterAllCoursesStatus('live', this)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-white border border-[#ECECF1] text-[#6E6E7A] hover:text-[#0E1424] cursor-pointer transition-all">Đang chạy (5)</button>
          <button onClick={(e) => { try { (new Function('event', 'e', "filterAllCoursesStatus('draft', this)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-white border border-[#ECECF1] text-[#6E6E7A] hover:text-[#0E1424] cursor-pointer transition-all">Bản nháp (4)</button>
          <button onClick={(e) => { try { (new Function('event', 'e', "filterAllCoursesStatus('review', this)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-white border border-[#ECECF1] text-[#6E6E7A] hover:text-[#0E1424] cursor-pointer transition-all">Chờ duyệt (3)</button>
        </div>

        <div className="relative sm:w-72">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-base text-[#6E6E7A]">search</span>
          <input type="text" id="allCoursesSearchInput" onInput={(e) => { try { (new Function('event', 'e', "filterAllCoursesGrid()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} placeholder="Tìm theo mã, tên khóa học..." className="w-full pl-10 pr-3 py-2.5 text-xs rounded-xl border border-[#ECECF1] bg-white focus:outline-none focus:border-[#E5382E]" />
        </div>
      </div>

      {/* Courses Grid Container (Scrollable) */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 custom-scrollbar">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4" id="allCoursesGrid">
          {/* Dynamic courses injected by renderAllCoursesModalGrid() */}
        </div>
      </div>

      {/* Modal Footer */}
      <div className="p-4 sm:px-6 bg-[#F8FAFC] border-t border-[#ECECF1] flex items-center justify-between">
        <span className="text-xs text-[#6E6E7A]" id="allCoursesCountDisplay">Hiển thị 12 khóa học</span>
        <div className="flex items-center gap-2">
          <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('allCoursesModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-4 py-2 rounded-xl border border-[#ECECF1] bg-white text-xs font-semibold text-[#6E6E7A] hover:bg-slate-50 cursor-pointer">
            Đóng
          </button>
        </div>
      </div>
    </div>
  </div>


  
{/* 1. CREATE NEW COURSE MODAL (UC-INS-01) */}

  
<div id="newCourseModal" className="lms-modal hidden fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4 sm:p-6 lg:p-8">
    <div className="bg-white rounded-3xl border border-[#ECECF1] shadow-2xl w-full max-w-4xl lg:max-w-5xl max-h-[92vh] overflow-y-auto custom-scrollbar p-6 sm:p-8 lg:p-10 space-y-6 animate-pop-in">
      
      {/* Modal Header */}
      <div className="flex items-center justify-between border-b border-[#ECECF1] pb-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#FDECEB] text-[#E5382E] flex items-center justify-center shadow-2xs shrink-0">
            <span className="material-symbols-outlined text-2xl">add_box</span>
          </div>
          <div>
            <h3 className="font-extrabold text-lg sm:text-xl text-[#0E1424]">Khởi Tạo Khóa Học Mới</h3>
            <p className="text-xs sm:text-sm text-[#6E6E7A] mt-0.5">Khóa học sẽ được tạo ở trạng thái Bản nháp để bạn tiếp tục xây dựng đề cương.</p>
          </div>
        </div>
        <button type="button" onClick={(e) => { try { (new Function('event', 'e', "cancelCreateCourse()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="p-2 text-[#6E6E7A] hover:text-[#17171C] rounded-xl hover:bg-slate-100 transition-colors cursor-pointer" title="Đóng">
          <span className="material-symbols-outlined text-xl">close</span>
        </button>
      </div>

      {/* Form Error Box (TH1) */}
      <div id="newCourseErrorBox" className="hidden p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs sm:text-sm font-semibold text-rose-700"></div>

      <form id="newCourseForm" onSubmit={(e) => { try { (new Function('event', 'e', "handleCreateCourseSubmit(event)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="space-y-6 text-xs sm:text-sm">
        
        {/* Metadata 1: Title, Category & Level */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-5">
          <div className="md:col-span-12">
            <label className="block font-bold text-[#17171C] mb-1.5 text-xs sm:text-sm">Tiêu Đề Khóa Học <span className="text-rose-500">*</span></label>
            <input type="text" id="newCourseTitle" required="" placeholder="Ví dụ: Thiết Kế High-Throughput Event Streaming với Apache Kafka" className="w-full px-4 py-2.5 sm:py-3 rounded-xl border border-[#ECECF1] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E] text-xs sm:text-sm font-medium transition-all" />
          </div>

          <div className="md:col-span-8">
            <label className="block font-bold text-[#17171C] mb-1.5 text-xs sm:text-sm">Cây Danh Mục Đào Tạo <span className="text-rose-500">*</span></label>
            <select id="newCourseCategory" required="" className="w-full px-4 py-2.5 sm:py-3 rounded-xl border border-[#ECECF1] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E] text-xs sm:text-sm font-medium transition-all cursor-pointer">
              <option value="">-- Chọn danh mục phù hợp --</option>
              <option value="microservices">Kiến Trúc Phần Mềm • Microservices Architecture</option>
              <option value="cloud_devops">Hạ Tầng • Cloud Computing &amp; DevOps</option>
              <option value="event_streaming">Dữ Liệu Lớn • Event Streaming &amp; Kafka</option>
              <option value="backend">Lập Trình • Backend Engineering Chuyên Sâu</option>
            </select>
          </div>

          <div className="md:col-span-4">
            <label className="block font-bold text-[#17171C] mb-1.5 text-xs sm:text-sm">Cấp Độ Khóa Học <span className="text-rose-500">*</span></label>
            <select id="newCourseLevel" className="w-full px-4 py-2.5 sm:py-3 rounded-xl border border-[#ECECF1] bg-[#F8FAFC] focus:border-[#E5382E] text-xs sm:text-sm font-medium transition-all cursor-pointer">
              <option value="beginner">Cơ bản (Beginner)</option>
              <option value="intermediate" selected="">Trung cấp (Intermediate)</option>
              <option value="advanced">Nâng cao (Advanced)</option>
            </select>
          </div>
        </div>

        {/* Metadata 2: Learning Mode, Duration, Language & Price */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          <div>
            <label className="block font-bold text-[#17171C] mb-1.5 text-xs sm:text-sm">Chế Độ Học</label>
            <select id="newCourseMode" className="w-full px-4 py-2.5 sm:py-3 rounded-xl border border-[#ECECF1] bg-[#F8FAFC] focus:border-[#E5382E] text-xs sm:text-sm font-medium transition-all cursor-pointer">
              <option value="free">Tự do khám phá</option>
              <option value="sequential" selected="">Học tuần tự</option>
            </select>
          </div>
          <div>
            <label className="block font-bold text-[#17171C] mb-1.5 text-xs sm:text-sm">Thời Gian Ước Tính</label>
            <input type="text" id="newCourseDuration" value="36 Giờ" placeholder="36 Giờ" className="w-full px-4 py-2.5 sm:py-3 rounded-xl border border-[#ECECF1] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E] text-xs sm:text-sm font-mono font-bold transition-all" />
          </div>
          <div>
            <label className="block font-bold text-[#17171C] mb-1.5 text-xs sm:text-sm">Ngôn Ngữ</label>
            <select id="newCourseLang" className="w-full px-4 py-2.5 sm:py-3 rounded-xl border border-[#ECECF1] bg-[#F8FAFC] focus:border-[#E5382E] text-xs sm:text-sm font-medium transition-all cursor-pointer">
              <option value="vi" selected="">Tiếng Việt</option>
              <option value="en">Tiếng Anh</option>
            </select>
          </div>
          <div>
            <label className="block font-bold text-[#17171C] mb-1.5 text-xs sm:text-sm">Học Phí (VNĐ)</label>
            <input type="number" id="newCoursePrice" required="" value="2490000" className="w-full px-4 py-2.5 sm:py-3 rounded-xl border border-[#ECECF1] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E] text-xs sm:text-sm font-mono font-bold transition-all" />
          </div>
        </div>

        {/* Thumbnail Upload & Preview */}
        <div>
          <label className="block font-bold text-[#17171C] mb-1.5 text-xs sm:text-sm">Ảnh Bìa Khóa Học (Thumbnail) <span className="text-rose-500">*</span></label>
          <div className="p-4 sm:p-5 rounded-2xl border border-[#ECECF1] bg-[#F8FAFC] flex flex-col sm:flex-row items-start sm:items-center gap-5">
            <div className="w-40 sm:w-48 h-24 sm:h-28 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center overflow-hidden shrink-0 shadow-xs">
              <img id="newCourseThumbPreview" src="https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=300&auto=format&fit=crop&q=80" alt="Thumbnail" className="w-full h-full object-cover" />
            </div>
            <div className="flex-1 space-y-2">
              <input type="file" id="newCourseThumbFile" accept="image/jpeg,image/png,image/webp" onChange={(e) => { try { (new Function('event', 'e', "previewCourseThumbnail(event)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-xs sm:text-sm file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-[#FDECEB] file:text-[#E5382E] hover:file:bg-[#FBD8D6] cursor-pointer transition-all" />
              <div className="text-[11px] sm:text-xs text-[#6E6E7A]">Định dạng JPG, PNG, WEBP • Tỷ lệ khuyến nghị 16:9 • Dung lượng tối đa 5MB</div>
            </div>
          </div>
        </div>

        {/* General Description */}
        <div>
          <label className="block font-bold text-[#17171C] mb-1.5 text-xs sm:text-sm">Mô Tả Tổng Quan Khóa Học</label>
          <textarea id="newCourseDescription" rows="3" className="w-full px-4 py-3 rounded-xl border border-[#ECECF1] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E] text-xs sm:text-sm leading-relaxed transition-all" placeholder="Giới thiệu mục tiêu, đối tượng học viên và phương pháp đào tạo của khóa học..."></textarea>
        </div>

        {/* 3 Required Distinct Sections (UC-INS-01 & REQ-001) */}
        <div className="p-5 sm:p-7 bg-[#F8FAFC] rounded-3xl border border-[#ECECF1] space-y-5">
          <div className="font-bold text-sm sm:text-base text-[#0E1424] flex items-center gap-2 pb-3 border-b border-[#ECECF1]">
            <span className="material-symbols-outlined text-base sm:text-lg text-[#E5382E]">checklist</span>
            <span>Ba Trường Thông Tin Đặc Tả Bắt Buộc</span>
          </div>

          <div>
            <label className="block font-bold text-[#17171C] mb-1.5 text-xs sm:text-sm">1. Bạn Sẽ Học Được Gì? (Mục tiêu kiến thức)</label>
            <textarea id="newCourseWhatLearn" rows="3" className="w-full px-4 py-2.5 sm:py-3 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[#E5382E] text-xs sm:text-sm leading-relaxed transition-all" placeholder="Ví dụ: Hiểu rõ chiến lược phân rã Bounded Context trong Domain-Driven Design..."></textarea>
          </div>

          <div>
            <label className="block font-bold text-[#17171C] mb-1.5 text-xs sm:text-sm">2. Kỹ Năng Đạt Được (Năng lực thực chiến)</label>
            <textarea id="newCourseSkills" rows="3" className="w-full px-4 py-2.5 sm:py-3 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[#E5382E] text-xs sm:text-sm leading-relaxed transition-all" placeholder="Ví dụ: Thiết kế Saga Orchestrator, kiểm soát Distributed Transaction, xử lý Race Condition..."></textarea>
          </div>

          <div>
            <label className="block font-bold text-[#17171C] mb-1.5 text-xs sm:text-sm">3. Công Cụ Sẽ Sử Dụng (Hệ sinh thái thực hành)</label>
            <input type="text" id="newCourseTools" className="w-full px-4 py-2.5 sm:py-3 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[#E5382E] text-xs sm:text-sm font-medium transition-all" placeholder="Ví dụ: Apache Kafka, Debezium, Docker Compose, Redis Cluster, Postman" />
          </div>
        </div>

        {/* Form Buttons */}
        <div className="flex items-center justify-between pt-4 border-t border-[#ECECF1]">
          <button type="button" onClick={(e) => { try { (new Function('event', 'e', "cancelCreateCourse()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-5 py-2.5 sm:py-3 rounded-xl border border-[#ECECF1] text-xs sm:text-sm font-bold text-[#6E6E7A] hover:bg-slate-100 hover:text-[#0E1424] cursor-pointer transition-all">
            Hủy Bỏ
          </button>
          <div className="flex items-center gap-3">
            <button type="submit" className="tactile-btn px-6 sm:px-8 py-2.5 sm:py-3 rounded-xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-extrabold text-xs sm:text-sm shadow-md cursor-pointer transition-all flex items-center gap-2">
              <span className="material-symbols-outlined text-base sm:text-lg">save</span>
              <span>Lưu Bản Nháp &amp; Xây Dựng Đề Cương</span>
            </button>
          </div>
        </div>

      </form>
    </div>
  </div>


  
{/* 2. SUBMIT PUBLICATION REVIEW MODAL (UC-INS-07) */}

  
<div id="submitReviewModal" className="lms-modal hidden fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
    <div className="bg-white rounded-2xl border border-[#ECECF1] shadow-2xl w-full max-w-lg p-6 space-y-4 animate-pop-in">
      <div className="flex items-center justify-between border-b border-[#ECECF1] pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#FDECEB] text-[#E5382E] flex items-center justify-center">
            <span className="material-symbols-outlined text-lg">fact_check</span>
          </div>
          <div>
            <h3 className="font-bold text-base text-[#0E1424]">Nộp Duyệt Xuất Bản Khóa Học</h3>
            <p className="text-[11px] text-[#6E6E7A]">Kiểm tra điều kiện xuất bản và gửi hồ sơ đến Quản trị viên thẩm định.</p>
          </div>
        </div>
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('submitReviewModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-[#6E6E7A] hover:text-[#17171C] cursor-pointer">
          <span className="material-symbols-outlined text-lg">close</span>
        </button>
      </div>

      {/* Checklist Verification */}
      <div className="space-y-2.5 text-xs" id="submitChecklistContainer">
        <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 flex items-center gap-2.5 text-emerald-950">
          <span className="material-symbols-outlined text-emerald-600 text-base">check_circle</span>
          <span>Đã có 3 Chương mục phân cấp đầy đủ.</span>
        </div>
        <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 flex items-center gap-2.5 text-emerald-950">
          <span className="material-symbols-outlined text-emerald-600 text-base">check_circle</span>
          <span>Đã tải lên ít nhất 01 video bài giảng hợp lệ (HLS 1080p).</span>
        </div>
        <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 flex items-center gap-2.5 text-emerald-950">
          <span className="material-symbols-outlined text-emerald-600 text-base">check_circle</span>
          <span>Đầy đủ ảnh bìa thumbnail, mô tả tổng quan và 3 trường kiến thức.</span>
        </div>
      </div>

      <div className="p-3.5 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900 space-y-1">
        <div className="font-bold flex items-center gap-1 text-amber-950">
          <span className="material-symbols-outlined text-sm">lock</span>
          <span>Lưu ý về quy tắc đóng băng chỉnh sửa:</span>
        </div>
        <p className="leading-relaxed">
          Sau khi nộp duyệt, trạng thái khóa học sẽ chuyển sang <strong>Chờ kiểm duyệt</strong>. Toàn bộ thao tác sửa đổi đề cương và video sẽ tạm thời khóa cho đến khi Quản trị viên phản hồi.
        </p>
      </div>

      <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#ECECF1]">
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('submitReviewModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-4 py-2 rounded-lg border border-[#ECECF1] text-xs font-semibold text-[#6E6E7A] hover:bg-slate-50 cursor-pointer">
          Hủy Bỏ
        </button>
        <button onClick={(e) => { try { (new Function('event', 'e', "confirmSubmitForReview()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-5 py-2 rounded-lg bg-[#E5382E] text-white font-bold text-xs shadow-xs hover:bg-[#CC2E25] cursor-pointer">
          Xác Nhận Nộp Duyệt
        </button>
      </div>
    </div>
  </div>


  
{/* 3. SUBMIT UPDATE REVIEW / CHANGE LOG MODAL (UC-INS-11) */}

  
<div id="changeLogModal" className="lms-modal hidden fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
    <div className="bg-white rounded-2xl border border-[#ECECF1] shadow-2xl w-full max-w-lg p-6 space-y-4 animate-pop-in">
      <div className="flex items-center justify-between border-b border-[#ECECF1] pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
            <span className="material-symbols-outlined text-lg">history_edu</span>
          </div>
          <div>
            <h3 className="font-bold text-base text-[#0E1424]">Gửi Duyệt Bản Nháp Cập Nhật</h3>
            <p className="text-[11px] text-[#6E6E7A]">Nhập tóm tắt các thay đổi để Quản trị viên kiểm tra và phê duyệt bản song song.</p>
          </div>
        </div>
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('changeLogModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-[#6E6E7A] hover:text-[#17171C] cursor-pointer">
          <span className="material-symbols-outlined text-lg">close</span>
        </button>
      </div>

      <div id="changeLogErrorBox" className="hidden p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700"></div>

      <form onSubmit={(e) => { try { (new Function('event', 'e', "handleConfirmChangeLog(event)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="space-y-3 text-xs">
        <div>
          <label className="block font-bold text-[#17171C] mb-1">Tóm Tắt Nội Dung Thay Đổi (Change Log) <span className="text-rose-500">*</span></label>
          <textarea id="changeLogInput" rows="4" required="" className="w-full px-3 py-2 rounded-lg border border-[#ECECF1] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E]" placeholder="Ví dụ: - Bổ sung bài học 3.3 Transactional Outbox Pattern với Debezium.
- Đính kèm tài liệu thực hành lab-14-debezium.zip.
- Thêm 2 câu hỏi mới vào ngân hàng câu hỏi."></textarea>
        </div>

        <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#ECECF1] text-[11px] text-[#6E6E7A] space-y-1">
          <div>• Bản trực tiếp v1.2 tiếp tục phục vụ 14,820 học viên mà không bị gián đoạn.</div>
          <div>• Khi được Quản trị viên duyệt, các cập nhật này sẽ được chuyển thành bản trực tiếp v1.3.</div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#ECECF1]">
          <button type="button" onClick={(e) => { try { (new Function('event', 'e', "closeModal('changeLogModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-4 py-2 rounded-lg border border-[#ECECF1] text-xs font-semibold text-[#6E6E7A] hover:bg-slate-50 cursor-pointer">
            Hủy
          </button>
          <button type="submit" className="tactile-btn px-4 py-2 rounded-lg bg-[#E5382E] text-white font-bold text-xs shadow-xs hover:bg-[#CC2E25] cursor-pointer">
            Xác Nhận Gửi Duyệt
          </button>
        </div>
      </form>
    </div>
  </div>


  
{/* 4. ADD / EDIT MODULE MODAL (UC-INS-02) */}

  
<div id="addModuleModal" className="lms-modal hidden fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
    <div className="bg-white rounded-2xl border border-[#ECECF1] shadow-2xl w-full max-w-md p-6 space-y-4 animate-pop-in">
      <div className="flex items-center justify-between border-b border-[#ECECF1] pb-3">
        <h3 className="font-bold text-base text-[#0E1424]" id="moduleModalTitle">Thêm Chương Mục Mới</h3>
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('addModuleModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-[#6E6E7A] hover:text-[#17171C] cursor-pointer">
          <span className="material-symbols-outlined text-lg">close</span>
        </button>
      </div>

      <div id="moduleModalErrorBox" className="hidden p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700"></div>

      <form onSubmit={(e) => { try { (new Function('event', 'e', "handleSaveModule(event)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="space-y-3 text-xs">
        <input type="hidden" id="editModuleIndex" value="-1" />
        <div>
          <label className="block font-bold text-[#17171C] mb-1">Tên Chương Mục (Tiêu đề module)</label>
          <input type="text" id="moduleTitleInput" required="" placeholder="Ví dụ: Module 4: Distributed Caching với Redis Cluster" className="w-full px-3 py-2 rounded-lg border border-[#ECECF1] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E]" />
        </div>
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#ECECF1]">
          <button type="button" onClick={(e) => { try { (new Function('event', 'e', "closeModal('addModuleModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-4 py-2 rounded-lg border border-[#ECECF1] text-xs font-semibold text-[#6E6E7A] hover:bg-slate-50 cursor-pointer">
            Hủy
          </button>
          <button type="submit" className="tactile-btn px-4 py-2 rounded-lg bg-[#E5382E] text-white font-bold text-xs shadow-xs hover:bg-[#CC2E25] cursor-pointer">
            Lưu Chương Mục
          </button>
        </div>
      </form>
    </div>
  </div>


  
{/* 5. ADD / EDIT LESSON MODAL (UC-INS-02) */}

  
<div id="addLessonModal" className="lms-modal hidden fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
    <div className="bg-white rounded-2xl border border-[#ECECF1] shadow-2xl w-full max-w-md p-6 space-y-4 animate-pop-in">
      <div className="flex items-center justify-between border-b border-[#ECECF1] pb-3">
        <h3 className="font-bold text-base text-[#0E1424]">Thêm Bài Học Mới</h3>
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('addLessonModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-[#6E6E7A] hover:text-[#17171C] cursor-pointer">
          <span className="material-symbols-outlined text-lg">close</span>
        </button>
      </div>

      <div id="lessonModalErrorBox" className="hidden p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700"></div>

      <form onSubmit={(e) => { try { (new Function('event', 'e', "handleSaveLesson(event)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="space-y-3.5 text-xs">
        <input type="hidden" id="targetModuleIndexForLesson" value="0" />
        
        <div>
          <label className="block font-bold text-[#17171C] mb-1">Tiêu Đề Bài Học <span className="text-rose-500">*</span></label>
          <input type="text" id="newLessonTitleInput" required="" placeholder="Ví dụ: Cấu hình Transactional Outbox Pattern" className="w-full px-3 py-2 rounded-lg border border-[#ECECF1] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E]" />
        </div>

        <div>
          <label className="block font-bold text-[#17171C] mb-1">Định Dạng Nội Dung Bài Học</label>
          <div className="grid grid-cols-2 gap-2">
            <label className="flex items-center gap-2 p-2.5 rounded-xl border border-[#ECECF1] bg-[#F8FAFC] cursor-pointer hover:border-[#E5382E]">
              <input type="radio" name="lessonTypeRadio" value="video" checked="" className="text-[#E5382E] focus:ring-[#E5382E]" />
              <div>
                <div className="font-bold text-[#0E1424]">Video Bài Giảng</div>
                <div className="text-[10px] text-[#6E6E7A]">HLS MinIO / YouTube</div>
              </div>
            </label>
            <label className="flex items-center gap-2 p-2.5 rounded-xl border border-[#ECECF1] bg-[#F8FAFC] cursor-pointer hover:border-[#E5382E]">
              <input type="radio" name="lessonTypeRadio" value="reading" className="text-[#E5382E] focus:ring-[#E5382E]" />
              <div>
                <div className="font-bold text-[#0E1424]">Bài Đọc Lý Thuyết</div>
                <div className="text-[10px] text-[#6E6E7A]">Văn bản &amp; Mã nguồn</div>
              </div>
            </label>
          </div>
        </div>

        <div>
          <label className="block font-bold text-[#17171C] mb-1">Thời Lượng Ước Tính</label>
          <input type="text" id="newLessonDurationInput" value="20:00" placeholder="20:00" className="w-full px-3 py-2 rounded-lg border border-[#ECECF1] bg-[#F8FAFC] font-mono" />
        </div>

        <div className="flex items-center justify-between p-2.5 rounded-lg bg-[#F8FAFC] border border-[#ECECF1]">
          <span className="font-bold text-[#0E1424]">Bật chế độ xem thử (Free Preview)</span>
          <input type="checkbox" id="newLessonFreePreview" className="rounded text-[#E5382E] focus:ring-[#E5382E]" />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#ECECF1]">
          <button type="button" onClick={(e) => { try { (new Function('event', 'e', "closeModal('addLessonModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-4 py-2 rounded-lg border border-[#ECECF1] text-xs font-semibold text-[#6E6E7A] hover:bg-slate-50 cursor-pointer">
            Hủy
          </button>
          <button type="submit" className="tactile-btn px-4 py-2 rounded-lg bg-[#E5382E] text-white font-bold text-xs shadow-xs hover:bg-[#CC2E25] cursor-pointer">
            Tạo Bài Học
          </button>
        </div>
      </form>
    </div>
  </div>


  
{/* 6. CREATE / EDIT QUESTION MODAL (UC-INS-05) */}

  
<div id="questionModal" className="lms-modal hidden fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
    <div className="bg-white rounded-2xl border border-[#ECECF1] shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto custom-scrollbar p-6 space-y-4 animate-pop-in">
      <div className="flex items-center justify-between border-b border-[#ECECF1] pb-3">
        <h3 className="font-bold text-base text-[#0E1424]" id="questionModalTitle">Biên Soạn Câu Hỏi Trắc Nghiệm</h3>
        <button onClick={(e) => { try { (new Function('event', 'e', "cancelQuestionModal()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-[#6E6E7A] hover:text-[#17171C] cursor-pointer">
          <span className="material-symbols-outlined text-lg">close</span>
        </button>
      </div>

      <div id="questionModalErrorBox" className="hidden p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700"></div>

      <form onSubmit={(e) => { try { (new Function('event', 'e', "handleSaveQuestionSubmit(event)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="space-y-3.5 text-xs">
        <input type="hidden" id="editQuestionId" value="" />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block font-bold text-[#17171C] mb-1">Dạng Câu Hỏi</label>
            <select id="modalQuestionType" onChange={(e) => { try { (new Function('event', 'e', "handleQuestionTypeChange(this.value)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="w-full px-3 py-1.5 rounded-lg border border-[#ECECF1] bg-[#F8FAFC]">
              <option value="single">1 Đáp án đúng</option>
              <option value="multiple">Nhiều đáp án đúng</option>
              <option value="boolean">Đúng / Sai</option>
            </select>
          </div>
          <div>
            <label className="block font-bold text-[#17171C] mb-1">Mức Độ Khó</label>
            <select id="modalQuestionDifficulty" className="w-full px-3 py-1.5 rounded-lg border border-[#ECECF1] bg-[#F8FAFC]">
              <option value="easy">Dễ (Cơ bản)</option>
              <option value="medium" selected="">Trung bình</option>
              <option value="hard">Khó (Chuyên sâu)</option>
            </select>
          </div>
          <div>
            <label className="block font-bold text-[#17171C] mb-1">Chương Mục</label>
            <select id="modalQuestionModule" className="w-full px-3 py-1.5 rounded-lg border border-[#ECECF1] bg-[#F8FAFC]">
              <option value="Module 1">Module 1: DDD</option>
              <option value="Module 2">Module 2: Event-Driven</option>
              <option value="Module 3" selected="">Module 3: Saga</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block font-bold text-[#17171C] mb-1">Nội Dung Câu Hỏi <span className="text-rose-500">*</span></label>
          <textarea id="modalQuestionContent" rows="3" required="" placeholder="Nhập nội dung câu hỏi trắc nghiệm..." className="w-full px-3 py-2 rounded-lg border border-[#ECECF1] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E]"></textarea>
        </div>

        {/* Options Manager */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="font-bold text-[#17171C]">Các Phương Án Trả Lời &amp; Tích Chọn Đáp Án Đúng <span className="text-rose-500">*</span></label>
            <button type="button" onClick={(e) => { try { (new Function('event', 'e', "addOptionField()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-[#E5382E] font-bold text-[11px] hover:underline cursor-pointer">
              + Thêm Phương Án
            </button>
          </div>
          <div id="optionsContainer" className="space-y-2"></div>
        </div>

        {/* Detailed Explanation (Mandatory/Highly Recommended) */}
        <div>
          <label className="block font-bold text-[#17171C] mb-1">Lời Giải Thích Đáp Án Chi Tiết <span className="text-rose-500">*</span></label>
          <textarea id="modalQuestionExplanation" rows="2" required="" placeholder="Giải thích vì sao phương án được chọn là đúng để học viên ôn tập..." className="w-full px-3 py-2 rounded-lg border border-[#ECECF1] bg-[#F8FAFC]"></textarea>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#ECECF1]">
          <button type="button" onClick={(e) => { try { (new Function('event', 'e', "cancelQuestionModal()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-4 py-2 rounded-lg border border-[#ECECF1] text-xs font-semibold text-[#6E6E7A] hover:bg-slate-50 cursor-pointer">
            Hủy
          </button>
          <button type="submit" className="tactile-btn px-4 py-2 rounded-lg bg-[#E5382E] text-white font-bold text-xs shadow-xs hover:bg-[#CC2E25] cursor-pointer">
            Lưu Câu Hỏi
          </button>
        </div>
      </form>
    </div>
  </div>


  
{/* 7. ASSIGN QUESTIONS TO QUIZ MODAL (UC-INS-06) */}

  
<div id="assignQuestionsModal" className="lms-modal hidden fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
    <div className="bg-white rounded-2xl border border-[#ECECF1] shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto custom-scrollbar p-6 space-y-4 animate-pop-in">
      <div className="flex items-center justify-between border-b border-[#ECECF1] pb-3">
        <div>
          <h3 className="font-bold text-base text-[#0E1424]">Chọn Câu Hỏi Từ Ngân Hàng Cho Bài Thi</h3>
          <p className="text-[11px] text-[#6E6E7A]">Tích chọn các câu hỏi trắc nghiệm để gán vào đề thi chính thức.</p>
        </div>
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('assignQuestionsModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-[#6E6E7A] hover:text-[#17171C] cursor-pointer">
          <span className="material-symbols-outlined text-lg">close</span>
        </button>
      </div>

      <div className="flex items-center justify-between text-xs bg-[#F8FAFC] p-2.5 rounded-xl border border-[#ECECF1]">
        <label className="flex items-center gap-2 font-bold text-[#0E1424] cursor-pointer">
          <input type="checkbox" id="chkSelectAllQuestions" onChange={(e) => { try { (new Function('event', 'e', "toggleSelectAllQuizQuestions(this.checked)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} checked="" className="rounded text-[#E5382E] focus:ring-[#E5382E]" />
          <span>Chọn tất cả câu hỏi trong ngân hàng</span>
        </label>
        <span className="font-mono text-[#6E6E7A]" id="assignCountSelectedDisplay">Đang chọn: 5 câu hỏi</span>
      </div>

      <div id="assignQuestionsList" className="space-y-2.5 max-h-72 overflow-y-auto custom-scrollbar pr-1"></div>

      <div className="flex items-center justify-between pt-2 border-t border-[#ECECF1]">
        <button type="button" onClick={(e) => { try { (new Function('event', 'e', "openQuestionModal(); closeModal('assignQuestionsModal');")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-[#E5382E] font-bold text-xs hover:underline cursor-pointer">
          + Tạo nhanh câu hỏi mới
        </button>
        <div className="flex items-center gap-2">
          <button type="button" onClick={(e) => { try { (new Function('event', 'e', "closeModal('assignQuestionsModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-4 py-2 rounded-lg border border-[#ECECF1] text-xs font-semibold text-[#6E6E7A] hover:bg-slate-50 cursor-pointer">
            Hủy
          </button>
          <button type="button" onClick={(e) => { try { (new Function('event', 'e', "saveAssignedQuestionsToQuiz()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-4 py-2 rounded-lg bg-[#E5382E] text-white font-bold text-xs shadow-xs hover:bg-[#CC2E25] cursor-pointer">
            Gán Vào Bài Kiểm Tra
          </button>
        </div>
      </div>
    </div>
  </div>


  
{/* 8. QUIZ SCORE DETAIL MODAL (UC-INS-10 TH3) */}

  
<div id="quizScoreDetailModal" className="lms-modal hidden fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
    <div className="bg-white rounded-2xl border border-[#ECECF1] shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto custom-scrollbar p-6 space-y-4 animate-pop-in">
      <div className="flex items-center justify-between border-b border-[#ECECF1] pb-3">
        <div>
          <h3 className="font-bold text-base text-[#0E1424]" id="scoreDetailQuizTitle">Phổ Điểm Chi Tiết Bài Thi</h3>
          <p className="text-[11px] text-[#6E6E7A]">Phân bố điểm số của học viên và thời gian làm bài trung bình.</p>
        </div>
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('quizScoreDetailModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-[#6E6E7A] hover:text-[#17171C] cursor-pointer">
          <span className="material-symbols-outlined text-lg">close</span>
        </button>
      </div>

      <div className="grid grid-cols-3 gap-3 text-center text-xs font-mono">
        <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#ECECF1]">
          <div className="text-[10px] text-[#6E6E7A] font-sans">ĐIỂM TRUNG BÌNH</div>
          <div className="text-xl font-bold text-emerald-600 mt-1">86.2 / 100</div>
        </div>
        <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#ECECF1]">
          <div className="text-[10px] text-[#6E6E7A] font-sans">THỜI GIAN TB</div>
          <div className="text-xl font-bold text-blue-600 mt-1">28:15 phút</div>
        </div>
        <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#ECECF1]">
          <div className="text-[10px] text-[#6E6E7A] font-sans">TỔNG LƯỢT THI</div>
          <div className="text-xl font-bold text-[#0E1424] mt-1">2,840 lượt</div>
        </div>
      </div>

      {/* Histogram bars */}
      <div className="p-4 bg-[#F8FAFC] rounded-xl border border-[#ECECF1] space-y-2 text-xs">
        <div className="font-bold text-[#0E1424]">Phân bố dải điểm số:</div>
        <div className="space-y-2 font-mono text-[11px]">
          <div>
            <div className="flex justify-between mb-0.5"><span>90 - 100 điểm (Xuất sắc)</span><strong>48% (1,363 bạn)</strong></div>
            <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden"><div className="h-2 bg-emerald-500 rounded-full" style={{"width":"48%"}}></div></div>
          </div>
          <div>
            <div className="flex justify-between mb-0.5"><span>80 - 89 điểm (Giỏi / Đạt)</span><strong>34% (965 bạn)</strong></div>
            <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden"><div className="h-2 bg-emerald-400 rounded-full" style={{"width":"34%"}}></div></div>
          </div>
          <div>
            <div className="flex justify-between mb-0.5"><span>70 - 79 điểm (Khá)</span><strong>10.4% (295 bạn)</strong></div>
            <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden"><div className="h-2 bg-amber-400 rounded-full" style={{"width":"10.4%"}}></div></div>
          </div>
          <div>
            <div className="flex justify-between mb-0.5"><span>Dưới 70 điểm (Chưa đạt)</span><strong>7.6% (217 bạn)</strong></div>
            <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden"><div className="h-2 bg-rose-400 rounded-full" style={{"width":"7.6%"}}></div></div>
          </div>
        </div>
      </div>

      <div className="flex justify-end pt-2 border-t border-[#ECECF1]">
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('quizScoreDetailModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-4 py-2 rounded-lg bg-[#0E1424] text-white font-bold text-xs cursor-pointer">
          Đóng
        </button>
      </div>
    </div>
  </div>


  
{/* 9. CREATE ANNOUNCEMENT MODAL (UC-INS-09) */}

  
<div id="createAnnouncementModal" className="lms-modal hidden fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
    <div className="bg-white rounded-2xl border border-[#ECECF1] shadow-2xl w-full max-w-lg p-6 space-y-4 animate-pop-in">
      <div className="flex items-center justify-between border-b border-[#ECECF1] pb-3">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[#E5382E]">campaign</span>
          <h3 className="font-bold text-base text-[#0E1424]">Đăng Bản Tin Khóa Học Mới</h3>
        </div>
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('createAnnouncementModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-[#6E6E7A] hover:text-[#17171C] cursor-pointer">
          <span className="material-symbols-outlined text-lg">close</span>
        </button>
      </div>

      <div id="announcementErrorBox" className="hidden p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700"></div>

      <form onSubmit={(e) => { try { (new Function('event', 'e', "handlePublishAnnouncement(event)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="space-y-3.5 text-xs">
        <div>
          <label className="block font-bold text-[#17171C] mb-1">Tiêu Đề Thông Báo <span className="text-rose-500">*</span></label>
          <input type="text" id="announcementTitleInput" required="" placeholder="Ví dụ: Cập nhật tài liệu thực hành và bài giảng mới Chương 3" className="w-full px-3 py-2 rounded-lg border border-[#ECECF1] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E]" />
        </div>

        <div>
          <label className="block font-bold text-[#17171C] mb-1">Nội Dung Bản Tin <span className="text-rose-500">*</span></label>
          <textarea id="announcementContentInput" rows="4" required="" placeholder="Nhập chi tiết nội dung thông báo gửi đến học viên..." className="w-full px-3 py-2 rounded-lg border border-[#ECECF1] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E]"></textarea>
        </div>

        <div className="space-y-2 p-3 bg-[#F8FAFC] rounded-xl border border-[#ECECF1]">
          <label className="flex items-center gap-2 cursor-pointer font-medium">
            <input type="checkbox" id="chkSendInApp" checked="" className="rounded text-[#E5382E] focus:ring-[#E5382E]" />
            <span>Phát thông báo trong ứng dụng cho toàn bộ 14,820 học viên</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer font-medium">
            <input type="checkbox" id="chkSendEmail" checked="" className="rounded text-[#E5382E] focus:ring-[#E5382E]" />
            <span>Gửi email tổng hợp tới học viên bật tùy chọn nhận tin</span>
          </label>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#ECECF1]">
          <button type="button" onClick={(e) => { try { (new Function('event', 'e', "closeModal('createAnnouncementModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-4 py-2 rounded-lg border border-[#ECECF1] text-xs font-semibold text-[#6E6E7A] hover:bg-slate-50 cursor-pointer">
            Hủy
          </button>
          <button type="submit" className="tactile-btn px-4 py-2 rounded-lg bg-[#E5382E] text-white font-bold text-xs shadow-xs hover:bg-[#CC2E25] cursor-pointer">
            Phát Đi Thông Báo
          </button>
        </div>
      </form>
    </div>
  </div>


  
{/* 10. REUSABLE CONFIRMATION MODAL */}

  
<div id="generalConfirmModal" className="lms-modal hidden fixed inset-0 z-[110] modal-backdrop flex items-center justify-center p-4">
    <div className="bg-white rounded-2xl border border-[#ECECF1] shadow-2xl w-full max-w-sm p-6 space-y-4 animate-pop-in text-center">
      <div className="w-12 h-12 rounded-full bg-rose-50 text-[#E5382E] flex items-center justify-center mx-auto" id="confirmModalIcon">
        <span className="material-symbols-outlined text-2xl">warning</span>
      </div>
      <div className="space-y-1">
        <h3 className="text-base font-bold text-[#0E1424]" id="confirmModalTitle">Xác Nhận Thao Tác</h3>
        <p className="text-xs text-[#6E6E7A] leading-relaxed" id="confirmModalMessage">
          Bạn có chắc chắn muốn thực hiện thao tác này không?
        </p>
      </div>
      <div className="flex items-center justify-center gap-2 pt-2">
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('generalConfirmModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn flex-1 py-2 rounded-lg border border-[#ECECF1] text-xs font-semibold text-[#6E6E7A] hover:bg-slate-50 cursor-pointer">
          Hủy Bỏ
        </button>
        <button id="btnConfirmModalAction" onClick={(e) => { try { (new Function('event', 'e', "executePendingConfirmAction()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn flex-1 py-2 rounded-lg bg-[#E5382E] text-white font-bold text-xs shadow-xs hover:bg-[#CC2E25] cursor-pointer">
          Đồng Ý
        </button>
      </div>
    </div>
  </div>


  
{/* ================= FLOATING QUICK TEST BAR (ALL USE CASE BRANCHES) ================= */}

  
<aside aria-label="Khay kiểm thử nhanh" className="fixed bottom-4 left-4 z-40 bg-white/95 backdrop-blur-md border border-[#ECECF1] rounded-2xl shadow-xl p-2.5 max-w-sm w-full hidden sm:block text-xs">
    <div className="flex items-center justify-between pb-1.5 border-b border-slate-100 mb-1.5">
      <span className="font-bold text-[#0E1424] flex items-center gap-1.5 text-[11px]">
        <span className="material-symbols-outlined text-sm text-[#E5382E]">science</span>
        <span>Khay Kiểm Thử Nghiệp Vụ Giảng Viên:</span>
      </span>
      <button onClick={(e) => { try { (new Function('event', 'e', "this.closest('aside').style.display = 'none'")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-slate-400 hover:text-slate-700" aria-label="Đóng khay kiểm thử">
        <span className="material-symbols-outlined text-sm">close</span>
      </button>
    </div>
    <div className="grid grid-cols-2 gap-1.5 text-[10px]">
      <button onClick={(e) => { try { (new Function('event', 'e', "testScenario('emptyCourse')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="p-1.5 rounded bg-[#F8FAFC] hover:bg-slate-100 border border-slate-200 text-left font-medium">
        • Khóa mới chưa có số liệu
      </button>
      <button onClick={(e) => { try { (new Function('event', 'e', "testScenario('rejectedDraft')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="p-1.5 rounded bg-[#F8FAFC] hover:bg-slate-100 border border-slate-200 text-left font-medium">
        • Nháp bị từ chối duyệt
      </button>
      <button onClick={(e) => { try { (new Function('event', 'e', "testScenario('missingPrereq')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="p-1.5 rounded bg-[#F8FAFC] hover:bg-slate-100 border border-slate-200 text-left font-medium">
        • Nộp duyệt thiếu điều kiện
      </button>
      <button onClick={(e) => { try { (new Function('event', 'e', "testScenario('networkRollback')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="p-1.5 rounded bg-[#F8FAFC] hover:bg-slate-100 border border-slate-200 text-left font-medium">
        • Mô phỏng lỗi mạng khi xếp
      </button>
    </div>
  </aside>


  
{/* Shared Global Modals & JS Components */}

  



  
{/* ================= INSTRUCTOR STUDIO APPLICATION LOGIC ================= */}

  


  





    </div>
  );
}
