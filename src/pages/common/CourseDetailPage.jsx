import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Header from '../../components/common/Header';
import { InstructorCard, CourseCard } from '../../components/cards';
import '../../styles/course-detail.css';
import { useAuth, useCourses, useEnrollment } from '../../hooks';

export default function CourseDetailPage() {
  const navigate = useNavigate();

  // Hook thông tin xác thực & profile
  const { user, isAuthenticated, logout, getRoleRedirectPath } = useAuth();
  const displayName = user?.fullName || 'Tài khoản';
  const initials = displayName.split(' ').filter(Boolean).map(w => w[0]).slice(-2).join('').toUpperCase() || 'HV';

  // Hook tích hợp Course Service & Enrollment Service
  const { enrollCourse } = useEnrollment();
  // TODO: Gọi courseService.getCourseDetail(id) khi API backend sẵn sàng

  useEffect(() => {
    const scriptEl = document.createElement('script');
    scriptEl.src = '/scripts/CourseDetailPage.js';
    document.body.appendChild(scriptEl);
    return () => {
      scriptEl.remove();
    };
  }, []);

  return (
    <div className="coursedetailpage-wrapper">


  
{/* ================= TOP GLOBAL NAVIGATION HEADER ================= */}
<Header activeNav="courses" />


  
{/* ================= BREADCRUMB ================= */}

  
<div className="bg-white border-b border-[#ECECF1] py-4 text-sm sm:text-base">
    <div className="wrap flex items-center justify-between gap-4 text-[#6E6E7A]">
      <div className="flex items-center gap-2.5 flex-wrap">
        <a href="index.html" className="hover:text-[#E5382E] font-medium transition-colors">Trang chủ</a>
        <span>/</span>
        <a href="index.html#danh-sach" className="hover:text-[#E5382E] font-medium transition-colors">Kiến Trúc Microservices</a>
        <span>/</span>
        <span className="text-[#0E1424] font-bold">Thiết Kế Kiến Trúc Microservices Chịu Tải Cao</span>
      </div>
      <div className="hidden sm:flex items-center gap-2 text-xs sm:text-sm font-mono text-emerald-700 bg-emerald-50 px-3.5 py-1.5 rounded-full border border-emerald-200">
        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
        <span>Tuyển sinh Khóa K26 • Khai giảng tuần này</span>
      </div>
    </div>
  </div>


  
{/* 404 Course Not Found View */}

  
<div id="courseNotFoundView" className="hidden flex-1 max-w-3xl mx-auto px-4 py-20 text-center space-y-4 animate-pop-in">
    <div className="w-16 h-16 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
      <span className="material-symbols-outlined text-4xl">search_off</span>
    </div>
    <div className="space-y-1">
      <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0E1424]">Không Tìm Thấy Khóa Học</h2>
      <p className="text-sm text-[#6E6E7A] max-w-md mx-auto leading-relaxed">
        Khóa học bạn đang truy cập có thể đã ngừng công khai hoặc đang trong quá trình bảo trì nội dung. Vui lòng quay lại danh mục khóa học để lựa chọn chương trình khác.
      </p>
    </div>
    <div className="pt-2">
      <a href="index.html#danh-sach" className="tactile-btn inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#E5382E] text-white font-bold text-sm shadow-sm hover:bg-[#CC2E25]">
        <span className="material-symbols-outlined text-base">arrow_back</span>
        <span>Quay Lại Trang Khám Phá</span>
      </a>
    </div>
  </div>


  
{/* Connection Timeout Alert Banner */}

  
<div id="detailTimeoutBanner" className="hidden wrap pt-4">
    <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-pop-in">
      <div className="flex items-start gap-2.5">
        <span className="material-symbols-outlined text-xl text-amber-600 shrink-0">hourglass_bottom</span>
        <div>
          <div className="font-bold text-amber-950 text-sm">Tải nội dung chi tiết bị chậm (Quá thời gian phản hồi)</div>
          <div className="text-amber-800 mt-0.5 leading-relaxed">Hệ thống đang nỗ lực tải trước các phân đoạn bài học. Bạn có thể bấm thử lại hoặc kiểm tra lại đường truyền.</div>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <button onClick={(e) => { try { (new Function('event', 'e', "retryDetailLoad()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-3 py-1.5 rounded-lg bg-[#E5382E] text-white font-bold text-xs shadow-xs hover:bg-[#CC2E25] cursor-pointer">
          Thử Lại Ngay
        </button>
        <a href="index.html" className="tactile-btn px-3 py-1.5 rounded-lg border border-amber-300 bg-white text-amber-900 font-semibold text-xs hover:bg-amber-100/50 cursor-pointer">
          Về Trang Chủ
        </a>
      </div>
    </div>
  </div>


  
{/* ================= MAIN COURSE OVERVIEW ================= */}

  
<main id="mainCourseContainer" className="flex-1 wrap py-10 lg:py-14 w-full">
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
      
      {/* Left Column: Course Details, Syllabus, FAQ, Reviews (8 Cols) */}
      <div className="lg:col-span-8 space-y-10 sm:space-y-12 min-w-0">
        
        {/* Header Info */}
        <div className="space-y-5">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="badge badge-red font-mono font-bold text-xs sm:text-sm px-3.5 py-1.5 rounded-lg">BEST SELLER ARCHITECTURE</span>
            <span className="text-xs sm:text-sm text-[#6E6E7A] font-mono">Cập nhật tháng 09/2026</span>
            <span className="text-[#A6A6B0]">•</span>
            <span className="text-xs sm:text-sm text-[#6E6E7A]">Ngôn ngữ: Tiếng Việt (Phụ đề Tiếng Anh)</span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-[#0E1424] tracking-tight leading-[1.25]">
            Thiết Kế Kiến Trúc Microservices Chịu Tải Cao (High-Throughput Distributed Architecture)
          </h1>

          <p className="text-base sm:text-lg text-[#555562] leading-relaxed">
            Chương trình đào tạo chuyên sâu dành cho Senior Backend Engineer và Solution Architect. Giải quyết triệt để bài toán Transaction phân tán với Saga Pattern, Outbox Pattern, Eventual Consistency, CQRS và Event Streaming với Apache Kafka.
          </p>

          {/* Key Metrics */}
          <div className="flex items-center gap-6 sm:gap-8 text-sm sm:text-base flex-wrap font-mono pt-2">
            <div className="flex items-center gap-2 text-amber-500 font-bold">
              <span className="material-symbols-outlined text-lg">star</span>
              <span>4.9 / 5.0</span>
              <span className="text-[#6E6E7A] font-normal font-sans text-xs sm:text-sm">(1,420 đánh giá)</span>
            </div>
            <div className="flex items-center gap-2 text-[#0E1424]">
              <span className="material-symbols-outlined text-lg text-[#6E6E7A]">group</span>
              <span>14,820 học viên đã ghi danh</span>
            </div>
            <div className="flex items-center gap-2 text-[#0E1424]">
              <span className="material-symbols-outlined text-lg text-[#6E6E7A]">schedule</span>
              <span>48 giờ video VOD • 24 bài học</span>
            </div>
            <div className="flex items-center gap-2 text-[#0E1424]">
              <span className="material-symbols-outlined text-lg text-emerald-600">verified</span>
              <span className="font-sans">Chứng chỉ hoàn thành Ed25519</span>
            </div>
          </div>
        </div>

        {/* Instructor Profile Card (Dynamic Component) */}
        <InstructorCard
          variant="banner"
          instructor={{
            name: 'TS. Nguyễn Hoàng Nam',
            badge: 'CHỦ NHIỆM BỘ MÔN',
            bio: 'Principal Distributed Architect • 15 năm kinh nghiệm thiết kế Core Banking & Fintech quy mô 50,000+ TPS. Cố vấn kiến trúc tại các tập đoàn công nghệ đa quốc gia.',
            avatar: 'https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/nam.png',
          }}
        />

        {/* Video Player Free Preview Container */}
        <div className="bg-white rounded-3xl border border-[#ECECF1] p-6 sm:p-8 shadow-xs space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-[#E5382E] text-2xl">play_circle</span>
              <h3 className="font-bold text-lg sm:text-xl text-[#0E1424]">Trải Nghiệm Học Thử Video Mẫu (Free Preview)</h3>
            </div>
            <span className="badge badge-green font-mono text-xs sm:text-sm px-3.5 py-1.5 font-bold">MIỄN PHÍ DÙNG THỬ</span>
          </div>

          <div className="relative aspect-video rounded-2xl lg:rounded-3xl overflow-hidden bg-[#0A0E17] shadow-xl border border-slate-800 group">
            <img src="https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/Microservice.png" alt="Kiến Trúc Microservices Chịu Tải Cao" className="absolute inset-0 w-full h-full object-cover opacity-35 filter brightness-75 group-hover:scale-105 transition-transform duration-700 select-none pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0A0E17] via-[#0A0E17]/60 to-transparent"></div>

            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center select-none z-10">
              <a href="learn-player.html?preview=1" className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-[#E5382E] hover:bg-[#CC2E25] text-white flex items-center justify-center shadow-2xl backdrop-blur-md transform group-hover:scale-110 transition-transform cursor-pointer" title="Phát video học thử">
                <span className="material-symbols-outlined text-4xl sm:text-5xl ml-1" style={{"fontVariationSettings":"'FILL' 1"}}>play_arrow</span>
              </a>
              <div className="mt-4 space-y-1.5 max-w-xl">
                <div className="text-white text-sm sm:text-lg font-bold font-mono tracking-wider drop-shadow-md">BÀI HỌC 3.2: KIẾN TRÚC MICROSERVICES PHÂN TÁN CHỊU TẢI CAO</div>
                <div className="text-xs sm:text-sm text-slate-300">Bấm nút để mở trình phát video chuyên dụng và xem thử bài giảng mà không yêu cầu đăng nhập.</div>
              </div>
            </div>

            <div className="absolute top-4 left-4 bg-white/95 backdrop-blur-sm text-[#0E1424] px-3.5 py-1 rounded-lg text-xs sm:text-sm font-bold shadow-md z-10">
              08:45 PHÚT • MIỄN PHÍ
            </div>
          </div>
        </div>

        {/* 3 Required Info Sections: Bạn Sẽ Học Được Gì, Kỹ Năng & Công Cụ */}
        <div className="bg-white rounded-3xl border border-[#ECECF1] p-7 sm:p-10 shadow-xs space-y-8">
          
          {/* 1. Bạn sẽ học được gì */}
          <div className="space-y-4">
            <h3 className="font-extrabold text-xl sm:text-2xl text-[#0E1424] flex items-center gap-3">
              <span className="material-symbols-outlined text-emerald-600 text-2xl">task_alt</span>
              <span>Bạn Sẽ Học Được Gì Trong Khóa Học Này</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm sm:text-base text-[#3F3F49]">
              <div className="flex items-start gap-3.5 p-4 sm:p-5 rounded-2xl bg-[#F8FAFC] border border-slate-100 hover:border-slate-200 transition-colors">
                <span className="material-symbols-outlined text-emerald-600 text-xl mt-0.5 shrink-0">check_circle</span>
                <span>Làm chủ phân rã hệ thống Monolith phức tạp sang Microservices theo Domain-Driven Design (DDD).</span>
              </div>
              <div className="flex items-start gap-3.5 p-4 sm:p-5 rounded-2xl bg-[#F8FAFC] border border-slate-100 hover:border-slate-200 transition-colors">
                <span className="material-symbols-outlined text-emerald-600 text-xl mt-0.5 shrink-0">check_circle</span>
                <span>Xử lý Transaction phân tán bằng Saga Orchestration, ngăn chặn tình trạng dữ liệu mồ côi (Ghost Records).</span>
              </div>
              <div className="flex items-start gap-3.5 p-4 sm:p-5 rounded-2xl bg-[#F8FAFC] border border-slate-100 hover:border-slate-200 transition-colors">
                <span className="material-symbols-outlined text-emerald-600 text-xl mt-0.5 shrink-0">check_circle</span>
                <span>Ứng dụng Transactional Outbox Pattern và Debezium CDC đảm bảo giao tiếp tin cậy qua Kafka.</span>
              </div>
              <div className="flex items-start gap-3.5 p-4 sm:p-5 rounded-2xl bg-[#F8FAFC] border border-slate-100 hover:border-slate-200 transition-colors">
                <span className="material-symbols-outlined text-emerald-600 text-xl mt-0.5 shrink-0">check_circle</span>
                <span>Tối ưu hóa bộ nhớ đệm đa tầng Redis, chống bão Cache Stampede và đảm bảo độ trễ p99 dưới 15ms.</span>
              </div>
              <div className="flex items-start gap-3.5 p-4 sm:p-5 rounded-2xl bg-[#F8FAFC] border border-slate-100 hover:border-slate-200 transition-colors">
                <span className="material-symbols-outlined text-emerald-600 text-xl mt-0.5 shrink-0">check_circle</span>
                <span>Giám sát phân tán toàn diện với OpenTelemetry, Grafana, Jaeger và Prometheus.</span>
              </div>
              <div className="flex items-start gap-3.5 p-4 sm:p-5 rounded-2xl bg-[#F8FAFC] border border-slate-100 hover:border-slate-200 transition-colors">
                <span className="material-symbols-outlined text-emerald-600 text-xl mt-0.5 shrink-0">check_circle</span>
                <span>Thực hành hoàn chỉnh 14 bài Lab trên Docker Compose và môi trường Kubernetes cục bộ.</span>
              </div>
            </div>
          </div>

          {/* 2. Kỹ năng đạt được & Công cụ sẽ học */}
          <div className="pt-6 border-t border-[#ECECF1] grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-3">
              <h4 className="font-bold text-xs sm:text-sm uppercase tracking-wider text-[#6E6E7A]">Kỹ Năng Đạt Được</h4>
              <div className="flex flex-wrap gap-2">
                <span className="px-3.5 py-1.5 rounded-xl bg-[#FDECEB] text-[#E5382E] text-xs sm:text-sm font-bold font-mono">Microservices</span>
                <span className="px-3.5 py-1.5 rounded-xl bg-slate-100 text-[#0E1424] text-xs sm:text-sm font-semibold">Saga Pattern</span>
                <span className="px-3.5 py-1.5 rounded-xl bg-slate-100 text-[#0E1424] text-xs sm:text-sm font-semibold">Event Sourcing</span>
                <span className="px-3.5 py-1.5 rounded-xl bg-slate-100 text-[#0E1424] text-xs sm:text-sm font-semibold">CQRS</span>
                <span className="px-3.5 py-1.5 rounded-xl bg-slate-100 text-[#0E1424] text-xs sm:text-sm font-semibold">Outbox Pattern</span>
                <span className="px-3.5 py-1.5 rounded-xl bg-slate-100 text-[#0E1424] text-xs sm:text-sm font-semibold">Domain-Driven Design</span>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="font-bold text-xs sm:text-sm uppercase tracking-wider text-[#6E6E7A]">Công Cụ &amp; Công Nghệ Thực Chiến</h4>
              <div className="flex flex-wrap gap-2">
                <span className="px-3.5 py-1.5 rounded-xl bg-slate-100 text-[#0E1424] text-xs sm:text-sm font-mono font-semibold">Apache Kafka</span>
                <span className="px-3.5 py-1.5 rounded-xl bg-slate-100 text-[#0E1424] text-xs sm:text-sm font-mono font-semibold">Docker Compose</span>
                <span className="px-3.5 py-1.5 rounded-xl bg-slate-100 text-[#0E1424] text-xs sm:text-sm font-mono font-semibold">PostgreSQL</span>
                <span className="px-3.5 py-1.5 rounded-xl bg-slate-100 text-[#0E1424] text-xs sm:text-sm font-mono font-semibold">Redis Cluster</span>
                <span className="px-3.5 py-1.5 rounded-xl bg-slate-100 text-[#0E1424] text-xs sm:text-sm font-mono font-semibold">OpenTelemetry</span>
                <span className="px-3.5 py-1.5 rounded-xl bg-slate-100 text-[#0E1424] text-xs sm:text-sm font-mono font-semibold">Spring Boot 3.2</span>
              </div>
            </div>
          </div>

          {/* 3. Yêu cầu tiên quyết */}
          <div className="pt-6 border-t border-[#ECECF1] space-y-2 text-sm sm:text-base text-[#555562]">
            <h4 className="font-bold uppercase tracking-wider text-xs sm:text-sm text-[#0E1424]">Yêu Cầu Tiên Quyết</h4>
            <ul className="list-disc pl-5 space-y-1.5 leading-relaxed">
              <li>Có kiến thức nền tảng vững chắc về lập trình hướng đối tượng (Java, Go, C# hoặc TypeScript).</li>
              <li>Hiểu cơ bản về CSDL quan hệ (SQL, Index, Transaction ACID) và giao thức HTTP/REST API.</li>
              <li>Máy tính có cài đặt Docker và tối thiểu 8GB RAM để chạy các bài thực hành Lab.</li>
            </ul>
          </div>

        </div>

        {/* Curriculum Syllabus Tree */}
        <div className="bg-white rounded-3xl border border-[#ECECF1] p-7 sm:p-10 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-extrabold text-xl sm:text-2xl text-[#0E1424]">Đề Cương &amp; Giáo Trình Chi Tiết</h3>
              <p className="text-sm sm:text-base text-[#6E6E7A] mt-1">5 Chương Mục • 24 Bài Học (Video &amp; Reading) • 14 Bài Thực Hành Lab • 1 Bài Thi Đánh Giá</p>
            </div>
            <span className="badge badge-green text-xs sm:text-[13px] font-mono font-bold px-3.5 py-1.5 whitespace-nowrap shrink-0 self-start sm:self-auto">BÀI HỌC CÓ NHÃN ĐƯỢC HỌC THỬ MIỄN PHÍ</span>
          </div>

          <div className="space-y-4">
            
            {/* Module 1 */}
            <div className="rounded-2xl border border-[#ECECF1] overflow-hidden">
              <div className="bg-[#F8FAFC] p-4 sm:p-5 flex items-center justify-between font-bold text-[#0E1424] text-base sm:text-lg">
                <div className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-[#E5382E] text-xl">folder</span>
                  <span>Chương 1: Nền Tảng &amp; Phân Rã Domain-Driven Design (DDD)</span>
                </div>
                <span className="text-[#6E6E7A] font-mono text-xs sm:text-sm">3 bài học • 4h 15m</span>
              </div>
              <div className="divide-y divide-[#ECECF1] bg-white text-sm sm:text-base">
                {/* 1.1 Video Free Preview */}
                <div className="p-4 sm:p-4.5 flex items-center justify-between hover:bg-[#F8FAFC] transition-colors">
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-emerald-600 text-lg sm:text-xl">play_circle</span>
                    <span className="font-medium text-[#17171C]">1.1. Strategic Design: Bounded Contexts &amp; Subdomains</span>
                    <span className="badge badge-green text-xs font-mono font-bold px-2 py-0.5">VIDEO • HỌC THỬ</span>
                  </div>
                  <div className="flex items-center gap-4 font-mono text-xs sm:text-sm shrink-0">
                    <span className="text-[#6E6E7A]">18:20</span>
                    <a href="learn-player.html?preview=1" className="text-[#E5382E] font-bold hover:underline cursor-pointer">Học thử</a>
                  </div>
                </div>
                {/* 1.2 Reading Free Preview */}
                <div className="p-4 sm:p-4.5 flex items-center justify-between hover:bg-[#F8FAFC] transition-colors">
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-blue-600 text-lg sm:text-xl">article</span>
                    <span className="font-medium text-[#17171C]">1.2. Hướng dẫn thiết lập Aggregate Roots &amp; Consistency Boundaries</span>
                    <span className="badge badge-blue text-xs font-mono font-bold px-2 py-0.5">BÀI ĐỌC • HỌC THỬ</span>
                  </div>
                  <div className="flex items-center gap-4 font-mono text-xs sm:text-sm shrink-0">
                    <span className="text-[#6E6E7A]">15 phút đọc</span>
                    <button onClick={(e) => { try { (new Function('event', 'e', "openFreeReadingModal('1.2. Hướng dẫn thiết lập Aggregate Roots & Consistency Boundaries')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-blue-600 font-bold hover:underline cursor-pointer">Đọc thử</button>
                  </div>
                </div>
                {/* 1.3 Locked Lesson */}
                <div className="p-4 sm:p-4.5 flex items-center justify-between hover:bg-[#F8FAFC] text-[#6E6E7A] cursor-pointer transition-colors" onClick={(e) => { try { (new Function('event', 'e', "openLockedLessonModal('1.3. Triển khai Domain Events với Spring Boot 3', 'video')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }}>
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-slate-400 text-lg">lock</span>
                    <span>1.3. Triển khai Domain Events với Spring Boot 3</span>
                  </div>
                  <span className="font-mono text-xs sm:text-sm shrink-0">28:10</span>
                </div>
                {/* Attachment */}
                <div className="p-3.5 bg-slate-50/70 flex items-center justify-between text-xs sm:text-sm text-[#6E6E7A]">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-base text-[#E5382E]">attach_file</span>
                    <span>Slide_DDD_Strategic_Design.pdf (12.4 MB)</span>
                  </div>
                  <span className="text-slate-400">Tài liệu kèm theo</span>
                </div>
              </div>
            </div>

            {/* Module 2 */}
            <div className="rounded-2xl border border-[#ECECF1] overflow-hidden">
              <div className="bg-[#F8FAFC] p-4 sm:p-5 flex items-center justify-between font-bold text-[#0E1424] text-base sm:text-lg">
                <div className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-[#E5382E] text-xl">folder</span>
                  <span>Chương 2: Giao Tiếp Bất Đồng Bộ &amp; Apache Kafka</span>
                </div>
                <span className="text-[#6E6E7A] font-mono text-xs sm:text-sm">4 bài học • 6h 30m</span>
              </div>
              <div className="divide-y divide-[#ECECF1] bg-white text-sm sm:text-base">
                {/* 2.1 Locked Video */}
                <div className="p-4 sm:p-4.5 flex items-center justify-between hover:bg-[#F8FAFC] text-[#6E6E7A] cursor-pointer transition-colors" onClick={(e) => { try { (new Function('event', 'e', "openLockedLessonModal('2.1. Kafka Partitioning, Ordering Guarantees & Consumer Lag', 'video')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }}>
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-slate-400 text-lg">lock</span>
                    <span>2.1. Kafka Partitioning, Ordering Guarantees &amp; Consumer Lag</span>
                  </div>
                  <span className="font-mono text-xs sm:text-sm shrink-0">35:00</span>
                </div>
                {/* 2.2 Reading Free Preview */}
                <div className="p-4 sm:p-4.5 flex items-center justify-between hover:bg-[#F8FAFC] transition-colors">
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-blue-600 text-lg sm:text-xl">article</span>
                    <span className="font-medium text-[#17171C]">2.2. Tài liệu chuẩn bị môi trường Docker Compose 3 Kafka Brokers</span>
                    <span className="badge badge-blue text-xs font-mono font-bold px-2 py-0.5">BÀI ĐỌC • HỌC THỬ</span>
                  </div>
                  <div className="flex items-center gap-4 font-mono text-xs sm:text-sm shrink-0">
                    <span className="text-[#6E6E7A]">10 phút đọc</span>
                    <button onClick={(e) => { try { (new Function('event', 'e', "openFreeReadingModal('2.2. Tài liệu chuẩn bị môi trường Docker Compose 3 Kafka Brokers')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-blue-600 font-bold hover:underline cursor-pointer">Đọc thử</button>
                  </div>
                </div>
                {/* Quiz Module 2 (Locked) */}
                <div className="p-4 sm:p-4.5 flex items-center justify-between hover:bg-[#F8FAFC] text-[#6E6E7A] cursor-pointer transition-colors" onClick={(e) => { try { (new Function('event', 'e', "openLockedLessonModal('Bài kiểm tra trắc nghiệm Chương 2: Kafka & Message Broker', 'quiz')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }}>
                  <div className="flex items-center gap-3 text-amber-800">
                    <span className="material-symbols-outlined text-slate-400 text-lg">lock</span>
                    <span>Bài kiểm tra trắc nghiệm Chương 2 (15 câu hỏi)</span>
                  </div>
                  <span className="badge badge-amber font-mono text-xs font-bold px-2.5 py-0.5">QUIZ</span>
                </div>
                {/* Attachment */}
                <div className="p-3.5 bg-slate-50/70 flex items-center justify-between text-xs sm:text-sm text-[#6E6E7A]">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-base text-[#E5382E]">attach_file</span>
                    <span>docker-compose-kafka-cluster.yml (4.2 KB)</span>
                  </div>
                  <span className="text-slate-400">Tài liệu kèm theo</span>
                </div>
              </div>
            </div>

            {/* Module 3 */}
            <div className="rounded-2xl border border-[#ECECF1] overflow-hidden">
              <div className="bg-[#F8FAFC] p-4 sm:p-5 flex items-center justify-between font-bold text-[#0E1424] text-base sm:text-lg">
                <div className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-[#E5382E] text-xl">folder</span>
                  <span>Chương 3: Distributed Transactions &amp; Saga Pattern</span>
                </div>
                <span className="text-[#6E6E7A] font-mono text-xs sm:text-sm">5 bài học • 8h 45m</span>
              </div>
              <div className="divide-y divide-[#ECECF1] bg-white text-sm sm:text-base">
                {/* 3.1 Locked */}
                <div className="p-4 sm:p-4.5 flex items-center justify-between hover:bg-[#F8FAFC] text-[#6E6E7A] cursor-pointer transition-colors" onClick={(e) => { try { (new Function('event', 'e', "openLockedLessonModal('3.1. Hạn chế của 2-Phase Commit (2PC) trong Microservices', 'video')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }}>
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-slate-400 text-lg">lock</span>
                    <span>3.1. Hạn chế của 2-Phase Commit (2PC) trong Microservices</span>
                  </div>
                  <span className="font-mono text-xs sm:text-sm shrink-0">22:45</span>
                </div>
                {/* 3.2 Free Preview Video */}
                <div className="p-4 sm:p-4.5 flex items-center justify-between hover:bg-[#F8FAFC] transition-colors">
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-emerald-600 text-lg sm:text-xl">play_circle</span>
                    <span className="font-semibold text-[#17171C]">3.2. Kiến Trúc Microservices Phân Tán Chịu Tải Cao</span>
                    <span className="badge badge-green text-xs font-mono font-bold px-2 py-0.5">VIDEO • HỌC THỬ</span>
                  </div>
                  <div className="flex items-center gap-4 font-mono text-xs sm:text-sm shrink-0">
                    <span className="text-[#6E6E7A]">08:45</span>
                    <a href="learn-player.html?preview=1" className="text-[#E5382E] font-bold hover:underline cursor-pointer">Học thử</a>
                  </div>
                </div>
                {/* 3.3 Locked */}
                <div className="p-4 sm:p-4.5 flex items-center justify-between hover:bg-[#F8FAFC] text-[#6E6E7A] cursor-pointer transition-colors" onClick={(e) => { try { (new Function('event', 'e', "openLockedLessonModal('3.3. Outbox Pattern & Idempotent Consumer với Debezium CDC', 'video')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }}>
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-slate-400 text-lg">lock</span>
                    <span>3.3. Outbox Pattern &amp; Idempotent Consumer với Debezium CDC</span>
                  </div>
                  <span className="font-mono text-xs sm:text-sm shrink-0">31:15</span>
                </div>
                {/* Attachment */}
                <div className="p-3.5 bg-slate-50/70 flex items-center justify-between text-xs sm:text-sm text-[#6E6E7A]">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-base text-[#E5382E]">attach_file</span>
                    <span>Lab_Saga_Orchestration_Starter.zip (8.6 MB)</span>
                  </div>
                  <span className="text-slate-400">Mã nguồn Lab</span>
                </div>
              </div>
            </div>

            {/* Module 4 */}
            <div className="rounded-2xl border border-[#ECECF1] overflow-hidden">
              <div className="bg-[#F8FAFC] p-4 sm:p-5 flex items-center justify-between font-bold text-[#0E1424] text-base sm:text-lg">
                <div className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-[#E5382E] text-xl">folder</span>
                  <span>Chương 4: High-Throughput Distributed Caching &amp; Redis</span>
                </div>
                <span className="text-[#6E6E7A] font-mono text-xs sm:text-sm">4 bài học • 6h 15m</span>
              </div>
              <div className="divide-y divide-[#ECECF1] bg-white text-sm sm:text-base text-[#6E6E7A]">
                <div className="p-4 sm:p-4.5 flex items-center justify-between hover:bg-[#F8FAFC] cursor-pointer transition-colors" onClick={(e) => { try { (new Function('event', 'e', "openLockedLessonModal('4.1. Cache-Aside, Write-Through & Write-Behind Patterns', 'video')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }}>
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-slate-400 text-lg">lock</span>
                    <span>4.1. Cache-Aside, Write-Through &amp; Write-Behind Patterns</span>
                  </div>
                  <span className="font-mono text-xs sm:text-sm shrink-0">25:00</span>
                </div>
              </div>
            </div>

            {/* Module 5: Final Assessment */}
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/30 overflow-hidden">
              <div className="p-4 sm:p-5 flex items-center justify-between font-bold text-emerald-900 text-base sm:text-lg cursor-pointer hover:bg-emerald-50/60 transition-colors" onClick={(e) => { try { (new Function('event', 'e', "openLockedLessonModal('Bài thi đánh giá cuối khóa', 'quiz')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }}>
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-emerald-600 text-xl">quiz</span>
                  <span>Đánh Giá Cuối Khóa: Bài Thi Trắc Nghiệm Tính Giờ &amp; Cấp Chứng Chỉ</span>
                </div>
                <span className="badge badge-green font-mono text-xs sm:text-sm font-bold px-3 py-1">45 PHÚT • 80% ĐỖ</span>
              </div>
            </div>

          </div>
        </div>

        {/* Student Reviews & Ratings Section */}
        <div className="bg-white rounded-3xl border border-[#ECECF1] p-7 sm:p-10 shadow-xs space-y-8" id="reviewsContainerSection">
          
          {/* Rating Summary Header */}
          <div className="space-y-6 pb-6 border-b border-[#ECECF1]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap">
                  <h3 className="font-extrabold text-lg sm:text-xl lg:text-2xl text-[#0E1424]">Đánh Giá &amp; Nhận Xét Của Học Viên</h3>
                  <span className="badge badge-green font-mono text-xs px-2.5 py-0.5 font-bold whitespace-nowrap shrink-0">ĐÃ XÁC THỰC HỌC VIÊN</span>
                </div>
                <p className="text-xs sm:text-sm text-[#6E6E7A] mt-1">Tổng hợp từ <span className="font-bold text-[#0E1424]">1,420</span> kỹ sư đã ghi danh và học tập thực tế</p>
              </div>

              {/* Write Review Action CTA */}
              <div className="shrink-0">
                <button id="btnOpenWriteReview" onClick={(e) => { try { (new Function('event', 'e', "handleWriteReviewClick()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn w-full sm:w-auto px-5 py-2.5 sm:py-3 rounded-2xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs sm:text-sm shadow-sm flex items-center justify-center gap-2 cursor-pointer transition-all">
                  <span className="material-symbols-outlined text-base">rate_review</span>
                  <span>Viết Đánh Giá Khóa Học</span>
                </button>
              </div>
            </div>

            {/* Big Score & Star Distribution Bar */}
            <div className="p-5 sm:p-6 rounded-2xl bg-[#F8FAFC] border border-[#ECECF1] flex flex-col sm:flex-row sm:items-center gap-6 sm:gap-10">
              <div className="flex items-center gap-5 shrink-0">
                <div className="text-5xl sm:text-6xl font-black text-[#0E1424] font-mono leading-none" id="avgRatingScore">4.9</div>
                <div>
                  <div className="flex text-amber-500 text-base sm:text-lg">
                    <span className="material-symbols-outlined text-lg">star</span>
                    <span className="material-symbols-outlined text-lg">star</span>
                    <span className="material-symbols-outlined text-lg">star</span>
                    <span className="material-symbols-outlined text-lg">star</span>
                    <span className="material-symbols-outlined text-lg">star_half</span>
                  </div>
                  <div className="text-xs text-[#6E6E7A] mt-1 font-mono">1,420 đánh giá thực tế</div>
                </div>
              </div>

              {/* Distribution Bars */}
              <div className="space-y-1.5 text-xs font-mono text-[#6E6E7A] flex-1 max-w-md">
                <div className="flex items-center gap-2.5 cursor-pointer hover:text-[#0E1424]" onClick={(e) => { try { (new Function('event', 'e', "setReviewStarFilter('5')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }}>
                  <span className="w-9 font-bold">5 sao</span>
                  <div className="flex-1 h-2 bg-[#E2E8F0] rounded-full overflow-hidden">
                    <div className="h-full bg-amber-400 rounded-full" style={{"width":"88%"}}></div>
                  </div>
                  <span className="w-9 text-right font-bold">88%</span>
                </div>
                <div className="flex items-center gap-2.5 cursor-pointer hover:text-[#0E1424]" onClick={(e) => { try { (new Function('event', 'e', "setReviewStarFilter('4')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }}>
                  <span className="w-9 font-bold">4 sao</span>
                  <div className="flex-1 h-2 bg-[#E2E8F0] rounded-full overflow-hidden">
                    <div className="h-full bg-amber-400 rounded-full" style={{"width":"9%"}}></div>
                  </div>
                  <span className="w-9 text-right font-bold">9%</span>
                </div>
                <div className="flex items-center gap-2.5 cursor-pointer hover:text-[#0E1424]" onClick={(e) => { try { (new Function('event', 'e', "setReviewStarFilter('3')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }}>
                  <span className="w-9 font-bold">3 sao</span>
                  <div className="flex-1 h-2 bg-[#E2E8F0] rounded-full overflow-hidden">
                    <div className="h-full bg-amber-400 rounded-full" style={{"width":"2%"}}></div>
                  </div>
                  <span className="w-9 text-right font-bold">2%</span>
                </div>
              </div>
            </div>
          </div>

          {/* Controls: Star Filter Pills & Sorting */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm">
            {/* Filter Pills */}
            <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1 sm:pb-0" id="reviewFilterPills">
              <button onClick={(e) => { try { (new Function('event', 'e', "setReviewStarFilter('all')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} data-star="all" className="review-star-pill px-2.5 py-1.5 sm:px-3 sm:py-1.5 rounded-xl text-xs font-bold bg-[#E5382E] text-white shadow-xs cursor-pointer transition-all whitespace-nowrap shrink-0">
                Tất cả (1,420)
              </button>
              <button onClick={(e) => { try { (new Function('event', 'e', "setReviewStarFilter('5')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} data-star="5" className="review-star-pill px-2.5 py-1.5 sm:px-3 sm:py-1.5 rounded-xl text-xs font-semibold bg-[#F8FAFC] text-[#6E6E7A] hover:text-[#17171C] border border-[#ECECF1] cursor-pointer transition-all flex items-center gap-1 whitespace-nowrap shrink-0">
                <span>5</span>
                <span className="material-symbols-outlined text-xs text-amber-500">star</span>
                <span>(1,250)</span>
              </button>
              <button onClick={(e) => { try { (new Function('event', 'e', "setReviewStarFilter('4')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} data-star="4" className="review-star-pill px-2.5 py-1.5 sm:px-3 sm:py-1.5 rounded-xl text-xs font-semibold bg-[#F8FAFC] text-[#6E6E7A] hover:text-[#17171C] border border-[#ECECF1] cursor-pointer transition-all flex items-center gap-1 whitespace-nowrap shrink-0">
                <span>4</span>
                <span className="material-symbols-outlined text-xs text-amber-500">star</span>
                <span>(128)</span>
              </button>
              <button onClick={(e) => { try { (new Function('event', 'e', "setReviewStarFilter('3')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} data-star="3" className="review-star-pill px-2.5 py-1.5 sm:px-3 sm:py-1.5 rounded-xl text-xs font-semibold bg-[#F8FAFC] text-[#6E6E7A] hover:text-[#17171C] border border-[#ECECF1] cursor-pointer transition-all flex items-center gap-1 whitespace-nowrap shrink-0">
                <span>3</span>
                <span className="material-symbols-outlined text-xs text-amber-500">star</span>
                <span>(28)</span>
              </button>
              <button onClick={(e) => { try { (new Function('event', 'e', "setReviewStarFilter('2')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} data-star="2" className="review-star-pill px-2.5 py-1.5 sm:px-3 sm:py-1.5 rounded-xl text-xs font-semibold bg-[#F8FAFC] text-[#6E6E7A] hover:text-[#17171C] border border-[#ECECF1] cursor-pointer transition-all flex items-center gap-1 whitespace-nowrap shrink-0">
                <span>2</span>
                <span className="material-symbols-outlined text-xs text-amber-500">star</span>
                <span>(10)</span>
              </button>
            </div>

            {/* Sort Select */}
            <div className="flex items-center gap-2.5 shrink-0">
              <span className="text-[#6E6E7A] font-medium text-sm">Sắp xếp:</span>
              <select id="reviewSortSelect" onChange={(e) => { try { (new Function('event', 'e', "renderReviewList()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-4 py-2 bg-[#F8FAFC] border border-[#ECECF1] rounded-xl text-sm font-semibold text-[#0E1424] focus:bg-white focus:outline-none focus:border-[#E5382E] cursor-pointer">
                <option value="newest">Mới nhất</option>
                <option value="highest">Đánh giá cao nhất</option>
                <option value="lowest">Đánh giá thấp nhất</option>
              </select>
            </div>
          </div>

          {/* Reviews Dynamic List Container */}
          <div id="reviewItemsList" className="space-y-4">
            {/* Rendered via JS */}
          </div>

          {/* Reviews Pagination */}
          <div className="flex items-center justify-between pt-6 border-t border-[#ECECF1] text-sm text-[#6E6E7A]">
            <div>Trang <span className="font-bold text-[#0E1424]" id="reviewCurrentPageText">1</span> / 142</div>
            <div className="flex items-center gap-2" id="reviewPaginationBar">
              <button onClick={(e) => { try { (new Function('event', 'e', "changeReviewPage(-1)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="p-2 rounded-xl border border-[#ECECF1] hover:bg-slate-50 cursor-pointer">
                <span className="material-symbols-outlined text-base">chevron_left</span>
              </button>
              <button className="w-9 h-9 rounded-xl bg-[#E5382E] text-white font-bold text-sm">1</button>
              <button onClick={(e) => { try { (new Function('event', 'e', "changeReviewPage(1)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="w-9 h-9 rounded-xl border border-[#ECECF1] bg-white hover:bg-slate-50 font-semibold text-sm cursor-pointer">2</button>
              <button onClick={(e) => { try { (new Function('event', 'e', "changeReviewPage(2)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="w-9 h-9 rounded-xl border border-[#ECECF1] bg-white hover:bg-slate-50 font-semibold text-sm cursor-pointer">3</button>
              <span className="px-1 text-slate-400">...</span>
              <button onClick={(e) => { try { (new Function('event', 'e', "changeReviewPage(1)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="p-2 rounded-xl border border-[#ECECF1] hover:bg-slate-50 cursor-pointer">
                <span className="material-symbols-outlined text-base">chevron_right</span>
              </button>
            </div>
          </div>

        </div>

        {/* FAQ Accordion Section */}
        <div className="bg-white rounded-3xl border border-[#ECECF1] p-7 sm:p-10 shadow-xs space-y-6">
          <div className="space-y-1.5">
            <h3 className="font-extrabold text-xl sm:text-2xl text-[#0E1424]">Câu Hỏi Thường Gặp (FAQ)</h3>
            <p className="text-sm sm:text-base text-[#6E6E7A]">Những thắc mắc phổ biến trước khi đăng ký và ghi danh khóa học</p>
          </div>

          <div className="space-y-3 divide-y divide-[#ECECF1]" id="faqContainer">
            
            <div className="pt-3.5">
              <button onClick={(e) => { try { (new Function('event', 'e', "toggleFaq('faq-1')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="w-full text-left font-bold text-base sm:text-lg text-[#0E1424] flex items-center justify-between py-2 cursor-pointer">
                <span>Tôi có thể xem thử bài giảng mà chưa cần tạo tài khoản không?</span>
                <span className="material-symbols-outlined text-xl text-[#6E6E7A]" id="faqIcon-1">expand_more</span>
              </button>
              <div id="faq-1" className="hidden text-sm sm:text-base text-[#555562] pt-2 pb-3 leading-relaxed">
                Hoàn toàn được. Nền tảng StudioLMS cung cấp các bài học mẫu có nhãn Free Preview (Video và Bài đọc). Bạn có thể bấm phát thử hoặc đọc tài liệu ngay tại trang này mà không phải đăng nhập.
              </div>
            </div>

            <div className="pt-3.5">
              <button onClick={(e) => { try { (new Function('event', 'e', "toggleFaq('faq-2')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="w-full text-left font-bold text-base sm:text-lg text-[#0E1424] flex items-center justify-between py-2 cursor-pointer">
                <span>Sau khi ghi danh, tôi có bị giới hạn thời gian xem video không?</span>
                <span className="material-symbols-outlined text-xl text-[#6E6E7A]" id="faqIcon-2">expand_more</span>
              </button>
              <div id="faq-2" className="hidden text-sm sm:text-base text-[#555562] pt-2 pb-3 leading-relaxed">
                Không. Bạn được quyền truy cập trọn đời vào toàn bộ bài giảng VOD, tài liệu đính kèm, kho mã nguồn bài thực hành Lab và mọi bản cập nhật bài giảng trong tương lai.
              </div>
            </div>

            <div className="pt-3.5">
              <button onClick={(e) => { try { (new Function('event', 'e', "toggleFaq('faq-3')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="w-full text-left font-bold text-base sm:text-lg text-[#0E1424] flex items-center justify-between py-2 cursor-pointer">
                <span>Chứng chỉ số của khóa học được xác thực như thế nào?</span>
                <span className="material-symbols-outlined text-xl text-[#6E6E7A]" id="faqIcon-3">expand_more</span>
              </button>
              <div id="faq-3" className="hidden text-sm sm:text-base text-[#555562] pt-2 pb-3 leading-relaxed">
                Sau khi đạt bài thi trắc nghiệm cuối khóa, hệ thống tự động phát hành chứng chỉ PDF gắn mã UUID bất biến kèm chữ ký mật mã Ed25519. Bạn có thể tra cứu và thẩm định tính hợp lệ bất cứ lúc nào tại cổng Thẩm định chứng chỉ của nền tảng.
              </div>
            </div>

            <div className="pt-3.5">
              <button onClick={(e) => { try { (new Function('event', 'e', "toggleFaq('faq-4')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="w-full text-left font-bold text-base sm:text-lg text-[#0E1424] flex items-center justify-between py-2 cursor-pointer">
                <span>Chính sách hoàn tiền 7 ngày có điều kiện gì không?</span>
                <span className="material-symbols-outlined text-xl text-[#6E6E7A]" id="faqIcon-4">expand_more</span>
              </button>
              <div id="faq-4" className="hidden text-sm sm:text-base text-[#555562] pt-2 pb-3 leading-relaxed">
                Nếu bạn đã ghi danh và cảm thấy nội dung chưa phù hợp, bạn có thể gửi yêu cầu hoàn tiền trong vòng 7 ngày kể từ thời điểm thanh toán (với điều kiện tiến độ học tập chưa vượt quá 30%).
              </div>
            </div>

          </div>
        </div>

        {/* Related Courses Section */}
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-xl sm:text-2xl text-[#0E1424]">Khóa Học Liên Quan Cùng Chủ Đề</h3>
            <a href="index.html#catalog" className="text-sm sm:text-base text-[#E5382E] hover:underline font-bold">Xem tất cả →</a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <CourseCard
              course={{
                id: '2',
                category: 'OBSERVABILITY',
                title: 'Distributed Tracing với OpenTelemetry & Grafana',
                description: 'Truy vết vết lỗi qua hàng chục microservice với Prometheus và Jaeger UI.',
                price: 1890000,
                difficulty: 'INT',
                instructor: 'TS. Nguyễn Hoàng Nam',
                thumbnail: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&auto=format&fit=crop&q=80',
              }}
            />
            <CourseCard
              course={{
                id: '3',
                category: 'EVENT-DRIVEN',
                title: 'Nhập Môn Apache Kafka & Event-Driven Cơ Bản',
                description: 'Partitioning, Offset và Consumer Group At-Least-Once căn bản.',
                price: 0,
                difficulty: 'BEG',
                instructor: 'Kỹ sư Vũ Hải Đăng',
                thumbnail: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&auto=format&fit=crop&q=80',
              }}
            />
            <CourseCard
              course={{
                id: '4',
                category: 'POSTGRES',
                title: 'Tối Ưu Hiệu Năng CSDL PostgreSQL Triệu Bản Ghi',
                description: 'Indexing thông minh, Partitioning và Connection Pooling chịu tải cao.',
                price: 1590000,
                difficulty: 'ADV',
                instructor: 'TS. Nguyễn Hoàng Nam',
                thumbnail: 'https://images.unsplash.com/photo-1544383835-bda2bc66a55d?w=800&auto=format&fit=crop&q=80',
              }}
            />
          </div>
        </div>

      </div>

      {/* Right Column: Sticky Enrollment Card (4 Cols) */}
      <div className="lg:col-span-4 relative">
        <div className="sticky-enroll-card bg-white rounded-3xl border border-[#ECECF1] p-6 sm:p-8 shadow-lg space-y-6 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto custom-scrollbar">
          
          {/* Pricing */}
          <div className="space-y-2">
            <div className="text-xs sm:text-sm text-[#6E6E7A] uppercase font-bold tracking-wider">Học Phí Trọn Gói</div>
            <div className="flex items-baseline gap-2 sm:gap-2.5 flex-wrap">
              <span className="text-2xl sm:text-[28px] font-black font-mono text-[#E5382E] whitespace-nowrap">2,490,000 đ</span>
              <span className="text-sm sm:text-base line-through text-[#A6A6B0] font-mono whitespace-nowrap">3,500,000 đ</span>
              <span className="badge badge-red text-[11px] sm:text-xs font-bold px-2 py-0.5 whitespace-nowrap">-29%</span>
            </div>
            <div className="text-xs sm:text-sm text-emerald-600 font-medium flex items-center gap-1.5">
              <span className="material-symbols-outlined text-base">verified_user</span>
              <span>Bảo hành hoàn tiền trong 7 ngày nếu không hài lòng</span>
            </div>
          </div>

          {/* Primary Action CTA */}
          <div className="space-y-3">
            <button id="sidebarEnrollBtn" onClick={(e) => { try { (new Function('event', 'e', "handleEnrollClick()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn w-full py-2.5 px-4 rounded-2xl bg-[#E5382E] hover:bg-[#CC2E25] text-white shadow-md flex items-center justify-center gap-3 cursor-pointer transition-all">
              <span className="material-symbols-outlined text-2xl sm:text-3xl shrink-0" id="sidebarEnrollIcon">shopping_cart</span>
              <div className="flex flex-col text-left leading-tight" id="sidebarEnrollLabel">
                <span className="text-xs sm:text-sm font-extrabold tracking-tight">Ghi danh khóa học ngay</span>
                <span className="text-xs sm:text-sm font-mono font-black text-rose-100">2,490,000 đ</span>
              </div>
            </button>
            <a href="learn-player.html?preview=1" className="tactile-btn w-full py-3 rounded-2xl border border-[#ECECF1] bg-[#F8FAFC] hover:bg-slate-200 text-[#17171C] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer transition-all">
              <span className="material-symbols-outlined text-base text-[#E5382E]">play_arrow</span>
              <span>Học thử bài giảng mẫu miễn phí</span>
            </a>
          </div>

          {/* Includes Checklist */}
          <div className="pt-6 border-t border-[#ECECF1] space-y-3.5 text-sm sm:text-base text-[#3F3F49]">
            <div className="font-bold text-[#0E1424] text-base">Khóa học này bao gồm:</div>
            <div className="flex items-center gap-2.5">
              <span className="material-symbols-outlined text-emerald-600 text-lg">check</span>
              <span>48 giờ video VOD chất lượng cao 1080p</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="material-symbols-outlined text-emerald-600 text-lg">check</span>
              <span>14 bài Lab thực hành với Docker Compose &amp; Kafka</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="material-symbols-outlined text-emerald-600 text-lg">check</span>
              <span>Quyền truy cập phòng thi trắc nghiệm không giới hạn</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="material-symbols-outlined text-emerald-600 text-lg">check</span>
              <span>Chứng chỉ số có chữ ký mật mã Ed25519</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="material-symbols-outlined text-emerald-600 text-lg">check</span>
              <span>Quyền truy cập vĩnh viễn trên Web và Mobile</span>
            </div>
          </div>

        </div>
      </div>

    </div>
  </main>


  
{/* ================= FREE READING PREVIEW MODAL ================= */}

  
<div id="readingPreviewModal" className="lms-modal hidden fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
    <div className="bg-white rounded-3xl border border-[#ECECF1] shadow-2xl w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden animate-pop-in">
      <div className="p-5 sm:p-6 border-b border-[#ECECF1] flex items-center justify-between bg-[#F8FAFC]">
        <div className="flex items-center gap-3">
          <span className="material-symbols-outlined text-blue-600 text-2xl">article</span>
          <h3 className="font-bold text-base sm:text-lg text-[#0E1424] truncate" id="readingPreviewTitle">Tài Liệu Hướng Dẫn Kỹ Thuật (Học Thử)</h3>
        </div>
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('readingPreviewModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-[#6E6E7A] hover:text-[#17171C] p-1.5 cursor-pointer">
          <span className="material-symbols-outlined text-2xl">close</span>
        </button>
      </div>

      <div className="p-6 sm:p-8 overflow-y-auto custom-scrollbar space-y-5 text-sm sm:text-base leading-relaxed text-[#3F3F49]">
        <div className="p-4 bg-blue-50 rounded-2xl border border-blue-100 text-blue-900 flex items-center justify-between flex-wrap gap-2">
          <span className="font-bold text-sm sm:text-base">Chế độ xem thử tài liệu miễn phí cho khách vãng lai</span>
          <span className="badge badge-blue font-mono font-bold text-xs px-3 py-1">FREE PREVIEW</span>
        </div>

        <h2 className="text-lg sm:text-xl font-extrabold text-[#0E1424]">Nguyên Tắc Thiết Kế Aggregate Roots &amp; Ranh Giới Tính Nhất Quán</h2>
        <p>
          Trong kiến trúc hướng miền (Domain-Driven Design), <strong>Aggregate</strong> là một tập hợp các Entity và Value Object liên quan chặt chẽ với nhau, được bao bọc bởi một ranh giới tính nhất quán (Consistency Boundary).
        </p>

        <div className="p-4 sm:p-5 bg-slate-900 text-slate-100 rounded-2xl font-mono text-xs sm:text-sm space-y-1.5 overflow-x-auto">
          <div className="text-emerald-400">// Khai báo Aggregate Root chuẩn Java/Spring Boot</div>
          <div>public class Order extends AggregateRoot&lt;OrderId&gt; &#123;</div>
          <div className="pl-4">private OrderStatus status;</div>
          <div className="pl-4">private List&lt;OrderLineItem&gt; lineItems;</div>
          <div className="pl-4">public void cancel() &#123;</div>
          <div className="pl-8">if (this.status != OrderStatus.PENDING) throw new IllegalStateException();</div>
          <div className="pl-8">this.status = OrderStatus.CANCELLED;</div>
          <div className="pl-8">registerEvent(new OrderCancelledEvent(this.id));</div>
          <div className="pl-4">&#125;</div>
          <div>&#125;</div>
        </div>

        <h3 className="font-bold text-base sm:text-lg text-[#0E1424]">Quy Tắc Bất Biến (Invariant):</h3>
        <p>
          Mọi truy cập và thay đổi trạng thái bên trong Aggregate bắt buộc phải đi qua đối tượng gốc <em>Aggregate Root</em>. Tuyệt đối không để dịch vụ bên ngoài tham chiếu trực tiếp đến các Entity con bên trong.
        </p>
      </div>

      <div className="p-5 sm:p-6 border-t border-[#ECECF1] bg-[#F8FAFC] flex flex-col sm:flex-row items-center justify-between gap-4">
        <span className="text-xs sm:text-sm text-[#6E6E7A] text-center sm:text-left">Bạn muốn mở khóa toàn bộ 24 bài đọc và video chuyên sâu?</span>
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('readingPreviewModal'); openEnrollModal();")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn w-full sm:w-auto px-6 py-3 rounded-2xl bg-[#E5382E] text-white font-bold text-sm sm:text-base shadow-sm hover:bg-[#CC2E25] cursor-pointer">
          Ghi Danh Ngay
        </button>
      </div>
    </div>
  </div>


  
{/* ================= LOCKED CONTENT MODAL ================= */}

  
<div id="lockedContentModal" className="lms-modal hidden fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
    <div className="bg-white rounded-3xl border border-[#ECECF1] shadow-2xl w-full max-w-lg p-7 sm:p-9 space-y-6 animate-pop-in text-center">
      <div className="w-16 h-16 rounded-2xl bg-slate-100 text-[#0E1424] flex items-center justify-center mx-auto border border-slate-200 shadow-xs">
        <span className="material-symbols-outlined text-3xl text-amber-600">lock</span>
      </div>
      <div className="space-y-2">
        <h3 className="text-lg sm:text-xl font-bold text-[#0E1424]">Nội Dung Thuộc Chương Trình Học Viên</h3>
        <p className="text-sm sm:text-base text-[#6E6E7A] leading-relaxed">
          Bài học <strong className="text-[#0E1424]" id="lockedLessonTitle">Bài học chuyên sâu</strong> (<span id="lockedLessonType">Video bài giảng</span>) dành riêng cho học viên chính thức đã ghi danh khóa học.
        </p>
      </div>

      <div className="p-4 sm:p-5 bg-amber-50 rounded-2xl border border-amber-200 text-xs sm:text-sm text-amber-900 text-left space-y-2">
        <div className="font-bold flex items-center gap-2 text-amber-950 text-sm">
          <span className="material-symbols-outlined text-base">stars</span>
          <span>Đặc quyền khi ghi danh:</span>
        </div>
        <div>• Mở khóa toàn bộ 48 giờ video VOD &amp; bài tập Lab thực hành</div>
        <div>• Tham gia thi trắc nghiệm tính giờ &amp; cấp chứng chỉ Ed25519</div>
        <div>• Hỏi đáp trực tiếp 1-1 cùng TS. Nguyễn Hoàng Nam</div>
      </div>

      <div className="flex flex-col gap-3 pt-2">
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('lockedContentModal'); openEnrollModal();")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn w-full py-2.5 px-4 rounded-2xl bg-[#E5382E] text-white shadow-sm hover:bg-[#CC2E25] cursor-pointer flex items-center justify-center gap-3">
          <span className="material-symbols-outlined text-2xl shrink-0">shopping_cart</span>
          <div className="flex flex-col text-left leading-tight">
            <span className="text-xs sm:text-sm font-extrabold tracking-tight">Ghi danh khóa học ngay</span>
            <span className="text-xs font-mono font-black text-rose-100">2,490,000 đ</span>
          </div>
        </button>
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('lockedContentModal'); openLoginModal();")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn w-full py-3 rounded-2xl border border-[#ECECF1] bg-white text-[#17171C] font-semibold text-sm hover:bg-slate-50 cursor-pointer">
          Đã có tài khoản? Đăng nhập ngay
        </button>
      </div>
    </div>
  </div>


  
{/* ================= ENROLLMENT CONFIRMATION MODAL ================= */}

  
<div id="enrollModal" className="lms-modal hidden fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
    <div className="bg-white rounded-3xl border border-[#ECECF1] shadow-2xl w-full max-w-lg p-7 sm:p-9 space-y-6 animate-pop-in">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5 text-[#E5382E]">
          <span className="material-symbols-outlined text-2xl">shopping_cart_checkout</span>
          <h3 className="font-bold text-lg sm:text-xl text-[#0E1424]">Xác Nhận Ghi Danh Khóa Học</h3>
        </div>
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('enrollModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-[#6E6E7A] hover:text-[#17171C] p-1.5 cursor-pointer">
          <span className="material-symbols-outlined text-2xl">close</span>
        </button>
      </div>

      <div className="p-4 sm:p-5 bg-[#F8FAFC] rounded-2xl border border-[#ECECF1] space-y-2 text-sm">
        <div className="font-bold text-base text-[#0E1424]">Thiết Kế Kiến Trúc Microservices Chịu Tải Cao</div>
        <div className="text-[#6E6E7A]">Giảng viên: TS. Nguyễn Hoàng Nam</div>
        <div className="flex items-center justify-between pt-3 border-t border-[#ECECF1] font-mono">
          <span className="font-semibold text-[#0E1424]">Tổng thanh toán:</span>
          <span className="text-xl sm:text-2xl font-black text-[#E5382E] whitespace-nowrap">2,490,000 đ</span>
        </div>
      </div>

      <div className="space-y-2.5 text-sm">
        <label className="block font-bold text-[#17171C]">Phương thức thanh toán</label>
        <div className="grid grid-cols-2 gap-3">
          <label className="p-3.5 rounded-xl border border-[#E5382E] bg-[#FDECEB] text-[#E5382E] font-bold flex items-center gap-2.5 cursor-pointer">
            <input type="radio" name="paymentMethod" checked="" className="text-[#E5382E] focus:ring-[#E5382E]" />
            <span>Chuyển Khoản QR</span>
          </label>
          <label className="p-3.5 rounded-xl border border-[#ECECF1] bg-white text-[#17171C] font-semibold flex items-center gap-2.5 cursor-pointer hover:bg-slate-50">
            <input type="radio" name="paymentMethod" className="text-[#E5382E] focus:ring-[#E5382E]" />
            <span>Thẻ Visa/Master</span>
          </label>
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-3">
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('enrollModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-5 py-3 rounded-2xl border border-[#ECECF1] text-sm font-semibold text-[#6E6E7A] hover:bg-slate-50 cursor-pointer">Hủy</button>
        <button onClick={(e) => { try { (new Function('event', 'e', "confirmEnrollment()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-6 py-3 rounded-2xl bg-[#E5382E] text-white font-bold text-sm sm:text-base shadow-sm hover:bg-[#CC2E25] cursor-pointer">
          Xác Nhận &amp; Vào Học Ngay
        </button>
      </div>
    </div>
  </div>


  
{/* ================= MODAL: COURSE REVIEW ================= */}

  
<div id="courseReviewModal" className="lms-modal hidden fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
    <div className="bg-white rounded-3xl border border-[#ECECF1] shadow-2xl w-full max-w-xl p-7 sm:p-9 space-y-6 animate-pop-in">
      <div className="flex items-center justify-between pb-4 border-b border-[#ECECF1]">
        <div className="flex items-center gap-2.5 text-[#E5382E]">
          <span className="material-symbols-outlined text-2xl">star_rate</span>
          <h3 className="font-bold text-lg sm:text-xl text-[#0E1424]" id="reviewModalTitle">Viết Đánh Giá Khóa Học</h3>
        </div>
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('courseReviewModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-[#6E6E7A] hover:text-[#17171C] p-1.5 cursor-pointer">
          <span className="material-symbols-outlined text-2xl">close</span>
        </button>
      </div>

      <div className="space-y-5 text-sm">
        {/* Interactive Star Selector */}
        <div className="space-y-2">
          <label className="block font-bold text-base text-[#17171C]">
            Chọn số sao đánh giá chất lượng <span className="text-[#E5382E]">*</span>
          </label>
          <div className="flex items-center gap-2" id="starPickerContainer">
            <button type="button" onClick={(e) => { try { (new Function('event', 'e', "setReviewRating(1)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} onMouseenter={(e) => { try { (new Function('event', 'e', "previewStars(1)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} onMouseleave={(e) => { try { (new Function('event', 'e', "resetStarPreview()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="star-btn p-1.5 text-slate-300 hover:text-amber-500 cursor-pointer transition-colors" data-star="1">
              <span className="material-symbols-outlined text-3xl">star</span>
            </button>
            <button type="button" onClick={(e) => { try { (new Function('event', 'e', "setReviewRating(2)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} onMouseenter={(e) => { try { (new Function('event', 'e', "previewStars(2)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} onMouseleave={(e) => { try { (new Function('event', 'e', "resetStarPreview()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="star-btn p-1.5 text-slate-300 hover:text-amber-500 cursor-pointer transition-colors" data-star="2">
              <span className="material-symbols-outlined text-3xl">star</span>
            </button>
            <button type="button" onClick={(e) => { try { (new Function('event', 'e', "setReviewRating(3)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} onMouseenter={(e) => { try { (new Function('event', 'e', "previewStars(3)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} onMouseleave={(e) => { try { (new Function('event', 'e', "resetStarPreview()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="star-btn p-1.5 text-slate-300 hover:text-amber-500 cursor-pointer transition-colors" data-star="3">
              <span className="material-symbols-outlined text-3xl">star</span>
            </button>
            <button type="button" onClick={(e) => { try { (new Function('event', 'e', "setReviewRating(4)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} onMouseenter={(e) => { try { (new Function('event', 'e', "previewStars(4)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} onMouseleave={(e) => { try { (new Function('event', 'e', "resetStarPreview()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="star-btn p-1.5 text-slate-300 hover:text-amber-500 cursor-pointer transition-colors" data-star="4">
              <span className="material-symbols-outlined text-3xl">star</span>
            </button>
            <button type="button" onClick={(e) => { try { (new Function('event', 'e', "setReviewRating(5)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} onMouseenter={(e) => { try { (new Function('event', 'e', "previewStars(5)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} onMouseleave={(e) => { try { (new Function('event', 'e', "resetStarPreview()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="star-btn p-1.5 text-slate-300 hover:text-amber-500 cursor-pointer transition-colors" data-star="5">
              <span className="material-symbols-outlined text-3xl">star</span>
            </button>
            <span className="ml-3 font-mono font-bold text-base text-[#0E1424]" id="selectedRatingText">Chưa chọn</span>
          </div>
          <div id="starErrorMsg" className="hidden text-xs text-[#E5382E] font-medium flex items-center gap-1.5">
            <span className="material-symbols-outlined text-sm">error</span>
            <span>Vui lòng chọn số sao đánh giá (từ 1 đến 5 sao) trước khi gửi.</span>
          </div>
        </div>

        {/* Review Text Area */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="block font-bold text-base text-[#17171C]">Nội dung nhận xét chi tiết</label>
            <span className="text-xs text-[#6E6E7A]">(Tùy chọn)</span>
          </div>
          <textarea id="reviewCommentInput" rows="4" placeholder="Chia sẻ cảm nhận của bạn về chất lượng video, bài tập Lab thực hành và sự hỗ trợ của giảng viên..." className="w-full p-4 rounded-2xl border border-[#ECECF1] bg-[#F8FAFC] text-sm text-[#0E1424] focus:bg-white focus:outline-none focus:border-[#E5382E] transition-all leading-relaxed"></textarea>
          <div className="text-xs text-[#A6A6B0]">Nhận xét của bạn sẽ được hiển thị công khai để giúp các kỹ sư khác tham khảo.</div>
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-4 border-t border-[#ECECF1]">
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('courseReviewModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-5 py-3 rounded-2xl border border-[#ECECF1] text-sm font-semibold text-[#6E6E7A] hover:bg-slate-50 cursor-pointer">
          Hủy Bỏ
        </button>
        <button onClick={(e) => { try { (new Function('event', 'e', "submitReviewForm()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-6 py-3 rounded-2xl bg-[#E5382E] text-white font-bold text-sm sm:text-base shadow-sm hover:bg-[#CC2E25] cursor-pointer">
          Gửi Đánh Giá Ngay
        </button>
      </div>
    </div>
  </div>


  
{/* ================= MODAL: DELETE REVIEW CONFIRMATION ================= */}

  
<div id="deleteReviewModal" className="lms-modal hidden fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
    <div className="bg-white rounded-3xl border border-rose-200 shadow-2xl w-full max-w-md p-7 sm:p-8 space-y-5 animate-pop-in text-center">
      <div className="w-14 h-14 rounded-2xl bg-rose-50 text-[#E5382E] flex items-center justify-center mx-auto border border-rose-200 shadow-xs">
        <span className="material-symbols-outlined text-3xl">delete_forever</span>
      </div>
      <div className="space-y-1.5">
        <h3 className="text-lg sm:text-xl font-bold text-[#0E1424]">Xác Nhận Xóa Đánh Giá?</h3>
        <p className="text-sm text-[#6E6E7A] leading-relaxed">
          Nhận xét và số sao của bạn sẽ bị gỡ bỏ vĩnh viễn khỏi khóa học. Điểm đánh giá trung bình sẽ được hệ thống tính toán lại.
        </p>
      </div>
      <div className="flex items-center gap-3 pt-2">
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('deleteReviewModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="flex-1 py-3 rounded-2xl border border-[#ECECF1] text-sm font-semibold text-[#6E6E7A] hover:bg-slate-50 cursor-pointer">
          Hủy Bỏ
        </button>
        <button onClick={(e) => { try { (new Function('event', 'e', "confirmDeleteReview()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn flex-1 py-3 rounded-2xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-sm shadow-sm cursor-pointer">
          Xác Nhận Xóa
        </button>
      </div>
    </div>
  </div>


  
{/* Shared Global JS Components */}

  



  
{/* Course Detail Interactive Scripts */}

  







    </div>
  );
}
