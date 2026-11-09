import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Header from '../../components/common/Header';

import '../../styles/home.css';
import { useCourses } from '../../hooks';

export default function HomePage() {
  const location = useLocation();
  const { courses, fetchCourses } = useCourses();
  useEffect(() => {
    // TODO: Tích hợp Course Service khi API có sẵn
  }, []);

  // Đảm bảo đồng bộ view giữa Trang chủ (#trang-chu) và Khóa học (#khoa-hoc)
  useEffect(() => {
    const h = location.hash || window.location.hash || '#trang-chu';
    const isCourses = h === '#khoa-hoc' || h === '#danh-sach';
    const vHome = document.getElementById('view-home');
    const vCourses = document.getElementById('view-courses');
    if (vHome && vCourses) {
      vHome.classList.toggle('on', !isCourses);
      vCourses.classList.toggle('on', isCourses);
    }
    if (h === '#lien-he') {
      const contactEl = document.getElementById('lien-he');
      if (contactEl) contactEl.scrollIntoView({ behavior: 'smooth' });
    }
  }, [location.hash]);

  useEffect(() => {
    if (typeof window.renderStatic === 'function') {
      window.renderStatic();
      window.applyFilters();
      window.route();
      window.fixImgs();
    }
    const scriptEl = document.createElement('script');
    scriptEl.src = '/scripts/HomePage.js';
    document.body.appendChild(scriptEl);
    return () => {
      scriptEl.remove();
    };
  }, []);

  return (
    <div className="homepage-wrapper">
      


<svg width="0" height="0" style={{"position":"absolute"}}><symbol id="spk" viewBox="0 0 24 24"><path fill="currentColor" d="M12 0c.8 6.5 4.5 10.2 12 12-7.5 1.8-11.2 5.5-12 12-.8-6.500-4.500-10.200-12-12C7.500 10.200 11.200 6.500 12 0z"></path></symbol></svg>



{/* ============ HEADER ============ */}
<Header activeNav="home" />



<main className="flex-1">
{/* ================================================= */}
{/* ================= VIEW: TRANG CHỦ ================= */}
{/* ================================================= */}
<div id="view-home" className="view on">

  {/* Hero */}
  <section className="py-12 lg:py-16">
    <div className="wrap grid lg:grid-cols-2 gap-10 items-center">
      <div className="space-y-6">
        <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-50 border border-brand-100 text-brand-500 text-xs sm:text-sm font-bold uppercase"><span className="w-2 h-2 rounded-full bg-brand-500"></span>Tiêu chuẩn đào tạo kiến trúc phần mềm thực chiến</span>
        <h1 className="text-[36px] sm:text-[48px] lg:text-[54px] font-extrabold text-navy-900 tracking-tight leading-[1.15]">Nâng tầm kiến trúc hệ thống với các khóa học chuẩn Enterprise.</h1>
        <p className="text-base sm:text-lg text-[#6E6E7A] leading-relaxed max-w-xl">Làm chủ Microservices, High-Throughput Distributed Transactions, Kafka Event Streaming và Cloud Native. Trải nghiệm học tập với video VOD chuẩn Studio và cấp chứng chỉ số Ed25519 bất biến.</p>
        <div className="flex flex-wrap gap-3.5">
          <a href="#khoa-hoc" className="tactile-btn btn-primary text-base px-6 py-3">Khám phá 12 khóa học chuyên sâu <span className="material-symbols-outlined text-lg">arrow_forward</span></a>
          <a href="course-detail.html" className="tactile-btn btn-secondary text-base px-6 py-3">Học thử bài giảng mẫu</a>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs sm:text-sm text-[#3F3F49] font-medium">
          <span className="flex items-center gap-1.5"><span className="material-symbols-outlined text-green-600" style={{"fontSize":"18px"}}>check_circle</span>Video VOD chuẩn Studio</span>
          <span className="flex items-center gap-1.5"><span className="material-symbols-outlined text-green-600" style={{"fontSize":"18px"}}>check_circle</span>180+ bài Lab</span>
          <span className="flex items-center gap-1.5"><span className="material-symbols-outlined text-green-600" style={{"fontSize":"18px"}}>check_circle</span>Chứng chỉ số Ed25519</span>
        </div>
      </div>
      <div className="relative pb-8">
        {/* ẢNH HERO: đổi đường dẫn tại đây */}
        <a href="learn-player.html?preview=1" className="group/vid ph rounded-2xl aspect-[4/3] shadow-xl overflow-hidden block cursor-pointer relative" title="Học thử video bài giảng SOA">
          <img src="https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/SOA.png" alt="Hero SOA" className="w-full h-full object-cover transition-transform duration-300 group-hover/vid:scale-105" />
          
          {/* Video Overlay & Play Button (Dấu video đang dừng) */}
          <div className="absolute inset-0 bg-navy-900/35 group-hover/vid:bg-navy-900/20 transition-colors flex items-center justify-center">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white/90 group-hover/vid:bg-brand-500 text-brand-500 group-hover/vid:text-white flex items-center justify-center shadow-2xl backdrop-blur-md transition-all transform group-hover/vid:scale-110">
              <span className="material-symbols-outlined text-4xl sm:text-5xl ml-1" style={{"fontVariationSettings":"'FILL' 1"}}>play_arrow</span>
            </div>
          </div>

          {/* Video Status Bar (Đang dừng) */}
          <div className="absolute top-3.5 left-3.5 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-900/80 backdrop-blur text-white text-xs font-semibold shadow-md">
            <span className="material-symbols-outlined text-xs sm:text-sm text-brand-400">pause</span>
            <span>Đang dừng • 08:45</span>
          </div>
        </a>
        <div className="absolute -top-3 right-4 bg-white rounded-xl shadow-lg px-4 py-2.5 z-10"><div className="font-extrabold text-xl sm:text-2xl font-mono text-navy-900">14,820</div><div className="text-xs text-[#6E6E7A]">Kỹ sư theo học</div></div>
        <a href="learn-player.html?preview=1" className="absolute bottom-0 left-6 bg-white rounded-xl shadow-lg p-3.5 flex items-center gap-3.5 max-w-[280px]">
          <span className="w-10 h-10 rounded-lg bg-brand-50 text-brand-500 flex items-center justify-center shrink-0"><span className="material-symbols-outlined text-xl">play_circle</span></span>
          <span><span className="block text-[10px] sm:text-xs font-bold text-brand-500">HỌC THỬ MIỄN PHÍ • 08:45</span><span className="block text-xs sm:text-sm font-bold text-navy-900 leading-snug">Mô hình kiến trúc SOA vơi Dr. John</span></span>
        </a>
      </div>
    </div>
  </section>

  {/* Stats */}
  <section className="py-14 bg-[#F6F8FB]">
    <div className="wrap">
      <div className="relative text-center mb-10">
        <svg className="spark" style={{"left":"30%","top":"-8px"}}><use href="#spk"></use></svg><svg className="spark" style={{"left":"62%","bottom":"-14px","width":"16px","height":"16px"}}><use href="#spk"></use></svg>
        <h2 className="sec-title"><span className="hl">Chuẩn đào tạo kiến trúc</span><br /><span className="hl">phần mềm thực chiến</span></h2>
      </div>
      <div className="grid md:grid-cols-3 gap-5" id="statGrid"></div>
    </div>
  </section>

  {/* Split: problem solving */}
  <section className="py-16">
    <div className="wrap grid lg:grid-cols-2 gap-12 items-center">
      <div className="relative">
        <a href="learn-player.html?preview=1" className="group/vid ph rounded-2xl aspect-[4/3] shadow-xl overflow-hidden block cursor-pointer relative" title="Học thử video bài giảng Microservices">
          <img src="https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/Microservice.png" alt="Khóa học tiêu biểu Microservices" className="w-full h-full object-cover transition-transform duration-300 group-hover/vid:scale-105" />
          
          {/* Video Overlay & Play Button (Dấu video đang dừng) */}
          <div className="absolute inset-0 bg-navy-900/35 group-hover/vid:bg-navy-900/20 transition-colors flex items-center justify-center">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white/90 group-hover/vid:bg-brand-500 text-brand-500 group-hover/vid:text-white flex items-center justify-center shadow-2xl backdrop-blur-md transition-all transform group-hover/vid:scale-110">
              <span className="material-symbols-outlined text-4xl sm:text-5xl ml-1" style={{"fontVariationSettings":"'FILL' 1"}}>play_arrow</span>
            </div>
          </div>

          {/* Video Status Bar (Đang dừng) */}
          <div className="absolute top-3.5 right-3.5 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-900/80 backdrop-blur text-white text-xs font-semibold shadow-md">
            <span className="material-symbols-outlined text-xs sm:text-sm text-brand-400">pause</span>
            <span>Đang dừng • 06:30</span>
          </div>
        </a>
        <div className="absolute bottom-4 left-4 bg-navy-900/90 text-white rounded-xl p-3.5 max-w-[240px] pointer-events-none shadow-lg backdrop-blur-sm"><div className="text-[10px] sm:text-xs font-bold text-brand-200 text-[#F6ABA6]">KHÓA HỌC TIÊU BIỂU</div><div className="text-xs sm:text-sm font-bold leading-snug mt-1">Thiết Kế Kiến Trúc Microservices Chịu Tải Cao</div></div>
      </div>
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-brand-500 uppercase"><span className="w-6 h-0.5 bg-brand-500"></span>Vì sao chọn BrainZone</div>
        <h2 className="text-2xl sm:text-[32px] lg:text-[36px] font-extrabold text-teal-ink leading-[1.35]"><span className="hl">Làm chủ Microservices,</span><br /><span className="hl">Kafka Event Streaming</span><br /><span className="hl">và Cloud Native.</span></h2>
        <p className="text-sm sm:text-base text-[#6E6E7A] leading-relaxed">Trải nghiệm học tập với video VOD chuẩn Studio và cấp chứng chỉ số Ed25519 bất biến.</p>
        <div className="space-y-3" id="featList"></div>
      </div>
    </div>
  </section>

  {/* Certificates */}
  <section className="py-14 bg-[#F6F8FB]">
    <div className="wrap">
      <div className="relative text-center mb-9"><svg className="spark" style={{"left":"36%","top":"-14px"}}><use href="#spk"></use></svg>
        <h2 className="sec-title"><span className="hl">Chứng chỉ số Ed25519</span><br /><span className="hl">bất biến dành cho bạn</span></h2></div>
      <div className="grid md:grid-cols-3 gap-5" id="certGrid"></div>
    </div>
  </section>

  {/* Testimonials */}
  <section className="py-16">
    <div className="wrap">
      <div className="relative text-center mb-9"><svg className="spark" style={{"left":"26%","top":"0"}}><use href="#spk"></use></svg><svg className="spark" style={{"right":"26%","top":"10px","width":"16px","height":"16px"}}><use href="#spk"></use></svg>
        <h2 className="sec-title"><span className="hl">Được đánh giá cao</span><br /><span className="hl">bởi hàng ngàn học viên</span></h2></div>
      <div className="relative">
        <button onClick={(e) => { try { (new Function('event', 'e', "goSlide(-1)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="absolute -left-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-teal-ink text-white flex items-center justify-center"><span className="material-symbols-outlined" style={{"fontSize":"18px"}}>chevron_left</span></button>
        <div id="slides"></div>
        <button onClick={(e) => { try { (new Function('event', 'e', "goSlide(1)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="absolute -right-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-teal-ink text-white flex items-center justify-center"><span className="material-symbols-outlined" style={{"fontSize":"18px"}}>chevron_right</span></button>
      </div>
      <div className="flex justify-center gap-1.5 mt-5" id="dots"></div>
    </div>
  </section>
</div>

{/* ================================================= */}
{/* ================ VIEW: KHÓA HỌC ================== */}
{/* ================================================= */}
<div id="view-courses" className="view">

  {/* Program banner */}
  <section className="pt-4 pb-10 sm:pt-6 sm:pb-12 lg:pt-6 lg:pb-14 overflow-hidden">
    <div className="wrap grid lg:grid-cols-2 gap-8 lg:gap-10 items-center">
      <div className="space-y-6 lg:pl-8">
        <div className="font-black text-brand-500 text-5xl sm:text-6xl lg:text-7xl tracking-tight leading-none">Enterprise<span className="text-navy-900">.</span></div>
        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-teal-ink tracking-tight">Khóa học tiêu biểu</h2>
        <p className="text-base sm:text-lg lg:text-xl text-[#5A5A66] leading-relaxed max-w-xl font-medium">Thiết Kế Kiến Trúc Microservices Chịu Tải Cao — Transaction phân tán, Saga Orchestration, Outbox Pattern và Event-Driven với Apache Kafka.</p>
        <div>
          <a href="course-detail.html" className="tactile-btn btn-primary text-base sm:text-lg px-8 py-3.5 rounded-xl font-bold shadow-md inline-flex items-center gap-2">Xem chi tiết <span className="material-symbols-outlined text-xl">arrow_forward</span></a>
        </div>
      </div>
      <div className="relative mx-auto w-full max-w-[460px] lg:max-w-[500px] aspect-square">
        <div className="absolute inset-0 bg-brand-500 overflow-hidden shadow-2xl" style={{"borderRadius":"50% 50% 50% 4%"}}>
          <a href="learn-player.html?preview=1" className="text-center text-white font-black text-[40px] sm:text-[50px] pt-[5%] sm:pt-[15%] tracking-wider drop-shadow-sm block hover:opacity-95 transition-opacity" title="Bấm để học thử video bài giảng">HỌC THỬ</a>
          <a href="learn-player.html?preview=1" className="group/vid ph absolute left-[10%] right-[8%] bottom-[10%] top-[10%] sm:top-[10%] rounded-2xl shadow-2xl overflow-hidden block cursor-pointer" title="Bấm để học thử video bài giảng">
            <img src="https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/Microservice.png" alt="Video học thử" className="w-full h-full object-cover transition-transform duration-300 group-hover/vid:scale-105" />
            
            {/* Video Overlay & Play Button (Dấu video đang dừng) */}
            <div className="absolute inset-0 bg-navy-900/35 group-hover/vid:bg-navy-900/20 transition-colors flex items-center justify-center">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white/90 group-hover/vid:bg-brand-500 text-brand-500 group-hover/vid:text-white flex items-center justify-center shadow-2xl backdrop-blur-md transition-all transform group-hover/vid:scale-110">
                <span className="material-symbols-outlined text-4xl sm:text-5xl ml-1" style={{"fontVariationSettings":"'FILL' 1"}}>play_arrow</span>
              </div>
            </div>

            {/* Video Status Bar (Đang dừng • Thời lượng) */}
            <div className="absolute bottom-2.5 sm:bottom-3 left-2.5 sm:left-3 right-2.5 sm:right-3 flex items-center justify-between px-3 py-1.5 rounded-lg bg-navy-900/80 backdrop-blur text-white text-[11px] sm:text-xs font-semibold shadow-md">
              <span className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-xs sm:text-sm text-brand-400">pause</span>
                <span>Đang dừng • 04:15 / 48:20</span>
              </span>
              <span className="flex items-center gap-1 text-[10px] sm:text-[11px] text-brand-200 font-bold uppercase tracking-wider">
                <span>Xem thử</span>
                <span className="material-symbols-outlined text-xs sm:text-sm">arrow_forward</span>
              </span>
            </div>
          </a>
        </div>
      </div>
    </div>
  </section>

  {/* Instructors */}
  <section className="pb-14">
    <div className="wrap">
      <div className="text-center mb-10">
        <div className="relative inline-block px-8 py-2">
          <svg className="spark" style={{"left":"0","top":"-10px","width":"28px","height":"28px"}}><use href="#spk"></use></svg>
          <svg className="spark" style={{"right":"4px","top":"-6px","width":"22px","height":"22px","color":"#0B4B52"}}><use href="#spk"></use></svg>
          <svg className="spark" style={{"left":"8px","bottom":"-4px","width":"16px","height":"16px","opacity":"0.8"}}><use href="#spk"></use></svg>
          <svg className="spark" style={{"right":"0","bottom":"-8px","width":"26px","height":"26px"}}><use href="#spk"></use></svg>
          <h2 className="sec-title"><span className="hl">Đội ngũ giảng viên</span><br /><span className="hl">tại BrainZone</span></h2>
        </div>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4" id="instGrid"></div>
    </div>
  </section>

  {/* Search hero & Filter controls (Unified background bg-[#F6F8FB]) */}
  <section id="danh-sach" className="pt-16 pb-12 bg-[#F6F8FB] border-t border-b border-[#ECECF1]">
    <div className="wrap text-center space-y-7">
      <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-navy-900 tracking-tight leading-tight max-w-none whitespace-normal md:whitespace-nowrap">Tìm khóa học cho bước tiến tiếp theo</h2>
      <p className="text-base sm:text-lg text-[#6E6E7A] max-w-none whitespace-normal lg:whitespace-nowrap">Tìm kiếm từ khóa và lọc đa chiều theo chủ đề, cấp độ, thời lượng, giảng viên và hình thức học phí.</p>
      
      {/* Search Bar */}
      <div className="max-w-3xl mx-auto flex items-center bg-white border-2 border-[#ECECF1] hover:border-brand-200 focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-50 rounded-2xl shadow-md p-2 sm:p-2.5 pl-4 sm:pl-6 transition-all">
        <span className="material-symbols-outlined text-[#A6A6B0] text-2xl sm:text-3xl">search</span>
        <input id="q" type="text" onInput={(e) => { try { (new Function('event', 'e', "catalogPage=1;applyFilters()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} placeholder="Tìm khóa học, giảng viên, công nghệ..." className="flex-1 border-0 focus:ring-0 text-base sm:text-lg text-[#17171C] placeholder-[#A6A6B0] px-3 py-2 bg-transparent" />
        <button onClick={(e) => { try { (new Function('event', 'e', "applyFilters()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-7 sm:px-9 py-3.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-base sm:text-lg font-bold shadow-md shrink-0 flex items-center gap-2"><span className="material-symbols-outlined text-xl sm:text-2xl">search</span><span>Tìm kiếm</span></button>
      </div>

      {/* Quick Suggestion Pills */}
      <div className="text-sm sm:text-base text-[#6E6E7A] flex flex-wrap items-center justify-center gap-2.5 pt-1">
        <span className="font-semibold text-[#3F3F49]">Gợi ý tìm kiếm:</span>
        <button onClick={(e) => { try { (new Function('event', 'e', "quickSearch('Microservices')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-4 sm:px-5 py-2 rounded-full bg-white border border-[#ECECF1] hover:border-brand-500 hover:text-brand-500 text-sm sm:text-base font-semibold shadow-xs transition-colors">Microservices</button>
        <button onClick={(e) => { try { (new Function('event', 'e', "quickSearch('Kafka')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-4 sm:px-5 py-2 rounded-full bg-white border border-[#ECECF1] hover:border-brand-500 hover:text-brand-500 text-sm sm:text-base font-semibold shadow-xs transition-colors">Kafka</button>
        <button onClick={(e) => { try { (new Function('event', 'e', "quickSearch('Docker')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-4 sm:px-5 py-2 rounded-full bg-white border border-[#ECECF1] hover:border-brand-500 hover:text-brand-500 text-sm sm:text-base font-semibold shadow-xs transition-colors">Docker</button>
        <button onClick={(e) => { try { (new Function('event', 'e', "quickSearch('Saga')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-4 sm:px-5 py-2 rounded-full bg-white border border-[#ECECF1] hover:border-brand-500 hover:text-brand-500 text-sm sm:text-base font-semibold shadow-xs transition-colors">Saga</button>
      </div>

      {/* Filters (Full width / Tràn viền) */}
      <div className="w-full pt-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 sm:gap-4 w-full text-left text-sm sm:text-base font-bold text-[#17171C]">
          <label className="block w-full">Chủ đề
            <div className="relative mt-2 group">
              <select id="fCat" onChange={(e) => { try { (new Function('event', 'e', "applyFilters()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="fsel block w-full"><option value="all">Tất cả chủ đề</option><option value="microservices">Microservices</option><option value="cloud">Cloud &amp; DevOps</option><option value="events">Event Streaming</option><option value="database">CSDL &amp; Transaction</option><option value="security">An Toàn &amp; API</option></select>
              <span className="material-symbols-outlined pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-2xl text-[#6E6E7A] group-focus-within:text-brand-500 transition-colors">expand_more</span>
            </div>
          </label>
          <label className="block w-full">Cấp độ
            <div className="relative mt-2 group">
              <select id="fDiff" onChange={(e) => { try { (new Function('event', 'e', "applyFilters()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="fsel block w-full"><option value="all">Tất cả cấp độ</option><option value="advanced">Chuyên sâu (Senior / Architect)</option><option value="intermediate">Trung cấp (Mid-level)</option><option value="beginner">Nền tảng (Junior)</option></select>
              <span className="material-symbols-outlined pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-2xl text-[#6E6E7A] group-focus-within:text-brand-500 transition-colors">expand_more</span>
            </div>
          </label>
          <label className="block w-full">Thời lượng
            <div className="relative mt-2 group">
              <select id="fDur" onChange={(e) => { try { (new Function('event', 'e', "applyFilters()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="fsel block w-full"><option value="all">Tất cả thời lượng</option><option value="short">Ngắn (&lt; 15 giờ)</option><option value="medium">Trung bình (15 - 35 giờ)</option><option value="long">Dài (&gt; 35 giờ)</option></select>
              <span className="material-symbols-outlined pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-2xl text-[#6E6E7A] group-focus-within:text-brand-500 transition-colors">expand_more</span>
            </div>
          </label>
          <label className="block w-full">Giảng viên
            <div className="relative mt-2 group">
              <select id="fInst" onChange={(e) => { try { (new Function('event', 'e', "applyFilters()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="fsel block w-full"><option value="all">Tất cả giảng viên</option><option value="nam">TS. Nguyễn Hoàng Nam</option><option value="duc">ThS. Trần Minh Đức</option><option value="thanh">KS. Đinh Thị Nguyệt Thanh</option><option value="bao">KS. Lê Quốc Bảo</option></select>
              <span className="material-symbols-outlined pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-2xl text-[#6E6E7A] group-focus-within:text-brand-500 transition-colors">expand_more</span>
            </div>
          </label>
          <label className="block w-full">Học phí
            <div className="relative mt-2 group">
              <select id="fPrice" onChange={(e) => { try { (new Function('event', 'e', "applyFilters()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="fsel block w-full"><option value="all">Tất cả học phí</option><option value="paid">Có phí</option><option value="free">Miễn phí</option></select>
              <span className="material-symbols-outlined pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-2xl text-[#6E6E7A] group-focus-within:text-brand-500 transition-colors">expand_more</span>
            </div>
          </label>
          <label className="block w-full">Sắp xếp
            <div className="relative mt-2 group">
              <select id="fSort" onChange={(e) => { try { (new Function('event', 'e', "applyFilters()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="fsel block w-full"><option value="rating">Đánh giá cao nhất</option><option value="newest">Mới nhất</option><option value="popular">Học viên đông nhất</option><option value="price_asc">Học phí tăng dần</option><option value="price_desc">Học phí giảm dần</option></select>
              <span className="material-symbols-outlined pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-2xl text-[#6E6E7A] group-focus-within:text-brand-500 transition-colors">expand_more</span>
            </div>
          </label>
        </div>
      </div>
    </div>
  </section>

  {/* Course list & results (bg-white) */}
  <section className="wrap py-10 space-y-8 bg-white">
    <div className="flex items-end justify-between border-b border-[#ECECF1] pb-6">
      <div>
        <h3 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">Khóa học chuyên sâu</h3>
        <div id="summary" className="text-sm sm:text-base text-[#6E6E7A] mt-1.5 font-medium"></div>
      </div>
      <div className="flex items-center gap-4">
        <button onClick={(e) => { try { (new Function('event', 'e', "resetFilters()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-sm sm:text-base font-semibold text-[#6E6E7A] hover:text-brand-500 flex items-center gap-1.5 transition-colors"><span className="material-symbols-outlined text-lg">restart_alt</span>Đặt lại</button>
        <button onClick={(e) => { try { (new Function('event', 'e', "simulateNetworkError()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="hidden sm:flex text-xs sm:text-sm text-[#A6A6B0] hover:text-rose-600 items-center gap-1.5 transition-colors"><span className="material-symbols-outlined text-base">signal_disconnected</span>Mô phỏng lỗi kết nối</button>
        <div className="flex gap-2">
          <button id="vGrid" onClick={(e) => { try { (new Function('event', 'e', "setLayout(false)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="w-10 h-10 rounded-xl bg-brand-500 text-white flex items-center justify-center transition-colors shadow-xs"><span className="material-symbols-outlined text-xl">grid_view</span></button>
          <button id="vList" onClick={(e) => { try { (new Function('event', 'e', "setLayout(true)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="w-10 h-10 rounded-xl text-[#6E6E7A] hover:bg-slate-100 flex items-center justify-center transition-colors shadow-xs"><span className="material-symbols-outlined text-xl">view_list</span></button>
        </div>
      </div>
    </div>

    <div id="netErr" className="hidden p-5 rounded-2xl bg-rose-50 border border-rose-200 text-sm sm:text-base text-rose-800 flex items-center justify-between gap-4">
      <span><b>Dịch vụ danh mục tạm thời gián đoạn (Quá thời gian chờ 5s).</b> Không thể đồng bộ dữ liệu khóa học từ máy chủ. Vui lòng kiểm tra lại kết nối mạng hoặc thử lại.</span>
      <span className="flex gap-2.5 shrink-0"><button onClick={(e) => { try { (new Function('event', 'e', "retryConnection()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-5 py-2.5 rounded-xl bg-brand-500 text-white font-bold text-sm sm:text-base shadow-sm">Thử Lại Ngay</button><a href="#trang-chu" className="px-5 py-2.5 rounded-xl border border-rose-300 bg-white font-semibold text-sm sm:text-base hover:bg-rose-50">Về Trang Chủ</a></span>
    </div>
    <div id="empty" className="hidden bg-white rounded-2xl border border-[#ECECF1] p-12 text-center space-y-3.5">
      <span className="material-symbols-outlined text-brand-500" style={{"fontSize":"48px"}}>manage_search</span>
      <h3 className="text-xl font-bold text-navy-900">Không tìm thấy khóa học phù hợp</h3>
      <p className="text-sm sm:text-base text-[#6E6E7A] max-w-md mx-auto leading-relaxed">Không có khóa học nào thỏa mãn các điều kiện lọc và từ khóa hiện tại. Hãy thử từ khóa ngắn gọn hơn hoặc xóa bớt tiêu chí lọc.</p>
      <button onClick={(e) => { try { (new Function('event', 'e', "resetFilters()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn btn-primary text-sm sm:text-base px-7 py-3 mt-2">Đặt Lại Toàn Bộ Bộ Lọc</button>
    </div>

    <div id="courseGrid" className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6"></div>
    <div id="pager" className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4"></div>
  </section>
</div>
</main>



{/* ================= FOOTER ================= */}


<footer id="lien-he" className="bg-navy-900 text-slate-300 text-sm">
  <div className="wrap py-14 grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
    <div className="space-y-3.5">
      <div className="font-mono font-bold text-xl sm:text-2xl text-white">BRAIN<span className="text-brand-500">ZONE</span></div>
      <p className="leading-relaxed text-slate-400 text-sm">Nơi giúp bạn rèn luyên cách tư duy, học tập và phát triển mọi kỹ năng.</p>
      <div className="flex gap-2.5 pt-1"><a href="#" className="w-9 h-9 rounded-xl bg-white/10 hover:bg-brand-500 flex items-center justify-center transition-colors"><span className="material-symbols-outlined text-lg">public</span></a><a href="#" className="w-9 h-9 rounded-xl bg-white/10 hover:bg-brand-500 flex items-center justify-center transition-colors"><span className="material-symbols-outlined text-lg">smart_display</span></a><a href="#" className="w-9 h-9 rounded-xl bg-white/10 hover:bg-brand-500 flex items-center justify-center transition-colors"><span className="material-symbols-outlined text-lg">mail</span></a></div>
    </div>
    <div className="space-y-2.5"><div className="font-bold text-white mb-3.5 text-base">Khám phá</div><a href="#trang-chu" className="block hover:text-white">Trang chủ</a><a href="#khoa-hoc" className="block hover:text-white">Khóa học</a><a href="student-dashboard.html" className="block hover:text-white">Góc học tập</a><a href="community-forum.html" className="block hover:text-white">Diễn đàn</a></div>
    <div className="space-y-2.5"><div className="font-bold text-white mb-3.5 text-base">Hỗ trợ</div><a href="certificate-verify.html" className="block hover:text-white">Thẩm định chứng chỉ</a><a href="login.html" className="block hover:text-white">Đăng nhập</a><a href="register.html" className="block hover:text-white">Đăng ký</a><a href="forgot-password.html" className="block hover:text-white">Quên mật khẩu</a></div>
    <div className="space-y-2.5"><div className="font-bold text-white mb-3.5 text-base">Liên hệ</div><div className="flex items-center gap-2"><span className="material-symbols-outlined text-lg">mail</span>contact@brainzone.vn</div><div className="flex items-center gap-2"><span className="material-symbols-outlined text-lg">call</span>0900 000 000</div><div className="flex items-center gap-2"><span className="material-symbols-outlined text-lg">location_on</span>TP. Hồ Chí Minh, Việt Nam</div></div>
  </div>
  <div className="border-t border-white/10"><div className="wrap py-5 flex flex-col sm:flex-row justify-between gap-3 text-xs sm:text-sm text-slate-400"><span>© 2026 BrainZone. Bảo lưu mọi quyền.</span><span>Điều khoản sử dụng • Chính sách bảo mật</span></div></div>
</footer>



{/* Floating Search Button (Kính lúp góc phải) */}


<button onClick={(e) => { try { (new Function('event', 'e', "scrollToSearch()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} id="btnFloatSearch" className="fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full bg-brand-500 hover:bg-brand-600 active:scale-95 text-white flex items-center justify-center shadow-xl hover:shadow-2xl transition-all transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-brand-100 group cursor-pointer" title="Tìm kiếm khóa học" aria-label="Tìm kiếm khóa học">
  <span className="material-symbols-outlined text-3xl group-hover:rotate-12 transition-transform">search</span>
</button>



<div id="toast" className="hidden fixed bottom-24 right-6 z-[100] bg-navy-900 text-white text-sm rounded-xl px-5 py-3.5 shadow-2xl max-w-sm"></div>








    </div>
  );
}
