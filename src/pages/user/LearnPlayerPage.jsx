import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import '../../styles/learn-player.css';
import { useCourses, useCommunity } from '../../hooks';

export default function LearnPlayerPage() {
  const navigate = useNavigate();

  // Hook tích hợp Course Service (bài giảng VOD) và Community Service (hỏi đáp Q&A)
  const { fetchCourses } = useCourses();
  const { discussions, fetchDiscussions } = useCommunity();
  // TODO: Gọi courseService.getLessonVideo(lessonId) và communityService.getDiscussions(lessonId) khi API sẵn sàng

  useEffect(() => {
    const scriptEl = document.createElement('script');
    scriptEl.src = '/scripts/LearnPlayerPage.js';
    document.body.appendChild(scriptEl);
    return () => {
      scriptEl.remove();
    };
  }, []);

  return (
    <div className="learnplayerpage-wrapper">


  
{/* ================= TOP PLAYER NAVIGATION HEADER ================= */}

  
<header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-[#ECECF1] shadow-sm text-[#17171C]">
    <div className="wrap h-20 flex items-center justify-between gap-4">
      
      {/* Back to Course / Dashboard */}
      <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
        <a href="course-detail.html" className="tactile-btn w-11 h-11 rounded-xl border border-[#ECECF1] bg-[#F7F7F9] hover:bg-slate-100 text-[#17171C] transition-colors cursor-pointer flex items-center justify-center shrink-0" title="Trở lại trang khóa học">
          <span className="material-symbols-outlined text-2xl text-[#17171C]">arrow_back</span>
        </a>
        <div className="min-w-0">
          <div className="text-xs sm:text-sm text-[#6E6E7A] uppercase font-mono font-medium tracking-wider truncate">
            Thiết Kế Kiến Trúc Microservices Chịu Tải Cao
          </div>
          <div className="text-sm sm:text-base lg:text-lg font-extrabold text-[#0E1424] truncate flex items-center gap-2.5 mt-0.5">
            <span id="headerLessonTitle">Bài 3.2: Kiến Trúc Microservices Phân Tán Chịu Tải Cao</span>
            <span className="badge badge-red font-mono text-[10px] sm:text-xs px-2.5 py-0.5 shrink-0" id="headerLessonTypeBadge">VIDEO VOD</span>
          </div>
        </div>
      </div>

      {/* Center / Right Telemetry: Progress, Notification Bell & Role Switcher */}
      <div className="flex items-center gap-3 sm:gap-4 shrink-0">
        {/* Progress Indicator */}
        <div className="hidden md:flex items-center gap-3 text-xs sm:text-sm font-mono">
          <span className="text-[#6E6E7A]">Tiến độ khóa học:</span>
          <div className="w-32 lg:w-44 h-2.5 rounded-full bg-slate-100 border border-[#ECECF1] overflow-hidden">
            <div className="h-full bg-[#E5382E] rounded-full transition-all duration-500" id="headerProgressBar" style={{"width":"65%"}}></div>
          </div>
          <span className="text-[#E5382E] font-bold text-sm sm:text-base" id="headerProgressPercent">65%</span>
        </div>

        {/* Notification Bell (UC-COM-06) */}
        <div className="relative" id="notifCenterContainer">
          <button id="notifBellBtn" onClick={(e) => { try { (new Function('event', 'e', "toggleNotificationDropdown()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn relative w-11 h-11 rounded-xl border border-[#ECECF1] bg-[#F7F7F9] hover:bg-slate-100 text-[#17171C] transition-colors cursor-pointer flex items-center justify-center" title="Trung tâm thông báo">
            <span className="material-symbols-outlined text-2xl text-[#6E6E7A]">notifications</span>
            <span className="notif-badge-count absolute -top-1 -right-1 min-w-[20px] h-[20px] px-1 bg-[#E5382E] text-white text-[11px] font-bold rounded-full flex items-center justify-center font-mono border-2 border-white">
              3
            </span>
          </button>

          {/* Notification Dropdown Popover */}
          <div id="notifDropdown" className="hidden absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-[#ECECF1] rounded-2xl shadow-2xl p-4 z-50 text-xs animate-pop-in space-y-3 text-[#17171C]">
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
              <button onClick={(e) => { try { (new Function('event', 'e', "switchNotifTab('all')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} data-tab="all" className="notif-tab-btn px-3 py-1.5 rounded-lg text-xs font-bold bg-[#E5382E] text-white transition-colors cursor-pointer">Tất cả</button>
              <button onClick={(e) => { try { (new Function('event', 'e', "switchNotifTab('unread')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} data-tab="unread" className="notif-tab-btn px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#F8FAFC] text-[#6E6E7A] hover:text-[#17171C] transition-colors cursor-pointer border border-[#ECECF1]">Chưa đọc</button>
            </div>

            <div id="notifListContainer" className="space-y-2 max-h-72 overflow-y-auto custom-scrollbar pr-0.5"></div>

            <div className="pt-2 border-t border-[#ECECF1]">
              <button onClick={(e) => { try { (new Function('event', 'e', "openAllNotificationsModal()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn w-full py-2.5 px-3 rounded-xl bg-[#F7F7F9] hover:bg-[#FDECEB] text-[#17171C] hover:text-[#E5382E] font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 border border-[#ECECF1] hover:border-[#FBD8D6] cursor-pointer">
                <span>Xem chi tiết</span>
                <span className="material-symbols-outlined text-base">arrow_forward</span>
              </button>
            </div>
          </div>
        </div>

        {/* Role Switcher */}
        <div className="relative" id="roleSwitcherContainer">
          <button id="roleSwitcherBtn" onClick={(e) => { try { (new Function('event', 'e', "toggleRoleDropdown()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold rounded-xl border border-[#ECECF1] bg-[#F7F7F9] hover:bg-slate-100 text-[#17171C] transition-colors cursor-pointer">
            <span className="material-symbols-outlined text-base text-[#E5382E]">manage_accounts</span>
            <span className="hidden sm:inline">Học viên</span>
            <span className="material-symbols-outlined text-xs text-[#6E6E7A]">expand_more</span>
          </button>
          <div id="roleSwitcherMenu" className="hidden absolute right-0 mt-1.5 w-64 bg-white border border-[#ECECF1] rounded-2xl shadow-xl p-2 z-50 text-xs text-[#17171C]">
            <div className="px-2.5 py-1 text-[10px] text-[#6E6E7A] uppercase tracking-wider border-b border-slate-100 mb-1 font-bold">
              Chuyển đổi phân hệ làm việc
            </div>
            <a href="index.html" className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-[#F7F7F9] transition-colors mb-1">
              <span className="material-symbols-outlined text-sm text-[#6E6E7A]">person_outline</span>
              <span>Khách vãng lai &amp; Khám phá</span>
            </a>
            <a href="instructor-studio.html" className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-[#F7F7F9] transition-colors mb-1">
              <span className="material-symbols-outlined text-sm text-indigo-600">draw</span>
              <span>Studio Giảng viên</span>
            </a>
            <a href="admin-console.html" className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-[#F7F7F9] transition-colors">
              <span className="material-symbols-outlined text-sm text-amber-600">admin_panel_settings</span>
              <span>Trung tâm Quản trị viên</span>
            </a>
          </div>
        </div>

        <a href="student-dashboard.html" className="tactile-btn px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs sm:text-sm shadow-md transition-all">
          Rời Studio
        </a>
      </div>
    </div>
  </header>


  
{/* ================= SCENARIO SIMULATOR TOOLBAR (UC-STU-02..05 & 10) ================= */}

  
<div className="bg-[#F6F8FB] border-b border-[#ECECF1] py-3.5 sm:py-4 text-sm text-[#6E6E7A]">
    <div className="wrap flex flex-col md:flex-row md:items-center justify-between gap-3.5">
      <div className="flex items-center gap-2.5">
        <span className="material-symbols-outlined text-lg sm:text-xl text-[#E5382E]">tune</span>
        <span className="font-bold text-[#0E1424] text-sm sm:text-base">Kiểm thử kịch bản học tập:</span>
      </div>

      <div className="flex items-center gap-2.5 text-xs sm:text-sm flex-wrap">
        {/* Switch Video vs Reading Mode (UC-STU-02) */}
        <button id="btnSwitchLessonMode" onClick={(e) => { try { (new Function('event', 'e', "toggleLessonMode()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-[#17171C] border border-[#ECECF1] font-semibold flex items-center gap-2 cursor-pointer transition-colors text-xs sm:text-sm shadow-2xs">
          <span className="material-symbols-outlined text-base text-[#6E6E7A]" id="lessonModeIcon">article</span>
          <span id="lessonModeText">Chuyển sang Bài Đọc (Reading)</span>
        </button>

        {/* Toggle Sequential vs Flexible Lock Mode (UC-STU-04) */}
        <button id="btnToggleSequential" onClick={(e) => { try { (new Function('event', 'e', "toggleCurriculumLockMode()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-[#17171C] border border-[#ECECF1] font-semibold flex items-center gap-2 cursor-pointer transition-colors text-xs sm:text-sm shadow-2xs">
          <span className="material-symbols-outlined text-base text-[#6E6E7A]">lock</span>
          <span id="lockModeText">Chế độ: Học Tuần Tự (Sequential)</span>
        </button>

        <span className="text-slate-300 hidden sm:inline">|</span>

        {/* Trigger 90% video completed & auto-next 5s (UC-STU-02 Luồng 6, 7 & TH4) */}
        <button onClick={(e) => { try { (new Function('event', 'e', "simulateReach90Percent()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 font-semibold flex items-center gap-1.5 cursor-pointer transition-colors text-xs sm:text-sm" title="Mô phỏng đạt 90% thời lượng xem">
          <span className="material-symbols-outlined text-lg">check_circle</span>
          <span>Đạt ≥ 90% (Auto-next 5s)</span>
        </button>

        {/* Trigger 2-device conflict (UC-STU-03 TH3) */}
        <button onClick={(e) => { try { (new Function('event', 'e', "triggerStreamConflict()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-3 py-1.5 rounded-xl bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200 font-semibold flex items-center gap-1.5 cursor-pointer transition-colors text-xs sm:text-sm" title="Mô phỏng tài khoản phát trên thiết bị khác">
          <span className="material-symbols-outlined text-lg">devices</span>
          <span>Phát 2 thiết bị</span>
        </button>

        {/* Trigger 100% Course Completed (UC-STU-10) */}
        <button onClick={(e) => { try { (new Function('event', 'e', "triggerCourseCompleted()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 font-semibold flex items-center gap-1.5 cursor-pointer transition-colors text-xs sm:text-sm" title="Mô phỏng hoàn thành 100% khóa học và nhận bằng">
          <span className="material-symbols-outlined text-lg">workspace_premium</span>
          <span>Hoàn Thành 100%</span>
        </button>
      </div>
    </div>
  </div>


  
{/* ================= RESUME PLAYBACK BANNER (UC-STU-02 & UC-STU-03 Luồng chính bước 3) ================= */}

  
<div id="resumePlaybackBanner" className="bg-blue-50 text-blue-950 border-b border-blue-200 py-3.5 sm:py-4 text-sm sm:text-base transition-all">
    <div className="wrap flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
      <div className="flex items-center gap-3">
        <span className="material-symbols-outlined text-xl sm:text-2xl text-blue-600">history</span>
        <span className="font-medium text-blue-900">Hệ thống đồng bộ: Bạn đã xem đến mốc <strong className="font-mono text-[#E5382E] font-bold text-base sm:text-lg">07:12</strong> trong lần học gần nhất.</span>
      </div>
      <div className="flex items-center gap-3 shrink-0">
        <button onClick={(e) => { try { (new Function('event', 'e', "seekTo(432); dismissResumeBanner()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-5 py-2.5 rounded-xl bg-[#E5382E] text-white font-bold text-sm hover:bg-[#CC2E25] cursor-pointer shadow-sm">
          ▶ Tiếp tục từ 07:12
        </button>
        <button onClick={(e) => { try { (new Function('event', 'e', "seekTo(0); dismissResumeBanner()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-100 text-blue-900 text-sm font-semibold cursor-pointer transition-colors border border-blue-200">
          Xem lại từ đầu
        </button>
      </div>
    </div>
  </div>


  
{/* ================= PLAYER MAIN WORKSPACE ================= */}

  
<main className="flex-1 wrap py-8 lg:py-10 flex flex-col lg:flex-row gap-8 lg:gap-10 items-start">
    
    {/* Left Area: Player Canvas & Interactive Tabs (8 Cols) */}
    <div className="w-full lg:w-8/12 xl:w-8/12 space-y-7 min-w-0">
      
      {/* VIEWPORT CONTAINER: VIDEO VOD OR READING GUIDE */}
      <div id="playerViewportArea" className="w-full">
        {/* MODE A: VIDEO PLAYER VIEWPORT CONTAINER (UC-STU-02 & UC-STU-03) */}
        <div id="videoViewportContainer" className="relative aspect-video rounded-2xl lg:rounded-3xl overflow-hidden bg-[#0A0E17] shadow-2xl border border-slate-800 group">
          
          {/* Backdrop Image Poster for Microservices Architecture */}
          <img src="https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/Microservice.png" alt="Kiến Trúc Microservices Chịu Tải Cao" className="absolute inset-0 w-full h-full object-cover opacity-35 filter brightness-75 group-hover:scale-105 transition-transform duration-700 select-none pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0A0E17] via-[#0A0E17]/60 to-transparent"></div>

          {/* Video Stream Canvas Simulator */}
          <div className="absolute inset-0 flex items-center justify-center p-6 text-center select-none">
            <div className="space-y-4">
              <div onClick={(e) => { try { (new Function('event', 'e', "togglePlay()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="w-24 h-24 rounded-3xl bg-white/15 hover:bg-[#E5382E] text-white flex items-center justify-center mx-auto border-2 border-white/25 shadow-2xl backdrop-blur-md cursor-pointer transition-all transform hover:scale-110">
                <span className="material-symbols-outlined text-5xl" style={{"fontVariationSettings":"'FILL' 1"}}>play_arrow</span>
              </div>
              <div className="text-white text-lg sm:text-xl lg:text-2xl font-black font-mono tracking-wider drop-shadow-md">
                MICROSERVICES CORE ARCHITECTURE • 1080p 60FPS
              </div>
              <div className="text-xs sm:text-sm text-slate-300 font-mono flex items-center justify-center gap-3">
                <span className="badge badge-red font-mono font-bold text-xs px-2.5 py-1">HLS STREAM</span>
                <span>Phiên mã hóa: HLS_4500K_ENC_AES128 • Buffer: 12.4s</span>
              </div>
            </div>
          </div>

          {/* Video Error State Overlay (UC-STU-02 TH6) */}
          <div id="videoErrorOverlay" className="hidden absolute inset-0 bg-black/90 flex items-center justify-center p-6 text-center z-20">
            <div className="space-y-4 max-w-md">
              <span className="material-symbols-outlined text-5xl text-rose-500">wifi_off</span>
              <div className="text-white font-bold text-lg sm:text-xl">Sự cố đường truyền video (Timeout)</div>
              <p className="text-sm text-slate-300 leading-relaxed">Trình phát không thể kết nối tới máy chủ phân phối nội dung video. Vui lòng thử tải lại.</p>
              <button onClick={(e) => { try { (new Function('event', 'e', "retryVideoLoad()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-6 py-3 rounded-xl bg-[#E5382E] text-white font-bold text-sm shadow-md cursor-pointer">
                Tải Lại Video Ngay
              </button>
            </div>
          </div>

          {/* Video Controls Bar */}
          <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/95 via-black/70 to-transparent p-5 sm:p-7 space-y-3.5 z-10">
            {/* Scrubber Track */}
            <div className="relative w-full h-2.5 hover:h-3.5 bg-white/30 rounded-full cursor-pointer overflow-hidden group/bar transition-all" onClick={(e) => { try { (new Function('event', 'e', "seekVideo(event)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }}>
              <div id="videoProgress" className="h-full bg-[#E5382E] rounded-full transition-all duration-200" style={{"width":"25%"}}></div>
            </div>

            {/* Action HUD */}
            <div className="flex items-center justify-between text-white text-sm sm:text-base">
              <div className="flex items-center gap-3.5 sm:gap-5">
                <button onClick={(e) => { try { (new Function('event', 'e', "togglePlay()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="p-1 hover:text-[#E5382E] transition-colors cursor-pointer" title="Phát / Dừng">
                  <span id="playIcon" className="material-symbols-outlined text-3xl sm:text-4xl">pause</span>
                </button>
                <div className="font-mono text-xs sm:text-sm text-slate-300">
                  <span id="currentTime" className="text-white font-bold text-sm sm:text-base">07:12</span> / 28:45
                </div>
              </div>

              <div className="flex items-center gap-3 sm:gap-4">
                <button onClick={(e) => { try { (new Function('event', 'e', "changeSpeed()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="font-mono px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs sm:text-sm font-bold cursor-pointer transition-colors">
                  <span id="speedLabel">1.0x</span>
                </button>
                <button onClick={(e) => { try { (new Function('event', 'e', "addTimestampNote()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-4 py-2 rounded-xl bg-[#E5382E] hover:bg-[#CC2E25] text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer shadow-sm transition-colors">
                  <span className="material-symbols-outlined text-base">bookmark_add</span>
                  <span id="bookmarkHudLabel">Ghi chú mốc 07:12</span>
                </button>
                <button onClick={(e) => { try { (new Function('event', 'e', "showToast('Toàn màn hình', 'Đã chuyển đổi sang chế độ toàn màn hình', 'info')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="p-1 hover:text-[#E5382E] transition-colors cursor-pointer" title="Toàn màn hình">
                  <span className="material-symbols-outlined text-2xl sm:text-3xl">fullscreen</span>
                </button>
              </div>
            </div>
          </div>

        </div>

        {/* MODE B: TECHNICAL READING GUIDE VIEW (UC-STU-02 Reading Mode) */}
        <div id="readingViewportContainer" className="hidden bg-white rounded-2xl lg:rounded-3xl border border-[#ECECF1] p-6 sm:p-8 shadow-xs space-y-6 animate-pop-in">
          <div className="flex items-center justify-between pb-3 border-b border-[#ECECF1] flex-wrap gap-3 min-h-[42px]">
            <div className="flex items-center gap-2.5 text-blue-600">
              <span className="material-symbols-outlined text-2xl sm:text-3xl">article</span>
              <span className="badge badge-blue font-mono text-xs font-bold px-3 py-1.5">TÀI LIỆU HƯỚNG DẪN KỸ THUẬT</span>
            </div>
            <span className="text-xs sm:text-sm text-[#6E6E7A] font-mono">Thời gian đọc dự kiến: 20 phút</span>
          </div>

          <div className="prose max-w-none text-base sm:text-lg text-[#3F3F49] space-y-5 leading-relaxed">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#0E1424]">Kiến Trúc Microservices: Phân Rã Dịch Vụ &amp; Quản Trị Hệ Thống Phân Tán Quy Mô Lớn</h2>
            <p>
              Khi chuyển đổi hệ sinh thái từ nguyên khối (Monolithic) sang kiến trúc <strong>Microservices</strong>, mục tiêu tối thượng là tối ưu hóa tốc độ phân phối tính năng độc lập giữa các kỹ sư sản phẩm, đồng thời giới hạn bán kính chịu ảnh hưởng (Blast Radius) khi một dịch vụ gặp sự cố.
            </p>

            <h3 className="text-xl sm:text-2xl font-bold text-[#0E1424] pt-2">1. Nguyên tắc Database-per-Service &amp; Bounded Context</h3>
            <p>
              Mỗi Microservice sở hữu hoàn toàn schema và dữ liệu riêng biệt. Tuyệt đối không cho phép các service truy vấn chéo trực tiếp vào cơ sở dữ liệu của nhau qua SQL JOIN. Mọi luồng tương tác phải thông qua Contract công khai (gRPC / REST API hoặc Event Stream).
            </p>
            
            <div className="p-6 bg-[#0E1424] text-slate-200 rounded-2xl font-mono text-xs sm:text-sm overflow-x-auto space-y-2 leading-normal shadow-inner">
              <div className="text-slate-400">// Giao tiếp Inter-Service qua Spring Cloud OpenFeign với Circuit Breaker Fallback</div>
              <div><span className="text-purple-400">@FeignClient</span>(name = <span className="text-amber-300">"inventory-service"</span>, fallback = <span className="text-emerald-400">InventoryFallback.class</span>)</div>
              <div><span className="text-purple-400">public interface</span> <span className="text-emerald-400">InventoryClient</span> &#123;</div>
              <div className="pl-4"><span className="text-purple-400">@GetMapping</span>(<span className="text-amber-300">"/api/v1/stock/&#123;courseId&#125;"</span>)</div>
              <div className="pl-4"><span className="text-blue-400">StockAvailabilityDto</span> <span className="text-blue-400">checkStockAvailability</span>(<span className="text-purple-400">@PathVariable</span>(<span className="text-amber-300">"courseId"</span>) <span className="text-blue-400">UUID</span> courseId);</div>
              <div>&#125;</div>
            </div>

            <h3 className="text-xl sm:text-2xl font-bold text-[#0E1424] pt-2">2. Event-Driven Messaging với Apache Kafka &amp; Outbox Pattern</h3>
            <p>
              Để duy trì tính nhất quán cuối cùng (Eventual Consistency) mà không làm nghẽn luồng xử lý chính, Microservices sử dụng <strong>Transactional Outbox Pattern</strong>: ghi nhận trạng thái nghiệp vụ và message sự kiện vào cùng một Local Database Transaction, sau đó Message Relay sẽ publish sự kiện lên Kafka Broker một cách tin cậy và đảm bảo không thất thoát dữ liệu.
            </p>
          </div>

          <div className="pt-6 border-t border-[#ECECF1] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <span className="text-sm sm:text-base text-emerald-700 font-semibold flex items-center gap-2">
              <span className="material-symbols-outlined text-xl">auto_stories</span>
              <span>Đọc hết bài viết để tự động ghi nhận hoàn thành bài học (BR-PROGRESS-01)</span>
            </span>
            <button onClick={(e) => { try { (new Function('event', 'e', "markReadingCompleted()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-6 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm sm:text-base shadow-sm flex items-center justify-center gap-2 cursor-pointer">
              <span className="material-symbols-outlined text-lg">check_circle</span>
              <span>Đánh Dấu Đã Đọc Xong</span>
            </button>
          </div>
        </div>
      </div>

      {/* Sync Status & Breadcrumb (UC-STU-03) */}
      <div className="flex items-center justify-between text-sm sm:text-base text-[#6E6E7A] bg-white rounded-2xl border border-[#ECECF1] p-5 sm:p-6 shadow-xs">
        <div className="flex items-center gap-3">
          <span className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse shrink-0"></span>
          <span className="font-bold text-[#17171C]">Tự động đồng bộ tiến độ thời gian thực (Heartbeat: 5s)</span>
        </div>
        <div className="font-mono text-sm sm:text-base text-slate-500 font-medium" id="redisSyncLabel">Đã lưu mốc 07:12:00 lên Redis Cache</div>
      </div>

      {/* Interactive Tabs: Overview, Q&A, Notes, Attachments */}
      <div className="bg-white rounded-2xl lg:rounded-3xl border border-[#ECECF1] overflow-hidden shadow-xs">
        <div className="flex border-b border-[#ECECF1] px-4 sm:px-8 bg-[#F8FAFC] overflow-x-auto">
          <button onClick={(e) => { try { (new Function('event', 'e', "switchPlayerTab('overview')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} id="tabBtnOverview" className="py-4 px-5 sm:px-7 font-bold text-sm sm:text-base border-b-2 border-[#E5382E] text-[#E5382E] flex items-center gap-2.5 shrink-0 cursor-pointer transition-colors">
            <span className="material-symbols-outlined text-lg sm:text-xl">description</span>
            <span>Tổng Quan Bài Học</span>
          </button>
          <button onClick={(e) => { try { (new Function('event', 'e', "switchPlayerTab('qa')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} id="tabBtnQa" className="py-4 px-5 sm:px-7 font-semibold text-sm sm:text-base text-[#6E6E7A] hover:text-[#17171C] flex items-center gap-2.5 shrink-0 cursor-pointer transition-colors">
            <span className="material-symbols-outlined text-lg sm:text-xl">question_answer</span>
            <span>Hỏi Đáp • Q&amp;A (<span id="qaTabCount">3</span>)</span>
          </button>
          <button onClick={(e) => { try { (new Function('event', 'e', "switchPlayerTab('notes')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} id="tabBtnNotes" className="py-4 px-5 sm:px-7 font-semibold text-sm sm:text-base text-[#6E6E7A] hover:text-[#17171C] flex items-center gap-2.5 shrink-0 cursor-pointer transition-colors">
            <span className="material-symbols-outlined text-lg sm:text-xl">edit_note</span>
            <span>Ghi Chú Của Bạn (<span id="notesCount">1</span>)</span>
          </button>
          <button onClick={(e) => { try { (new Function('event', 'e', "switchPlayerTab('attachments')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} id="tabBtnAttachments" className="py-4 px-5 sm:px-7 font-semibold text-sm sm:text-base text-[#6E6E7A] hover:text-[#17171C] flex items-center gap-2.5 shrink-0 cursor-pointer transition-colors">
            <span className="material-symbols-outlined text-lg sm:text-xl">attach_file</span>
            <span>Tài Liệu Đính Kèm (3)</span>
          </button>
        </div>

        {/* Pane 1: Overview */}
        <div id="playerPaneOverview" className="p-7 sm:p-10 space-y-6 text-base sm:text-lg text-[#3F3F49] leading-relaxed">
          <h3 className="font-extrabold text-xl sm:text-2xl text-[#0E1424]">Nội Dung Bài 3.2: Kiến Trúc Microservices Phân Tán Chịu Tải Cao</h3>
          <p>
            Trong bài học này, TS. Nguyễn Hoàng Nam phân tích chi tiết các nguyên tắc thiết kế và vận hành hệ thống Microservices hiện đại ở quy mô lớn:
          </p>
          <ul className="list-disc list-inside space-y-3 pl-2 text-sm sm:text-base">
            <li><strong>Phân Rã Bounded Context:</strong> Xác định ranh giới miền nghiệp vụ theo chuẩn DDD, tách biệt cơ sở dữ liệu theo nguyên tắc Database-per-Service nhằm loại bỏ hoàn toàn các phụ thuộc cứng (tight coupling).</li>
            <li><strong>Giao Tiếp Đồng Bộ &amp; Bất Đồng Bộ:</strong> Mô hình hóa các truy vấn phản hồi nhanh bằng gRPC / REST API, kết hợp hạ tầng Event-Driven Messaging với Apache Kafka cho các luồng nghiệp vụ phi tập trung.</li>
            <li><strong>Khả Năng Chống Chịu Lỗi (Fault Tolerance):</strong> Thiết lập Circuit Breaker với Resilience4j, cơ chế Retry có Exponential Backoff, Rate Limiting tại API Gateway và Distributed Tracing với OpenTelemetry.</li>
          </ul>
        </div>

        {/* Pane 2: In-lesson Q&A (UC-STU-05) */}
        <div id="playerPaneQa" className="hidden p-7 sm:p-10 space-y-6 text-sm sm:text-base">
          
          {/* Ask Question Form */}
          <form onSubmit={(e) => { try { (new Function('event', 'e', "handleAskQuestion(event)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="space-y-4 p-6 sm:p-7 bg-[#F8FAFC] rounded-2xl border border-[#ECECF1]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <label className="font-extrabold text-base sm:text-lg text-[#17171C]">Đặt câu hỏi cho giảng viên tại bài học này</label>
              {/* Insert Video Timestamp Button (UC-STU-05 TH3) */}
              <button type="button" onClick={(e) => { try { (new Function('event', 'e', "insertCurrentTimestampIntoForm()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-xs sm:text-sm font-mono font-bold text-[#E5382E] hover:underline flex items-center gap-1.5 cursor-pointer">
                <span className="material-symbols-outlined text-base">schedule</span>
                <span>Chèn mốc video hiện tại (<span id="insertTimestampBadge">07:12</span>)</span>
              </button>
            </div>
            
            <input type="text" id="questionTitleInput" required="" placeholder="Tiêu đề câu hỏi vắn tắt..." className="w-full px-5 py-3 sm:py-3.5 rounded-xl border border-[#ECECF1] text-sm sm:text-base bg-white focus:outline-none focus:border-[#E5382E] focus:ring-2 focus:ring-brand-50" />

            <div className="flex flex-col sm:flex-row gap-3">
              <textarea id="questionBodyInput" required="" rows="2" placeholder="Mô tả chi tiết thắc mắc kỹ thuật của bạn..." className="flex-1 px-5 py-3 sm:py-3.5 rounded-xl border border-[#ECECF1] text-sm sm:text-base bg-white focus:outline-none focus:border-[#E5382E] focus:ring-2 focus:ring-brand-50"></textarea>
              <button type="submit" className="tactile-btn px-7 py-3.5 rounded-xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-sm sm:text-base shadow-md shrink-0 cursor-pointer">
                Gửi Câu Hỏi
              </button>
            </div>
          </form>

          {/* Search & Filter Bar (UX-FIRST) */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 pt-2">
            <div className="relative flex-1">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-[#6E6E7A] text-xl">search</span>
              <input type="text" id="qaSearchInput" onInput={(e) => { try { (new Function('event', 'e', "renderQaThreads()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} placeholder="Tìm kiếm thắc mắc tương tự..." className="w-full pl-11 pr-4 py-3 bg-[#F8FAFC] border border-[#ECECF1] rounded-xl text-sm sm:text-base text-[#0E1424] focus:bg-white focus:outline-none focus:border-[#E5382E]" />
            </div>

            {/* Filter Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0" id="qaFilterPills">
              <button onClick={(e) => { try { (new Function('event', 'e', "setQaFilter('all')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} data-filter="all" className="qa-filter-pill px-4 py-2 rounded-xl font-bold text-xs sm:text-sm bg-[#E5382E] text-white cursor-pointer transition-all">Tất cả</button>
              <button onClick={(e) => { try { (new Function('event', 'e', "setQaFilter('resolved')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} data-filter="resolved" className="qa-filter-pill px-4 py-2 rounded-xl font-semibold text-xs sm:text-sm bg-[#F8FAFC] text-[#6E6E7A] border border-[#ECECF1] hover:text-[#17171C] cursor-pointer transition-all">Đã giải quyết</button>
              <button onClick={(e) => { try { (new Function('event', 'e', "setQaFilter('mine')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} data-filter="mine" className="qa-filter-pill px-4 py-2 rounded-xl font-semibold text-xs sm:text-sm bg-[#F8FAFC] text-[#6E6E7A] border border-[#ECECF1] hover:text-[#17171C] cursor-pointer transition-all">Câu hỏi của tôi</button>
            </div>
          </div>

          {/* Q&A Threads List Container */}
          <div id="qaThreadsContainer" className="space-y-4 pt-2">
            {/* Rendered via JS */}
          </div>

        </div>

        {/* Pane 3: Personal Notes (UC-STU-05) */}
        <div id="playerPaneNotes" className="hidden p-7 sm:p-10 space-y-6 text-sm sm:text-base">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="font-extrabold text-base sm:text-lg text-[#0E1424]">Danh sách ghi chú cá nhân có gắn mốc video</span>
            <button onClick={(e) => { try { (new Function('event', 'e', "addTimestampNote()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-[#E5382E] font-bold text-sm sm:text-base hover:underline flex items-center gap-1.5 cursor-pointer">
              <span className="material-symbols-outlined text-lg">add</span>
              <span>Thêm ghi chú tại thời điểm hiện tại</span>
            </button>
          </div>

          <div id="notesContainer" className="space-y-3.5">
            <div className="p-5 sm:p-6 bg-[#F8FAFC] rounded-2xl border border-[#ECECF1] flex items-start justify-between gap-4 text-sm sm:text-base">
              <div className="space-y-2">
                <button onClick={(e) => { try { (new Function('event', 'e', "seekTo(255)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="badge badge-red font-mono text-xs sm:text-sm cursor-pointer px-3 py-1 font-bold">
                  <span className="material-symbols-outlined text-xs sm:text-sm">play_arrow</span> 04:15
                </button>
                <div className="text-[#17171C] font-semibold text-sm sm:text-base leading-relaxed">Nhớ xem lại sơ đồ phân rã Database-per-Service và cơ chế chống thất thoát message qua Transactional Outbox Pattern trong Microservices.</div>
              </div>
              <button onClick={(e) => { try { (new Function('event', 'e', "this.parentElement.remove()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-[#A6A6B0] hover:text-rose-600 p-1.5 cursor-pointer" title="Xóa ghi chú">
                <span className="material-symbols-outlined text-lg sm:text-xl">delete</span>
              </button>
            </div>
          </div>
        </div>

        {/* Pane 4: Course Attachments (FR-COURSE-05 & FR-COURSE-14) */}
        <div id="playerPaneAttachments" className="hidden p-7 sm:p-10 space-y-5 text-sm sm:text-base">
          <div className="font-extrabold text-base sm:text-lg text-[#0E1424] mb-3">Tài liệu học tập đính kèm có thể tải về:</div>
          
          <div className="space-y-3.5">
            <div className="p-5 sm:p-6 rounded-2xl border border-[#ECECF1] bg-[#F8FAFC] flex items-center justify-between hover:border-[#E5382E]/30 transition-all gap-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-rose-50 text-[#E5382E] flex items-center justify-center font-bold shrink-0">
                  <span className="material-symbols-outlined text-3xl">picture_as_pdf</span>
                </div>
                <div>
                  <div className="font-extrabold text-sm sm:text-base text-[#0E1424]">Slide_Bai3.2_Kien_Truc_Microservices_Chiu_Tai_Cao.pdf</div>
                  <div className="text-[#6E6E7A] text-xs sm:text-sm font-mono mt-0.5">16.8 MB • Bài giảng chính thức TS. Nguyễn Hoàng Nam</div>
                </div>
              </div>
              <button onClick={(e) => { try { (new Function('event', 'e', "showToast('Tải tài liệu', 'Đang tải Slide_Bai3.2_Kien_Truc_Microservices_Chiu_Tai_Cao.pdf...', 'success')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-5 py-2.5 sm:py-3 rounded-xl border border-[#ECECF1] bg-white hover:bg-slate-50 font-bold text-xs sm:text-sm text-[#17171C] flex items-center gap-2 cursor-pointer shrink-0 shadow-xs">
                <span className="material-symbols-outlined text-base">download</span>
                <span>Tải Về</span>
              </button>
            </div>

            <div className="p-5 sm:p-6 rounded-2xl border border-[#ECECF1] bg-[#F8FAFC] flex items-center justify-between hover:border-[#E5382E]/30 transition-all gap-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold shrink-0">
                  <span className="material-symbols-outlined text-3xl">folder_zip</span>
                </div>
                <div>
                  <div className="font-extrabold text-sm sm:text-base text-[#0E1424]">Docker_Compose_Microservices_Kafka_Cluster_Lab.zip</div>
                  <div className="text-[#6E6E7A] text-xs sm:text-sm font-mono mt-0.5">6.2 MB • Kho mã nguồn bài thực hành Spring Boot &amp; Kafka Cluster</div>
                </div>
              </div>
              <button onClick={(e) => { try { (new Function('event', 'e', "showToast('Tải tài liệu', 'Đang tải Docker_Compose_Microservices_Kafka_Cluster_Lab.zip...', 'success')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-5 py-2.5 sm:py-3 rounded-xl border border-[#ECECF1] bg-white hover:bg-slate-50 font-bold text-xs sm:text-sm text-[#17171C] flex items-center gap-2 cursor-pointer shrink-0 shadow-xs">
                <span className="material-symbols-outlined text-base">download</span>
                <span>Tải Về</span>
              </button>
            </div>

            <div className="p-5 sm:p-6 rounded-2xl border border-[#ECECF1] bg-[#F8FAFC] flex items-center justify-between hover:border-[#E5382E]/30 transition-all gap-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold shrink-0">
                  <span className="material-symbols-outlined text-3xl">description</span>
                </div>
                <div>
                  <div className="font-extrabold text-sm sm:text-base text-[#0E1424]">CheatSheet_Microservices_Design_Patterns.pdf</div>
                  <div className="text-[#6E6E7A] text-xs sm:text-sm font-mono mt-0.5">1.1 MB • Sơ đồ tóm tắt quy trình thiết kế Bounded Context</div>
                </div>
              </div>
              <button onClick={(e) => { try { (new Function('event', 'e', "showToast('Tải tài liệu', 'Đang tải CheatSheet_Microservices_Design_Patterns.pdf...', 'success')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-5 py-2.5 sm:py-3 rounded-xl border border-[#ECECF1] bg-white hover:bg-slate-50 font-bold text-xs sm:text-sm text-[#17171C] flex items-center gap-2 cursor-pointer shrink-0 shadow-xs">
                <span className="material-symbols-outlined text-base">download</span>
                <span>Tải Về</span>
              </button>
            </div>
          </div>
        </div>

      </div>

    </div>

    {/* Right Area: Curriculum Tree & Sequential Progression (UC-STU-04) (4 Cols) */}
    <div className="w-full lg:w-4/12 xl:w-4/12 space-y-6 shrink-0 lg:sticky lg:top-24 lg:self-start">
      <div className="bg-white rounded-2xl lg:rounded-3xl border border-[#ECECF1] p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex items-center justify-between pb-3 border-b border-[#ECECF1] min-h-[42px]">
          <h3 className="font-extrabold text-base sm:text-lg text-[#0E1424]">Đề Cương Bài Giảng</h3>
          <span className="badge badge-navy font-mono text-[10px] sm:text-xs font-bold px-2.5 py-1" id="sidebarModeBadge">MỞ KHÓA TUẦN TỰ</span>
        </div>

        <div className="space-y-4 text-sm max-h-[calc(100vh-14rem)] overflow-y-auto custom-scrollbar pr-1" id="curriculumModulesContainer">
          
          {/* Module 1: Completed */}
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/30 p-4.5 sm:p-5 space-y-3">
            <div className="font-extrabold text-base sm:text-lg text-emerald-900 flex items-center justify-between">
              <span>Module 1: Phân Rã Domain DDD</span>
              <span className="text-emerald-600 text-xs sm:text-sm font-mono font-bold">100%</span>
            </div>
            <div className="space-y-2 text-[#3F3F49] pl-3.5 border-l-2 border-emerald-400 font-medium">
              <div onClick={(e) => { try { (new Function('event', 'e', "selectLesson('1.1 Bounded Contexts', 'video')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="flex items-center justify-between gap-2 py-1.5 hover:text-[#0E1424] cursor-pointer transition-colors text-xs sm:text-sm">
                <span className="flex items-center gap-2 min-w-0 truncate"><span className="material-symbols-outlined text-emerald-600 text-base shrink-0">check_circle</span> <span className="truncate">1.1 Bounded Contexts</span></span>
                <span className="font-mono text-xs text-slate-500 shrink-0 whitespace-nowrap">15:00</span>
              </div>
              <div onClick={(e) => { try { (new Function('event', 'e', "selectLesson('1.2 Aggregate Roots', 'video')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="flex items-center justify-between gap-2 py-1.5 hover:text-[#0E1424] cursor-pointer transition-colors text-xs sm:text-sm">
                <span className="flex items-center gap-2 min-w-0 truncate"><span className="material-symbols-outlined text-emerald-600 text-base shrink-0">check_circle</span> <span className="truncate">1.2 Aggregate Roots</span></span>
                <span className="font-mono text-xs text-slate-500 shrink-0 whitespace-nowrap">22:00</span>
              </div>
            </div>
          </div>

          {/* Module 3: In Progress (Active) */}
          <div className="rounded-2xl border-2 border-[#E5382E] bg-[#FDECEB]/30 p-4.5 sm:p-5 space-y-3">
            <div className="font-extrabold text-base sm:text-lg text-[#0E1424] flex items-center justify-between">
              <span>Module 3: Kiến Trúc Microservices</span>
              <span className="badge badge-red font-mono text-[10px] sm:text-xs font-bold px-2.5 py-0.5">ĐANG HỌC</span>
            </div>
            <div className="space-y-2 text-[#17171C] pl-3.5 border-l-2 border-[#E5382E]">
              <div onClick={(e) => { try { (new Function('event', 'e', "selectLesson('3.1 Nguyên Lý Database-per-Service', 'video')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="flex items-center justify-between gap-2 py-1.5 hover:text-[#E5382E] cursor-pointer transition-colors text-xs sm:text-sm">
                <span className="flex items-center gap-2 min-w-0 truncate"><span className="material-symbols-outlined text-emerald-600 text-base shrink-0">check_circle</span> <span className="truncate">3.1 Database-per-Service</span></span>
                <span className="font-mono text-xs text-slate-500 shrink-0 whitespace-nowrap">18:30</span>
              </div>
              <div className="flex items-center justify-between gap-2 py-2.5 px-3.5 bg-white rounded-xl border border-[#FBD8D6] font-bold text-[#E5382E] shadow-xs text-xs sm:text-sm">
                <span className="flex items-center gap-1.5 min-w-0 truncate"><span className="material-symbols-outlined text-[#E5382E] text-base shrink-0">play_arrow</span> <span className="truncate">3.2 Kiến Trúc Microservices</span></span>
                <span className="font-mono text-xs text-[#E5382E] shrink-0 whitespace-nowrap ml-auto">28:45</span>
              </div>
              
              {/* 3.3 Locked or Unlocked based on mode */}
              <div id="lessonItem33" onClick={(e) => { try { (new Function('event', 'e', "handleCurriculumLessonClick('3.3 Event-Driven Microservices với Kafka')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="flex items-center justify-between gap-2 py-1.5 text-[#6E6E7A] hover:text-[#0E1424] cursor-pointer transition-colors text-xs sm:text-sm">
                <span className="flex items-center gap-2 min-w-0 truncate">
                  <span className="material-symbols-outlined text-slate-400 text-base shrink-0 lock-icon">lock</span>
                  <span className="truncate">3.3 Event-Driven Microservices</span>
                </span>
                <span className="font-mono text-xs text-slate-500 shrink-0 whitespace-nowrap">32:10</span>
              </div>
            </div>
          </div>

          {/* Final Assessment Exam Link (UC-STU-07) */}
          <div className="rounded-2xl border border-dashed border-[#E5382E] bg-white p-6 sm:p-7 text-center space-y-3.5 shadow-xs">
            <div className="w-14 h-14 rounded-2xl bg-[#FDECEB] text-[#E5382E] flex items-center justify-center mx-auto shadow-sm">
              <span className="material-symbols-outlined text-3xl">quiz</span>
            </div>
            <div className="font-extrabold text-base sm:text-lg text-[#0E1424]">Bài Thi Trắc Nghiệm Cuối Khóa</div>
            <p className="text-xs sm:text-sm text-[#6E6E7A] leading-relaxed">Đạt 80% để nhận Chứng chỉ số cấp bởi StudioLMS.</p>
            <a href="quiz-room.html" className="tactile-btn inline-block px-6 py-3 rounded-xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs sm:text-sm shadow-md cursor-pointer transition-all">
              Vào Phòng Thi Đánh Giá
            </a>
          </div>

        </div>
      </div>
    </div>

  </main>


  
{/* Mascot Video (Tương tự login.html - Tự động chạy liên tục ở góc dưới phải màn hình khi chuyển sang chế độ tự do) */}

  
<div id="flexibleModeFloatingVideo" className="flexible-mascot-box hidden" title="BrainZone Flexible Mascot">
    <video id="flexibleVideoPlayer" src="https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/VIDEO/flexible.mp4" autoplay="" loop="" muted="" playsInline="" preload="auto" aria-label="Mascot tự do">
      <source src="https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/VIDEO/flexible.mp4" type="video/mp4" />
      <source src="assets/flexible.mp4" type="video/mp4" />
    </video>
  </div>


  
{/* ================= AUTO-NEXT 5-SECOND COUNTDOWN TOAST (UC-STU-02 Luồng 7 & TH4) ================= */}

  
<div id="autoNextCountdownToast" className="hidden fixed bottom-8 left-1/2 -translate-x-1/2 z-[150] bg-[#0E1424] text-white px-6 py-4 rounded-2xl shadow-2xl border border-slate-700 flex items-center gap-4 animate-pop-in">
    <div className="w-11 h-11 rounded-full bg-[#E5382E] text-white flex items-center justify-center font-mono font-bold text-base shrink-0 shadow-md" id="countdownSecondsText">
      5
    </div>
    <div className="text-xs sm:text-sm space-y-0.5">
      <div className="font-bold text-sm sm:text-base">Đã hoàn thành bài học (≥ 90%)!</div>
      <div className="text-slate-300">Tự động chuyển sang bài 3.3 sau vài giây nữa...</div>
    </div>
    <div className="flex items-center gap-2.5 shrink-0">
      <button onClick={(e) => { try { (new Function('event', 'e', "cancelAutoNext()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-3.5 py-2 rounded-xl border border-slate-600 bg-white/10 hover:bg-white/20 text-xs sm:text-sm font-semibold cursor-pointer transition-colors">
        Hủy Bỏ (TH4)
      </button>
      <button onClick={(e) => { try { (new Function('event', 'e', "executeNextLesson()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-4 py-2 rounded-xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs sm:text-sm cursor-pointer shadow-md">
        Chuyển Ngay
      </button>
    </div>
  </div>


  
{/* ================= LOCKED LESSON WARNING MODAL (UC-STU-04 TH1) ================= */}

  
<div id="lockedLessonModal" className="lms-modal hidden fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
    <div className="bg-white rounded-3xl border border-amber-300 shadow-2xl w-full max-w-md p-7 sm:p-8 space-y-5 animate-pop-in text-center">
      <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-200 shadow-sm">
        <span className="material-symbols-outlined text-4xl">lock</span>
      </div>
      <div className="space-y-1.5">
        <span className="badge badge-amber font-mono text-[10px] sm:text-xs font-bold px-2.5 py-1">CHẾ ĐỘ HỌC TUẦN TỰ</span>
        <h3 className="text-lg sm:text-xl font-extrabold text-[#0E1424]">Nội Dung Này Đang Bị Khóa</h3>
        <p className="text-xs sm:text-sm text-[#6E6E7A] leading-relaxed" id="lockedLessonModalMsg">
          Vui lòng hoàn thành bài học 3.2 (đạt ≥ 90% thời lượng xem) để tự động mở khóa nội dung tiếp theo theo đúng lộ trình đào tạo.
        </p>
      </div>
      <div className="pt-2">
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('lockedLessonModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn w-full py-3 rounded-xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs sm:text-sm shadow-md cursor-pointer transition-all">
          Quay Lại Học Tiếp Bài Hiện Tại
        </button>
      </div>
    </div>
  </div>


  
{/* ================= SINGLE ACTIVE STREAM CONFLICT MODAL (UC-STU-03 TH3) ================= */}

  
<div id="streamConflictModal" className="lms-modal hidden fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
    <div className="bg-white rounded-3xl border border-rose-300 shadow-2xl w-full max-w-lg p-7 sm:p-8 space-y-5 animate-pop-in text-center">
      <div className="w-16 h-16 rounded-full bg-rose-50 text-[#E5382E] flex items-center justify-center mx-auto border border-rose-200 shadow-sm">
        <span className="material-symbols-outlined text-4xl">cast_connected</span>
      </div>

      <div className="space-y-1.5">
        <div className="badge badge-red font-mono text-[10px] sm:text-xs font-bold px-2.5 py-1">PHÁT HIỆN TRÙNG LẶP PHIÊN HỌC</div>
        <h3 className="text-lg sm:text-xl font-extrabold text-[#0E1424]">Phiên Phát Video Bị Tạm Dừng</h3>
        <p className="text-xs sm:text-sm text-[#6E6E7A] leading-relaxed">
          Tài khoản của bạn vừa bắt đầu xem video trên một thiết bị khác <strong className="text-[#0E1424] font-mono">(IP: 14.232.88.19 • Safari macOS)</strong>. Hệ thống chỉ cho phép duy nhất 1 luồng phát đang hoạt động để bảo vệ bản quyền (BR-STREAM-01).
        </p>
      </div>

      <div className="flex items-center gap-3 pt-2">
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('streamConflictModal'); window.location.href='student-dashboard.html'")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="flex-1 py-3 rounded-xl border border-[#ECECF1] text-xs sm:text-sm font-semibold text-[#6E6E7A] hover:bg-slate-50 cursor-pointer transition-colors">
          Về Góc Học Tập
        </button>
        <button onClick={(e) => { try { (new Function('event', 'e', "resumeStreamHere()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn flex-1 py-3 rounded-xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs sm:text-sm shadow-md cursor-pointer transition-all">
          Tiếp Tục Tại Đây
        </button>
      </div>
    </div>
  </div>


  
{/* ================= COURSE 100% COMPLETION CELEBRATION MODAL (UC-STU-10) ================= */}

  
<div id="courseCompleteCelebrationModal" className="lms-modal hidden fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
    <div className="bg-white rounded-3xl border-2 border-emerald-400 shadow-2xl w-full max-w-lg p-7 sm:p-8 space-y-6 animate-pop-in text-center">
      <div className="flex justify-center -mt-2 mb-1">
        <img src="https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/icon-completed.png" alt="Hoàn thành khóa học" className="w-28 h-28 sm:w-36 sm:h-36 object-contain animate-pop-in drop-shadow-md select-none" onError={(e) => { try { (new Function('event', 'e', "this.src='assets/icon-completed.png'")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} />
      </div>

      <div className="space-y-1.5">
        <span className="badge badge-green font-mono text-[10px] sm:text-xs font-bold px-2.5 py-1">XÁC THỰC HOÀN THÀNH 100%</span>
        <h2 className="text-xl sm:text-2xl font-extrabold text-[#0E1424]">Chúc Mừng Bạn Đã Tốt Nghiệp Khóa Học!</h2>
        <p className="text-xs sm:text-sm text-[#6E6E7A] leading-relaxed">
          Bạn đã hoàn thành toàn bộ 24 bài giảng và đạt xuất sắc bài kiểm tra trắc nghiệm cuối khóa. Giấy chứng nhận số Ed25519 đã được phát hành thành công.
        </p>
      </div>

      <div className="p-4 sm:p-5 bg-emerald-50/60 rounded-2xl border border-emerald-100 text-xs sm:text-sm font-mono text-emerald-950 space-y-1.5 text-left">
        <div>Mã chứng nhận: <strong className="text-emerald-700">LMS-CERT-2026-8821</strong></div>
        <div>Học viên: <strong>Lê Quốc Bảo</strong></div>
        <div>Trạng thái: <strong>CONFIRMED (Ed25519 Signed)</strong></div>
      </div>

      <div className="flex items-center gap-3 pt-2">
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('courseCompleteCelebrationModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="flex-1 py-3 rounded-xl border border-[#ECECF1] text-xs sm:text-sm font-semibold text-[#6E6E7A] hover:bg-slate-50 cursor-pointer transition-colors">
          Ở Lại Phòng Học
        </button>
        <a href="certificate-verify.html?cert=LMS-CERT-2026-8821" className="tactile-btn flex-1 py-3 rounded-xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs sm:text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer transition-all">
          <span className="material-symbols-outlined text-base sm:text-lg">verified</span>
          <span>Xem &amp; Tải Bằng</span>
        </a>
      </div>
    </div>
  </div>


  
{/* Shared Global Modals & JS Components */}

  



  
{/* Learning Studio Interactive Controller */}

  





    </div>
  );
}
