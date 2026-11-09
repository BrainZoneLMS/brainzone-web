import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Header from '../../components/common/Header';
import '../../styles/certificate-verify.css';
import { useAuth, useAssessment } from '../../hooks';

export default function CertificateVerifyPage() {
  const navigate = useNavigate();

  // Hook thông tin xác thực & profile
  const { user, isAuthenticated, logout, getRoleRedirectPath } = useAuth();
  const displayName = user?.fullName || 'Tài khoản';
  const initials = displayName.split(' ').filter(Boolean).map(w => w[0]).slice(-2).join('').toUpperCase() || 'HV';

  // Hook tích hợp Assessment Service (xác minh chữ ký số chứng chỉ Ed25519)
  const { fetchQuiz } = useAssessment();

  useEffect(() => {
    const scriptEl = document.createElement('script');
    scriptEl.src = '/scripts/CertificateVerifyPage.js';
    document.body.appendChild(scriptEl);
    return () => {
      scriptEl.remove();
    };
  }, []);

  return (
    <div className="certificateverifypage-wrapper">


  
{/* ================= TOP GLOBAL NAVIGATION HEADER ================= */}
<Header activeNav="certificate" />


  
{/* ================= BREADCRUMB & SIMULATOR TOOLBAR ================= */}

  
<div className="bg-white border-b border-[#ECECF1] py-3.5 sm:py-4 text-sm sm:text-base">
    <div className="wrap flex flex-col md:flex-row md:items-center justify-between gap-3 text-[#6E6E7A]">
      <div className="flex items-center gap-2.5 flex-wrap">
        <a href="index.html" className="hover:text-[#E5382E] font-medium transition-colors">Trang chủ</a>
        <span>/</span>
        <span className="text-[#0E1424] font-bold">Cổng Thẩm Định Chứng Chỉ Số</span>
      </div>
      <div className="flex items-center gap-2.5 text-xs sm:text-sm flex-wrap">
        <span className="font-semibold text-[#0E1424] flex items-center gap-1">
          <span className="material-symbols-outlined text-base text-[#E5382E]">science</span>
          <span>Dữ liệu mẫu kiểm thử:</span>
        </span>
        <button onClick={(e) => { try { (new Function('event', 'e', "setSampleCert('valid')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-semibold transition-colors flex items-center gap-1 cursor-pointer border border-emerald-200">
          <span className="material-symbols-outlined text-sm">check_circle</span>
          <span>Hợp lệ</span>
        </button>
        <button onClick={(e) => { try { (new Function('event', 'e', "setSampleCert('incomplete')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-3 py-1.5 rounded-xl bg-amber-50 text-amber-700 hover:bg-amber-100 font-semibold transition-colors flex items-center gap-1 cursor-pointer border border-amber-200">
          <span className="material-symbols-outlined text-sm">pending_actions</span>
          <span>Chưa đủ điều kiện</span>
        </button>
        <button onClick={(e) => { try { (new Function('event', 'e', "setSampleCert('notfound')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 font-semibold transition-colors flex items-center gap-1 cursor-pointer border border-rose-200">
          <span className="material-symbols-outlined text-sm">error_outline</span>
          <span>Không tồn tại</span>
        </button>
      </div>
    </div>
  </div>


  
{/* ================= SEARCH & VERIFICATION MAIN WORKSPACE ================= */}

  
<main className="flex-1 wrap py-12 lg:py-16 w-full">
    <div className="max-w-4xl mx-auto space-y-10 sm:space-y-12">
      
      {/* Hero Header */}
      <div className="text-center space-y-4">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs sm:text-sm font-mono font-bold shadow-xs">
          <span className="material-symbols-outlined text-base">enhanced_encryption</span>
          <span>SỔ CÁI BẤT BIẾN • CHỮ KÝ MẬT MÃ ED25519</span>
        </div>
        <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-extrabold text-[#0E1424] tracking-tight leading-[1.25]">
          Xác Thực Tính Toàn Vẹn Chứng Chỉ Số
        </h1>
        <p className="text-base sm:text-lg text-[#555562] max-w-2xl mx-auto leading-relaxed">
          Tra cứu mã chứng chỉ hoặc quét mã QR để đối soát chữ ký điện tử mật mã bảo đảm tính toàn vẹn và không thể làm giả.
        </p>
      </div>

      {/* Search Input Box */}
      <div className="bg-white rounded-3xl border border-[#ECECF1] p-3 sm:p-4 shadow-sm flex flex-col sm:flex-row items-center gap-3">
        <div className="flex items-center gap-3 w-full flex-1 px-3">
          <span className="material-symbols-outlined text-[#6E6E7A] text-2xl">qr_code_scanner</span>
          <input type="text" id="certSearchCode" value="LMS-CERT-2026-8821" placeholder="Nhập mã chứng chỉ (ví dụ: LMS-CERT-2026-8821)" className="w-full py-2.5 text-base sm:text-lg font-mono bg-transparent border-0 focus:ring-0 focus:outline-none text-[#0E1424] placeholder:text-slate-400" />
        </div>
        <button onClick={(e) => { try { (new Function('event', 'e', "verifyCertificate()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn w-full sm:w-auto px-8 py-3.5 sm:py-4 rounded-2xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-extrabold text-sm sm:text-base shadow-sm flex items-center justify-center gap-2 cursor-pointer shrink-0 transition-transform active:scale-95">
          <span className="material-symbols-outlined text-lg">verified_user</span>
          <span>Thẩm Định Ngay</span>
        </button>
      </div>

      {/* CASE 1: VALID CERTIFICATE VIEW */}
      <div id="certResultCard" className="bg-white rounded-3xl border-2 border-emerald-400 p-8 sm:p-12 shadow-lg space-y-8 relative overflow-hidden animate-pop-in">
        
        {/* Top Decorative Ribbon */}
        <div className="absolute top-0 right-0 bg-emerald-500 text-white px-10 py-2 font-mono text-xs font-black tracking-widest transform translate-x-8 translate-y-4 rotate-45 shadow-sm">
          VALIDATED
        </div>

        <div className="flex items-center gap-4 border-b border-[#ECECF1] pb-6 sm:pb-8">
          <div className="w-14 sm:w-16 h-14 sm:h-16 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-3xl sm:text-4xl">verified</span>
          </div>
          <div>
            <div className="text-xs sm:text-sm font-mono font-bold text-emerald-700 tracking-wide">CHỨNG CHỈ SỐ HỢP LỆ • ED25519 VERIFIED</div>
            <div className="text-xl sm:text-2xl font-extrabold text-[#0E1424] mt-0.5">Chứng Nhận Hoàn Thành Khóa Học Chuyên Sâu</div>
          </div>
        </div>

        {/* Recipient & Course Details */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 text-sm">
          <div className="space-y-1">
            <div className="text-[#6E6E7A] font-bold text-xs uppercase tracking-wider">HỌC VIÊN ĐƯỢC CẤP</div>
            <div className="text-xl sm:text-2xl font-extrabold text-[#0E1424]">Lê Quốc Bảo</div>
            <div className="text-[#6E6E7A] font-mono text-xs">Mã định danh học viên: #STU-8821</div>
          </div>

          <div className="space-y-1">
            <div className="text-[#6E6E7A] font-bold text-xs uppercase tracking-wider">KHÓA HỌC HOÀN THÀNH</div>
            <div className="text-lg sm:text-xl font-bold text-[#E5382E] leading-snug">
              Distributed Tracing &amp; Observability với OpenTelemetry &amp; Grafana
            </div>
            <div className="text-[#6E6E7A] text-xs">Thời lượng đào tạo: 32 giờ video VOD • 10 bài Lab thực hành</div>
          </div>

          <div className="space-y-1">
            <div className="text-[#6E6E7A] font-bold text-xs uppercase tracking-wider">KẾT QUẢ KHẢO THÍ ĐÁNH GIÁ</div>
            <div className="text-base sm:text-lg font-bold font-mono text-emerald-600">92% • XẾP LOẠI XUẤT SẮC</div>
            <div className="text-[#6E6E7A] text-xs">Đạt tiêu chuẩn khảo thí độc lập StudioLMS Core CA</div>
          </div>

          <div className="space-y-1">
            <div className="text-[#6E6E7A] font-bold text-xs uppercase tracking-wider">NGÀY PHÁT HÀNH CHÍNH THỨC</div>
            <div className="text-base sm:text-lg font-bold font-mono text-[#0E1424]">18/09/2026</div>
            <div className="text-[#6E6E7A] text-xs">Ký bảo mật bởi: StudioLMS Root CA Certificate Authority</div>
          </div>
        </div>

        {/* Cryptographic Ledger Telemetry Box */}
        <div className="p-6 bg-[#0E1424] rounded-2xl text-slate-300 font-mono text-xs sm:text-sm space-y-2.5 border border-slate-800 overflow-x-auto shadow-inner">
          <div className="text-slate-400 text-xs uppercase font-bold tracking-wider">BẰNG CHỨNG MẬT MÃ BẤT BIẾN (IMMUTABLE AUDIT PROOF)</div>
          <div className="flex items-center gap-2">Mã chứng chỉ: <span className="text-emerald-400 font-bold">LMS-CERT-2026-8821</span></div>
          <div className="truncate">SHA-256 PDF Hash: <span className="text-slate-100">8c19a4e27f09312b6f481c5d9921045b8a7c2e3f19a0d4c8e7b1a2f3c4d5e6f7</span></div>
          <div className="truncate">Ed25519 Public Key: <span className="text-slate-100">ed25519_pk_9a12b3c4d5e6f7a8b9c0d1e2f3a4b5c6</span></div>
          <div className="flex items-center gap-2">Trạng thái sổ cái: <span className="text-emerald-400 font-bold">CONFIRMED (Block #184,209)</span></div>
        </div>

        {/* Download Button */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
          <div className="text-sm text-[#555562] leading-relaxed">
            Chứng chỉ này có giá trị pháp lý và xác thực toàn cầu trong hồ sơ ứng tuyển kỹ sư kiến trúc.
          </div>
          <button onClick={(e) => { try { (new Function('event', 'e', "showToast('Tải chứng chỉ', 'Đang tải file PDF có chữ ký điện tử nhúng sẵn...', 'success')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn w-full sm:w-auto px-8 py-3.5 sm:py-4 rounded-2xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-sm sm:text-base shadow-sm flex items-center justify-center gap-2 shrink-0 cursor-pointer">
            <span className="material-symbols-outlined text-lg">download</span>
            <span>Tải Bản PDF Gốc</span>
          </button>
        </div>

      </div>

      {/* CASE 2: INCOMPLETE CERTIFICATE VIEW */}
      <div id="certIncompleteView" className="hidden bg-white rounded-3xl border-2 border-amber-300 p-8 sm:p-12 shadow-lg space-y-8 animate-pop-in">
        <div className="flex items-center gap-4 border-b border-[#ECECF1] pb-6 sm:pb-8">
          <div className="w-14 sm:w-16 h-14 sm:h-16 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-200 shrink-0">
            <span className="material-symbols-outlined text-3xl sm:text-4xl">pending_actions</span>
          </div>
          <div>
            <span className="badge badge-amber font-mono text-xs font-bold px-3 py-1 rounded-md">CHƯA ĐỦ ĐIỀU KIỆN HOÀN THÀNH</span>
            <div className="text-xl sm:text-2xl font-extrabold text-[#0E1424] mt-1">Khóa Học Đang Trong Quá Trình Đào Tạo</div>
          </div>
        </div>

        <div className="space-y-4 text-sm sm:text-base text-[#3F3F49] leading-relaxed">
          <p>Học viên <strong>Lê Quốc Bảo</strong> đang tham gia khóa học <strong>Thiết Kế Kiến Trúc Microservices Chịu Tải Cao</strong> nhưng chưa đạt đủ điều kiện hoàn thành để phát hành chứng chỉ số:</p>
          <div className="space-y-3 pt-2">
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <span className="font-medium text-[#17171C]">Tiến độ xem bài giảng video (≥ 90%):</span>
              <span className="font-bold text-[#E5382E] font-mono text-base">18 / 23 Bài (Còn thiếu 5 bài)</span>
            </div>
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <span className="font-medium text-[#17171C]">Bài thi trắc nghiệm cuối khóa (≥ 80%):</span>
              <span className="badge badge-red font-mono text-xs font-bold px-3 py-1 rounded-md">CHƯA THỰC HIỆN</span>
            </div>
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <a href="learn-player.html" className="tactile-btn w-full sm:w-auto px-8 py-3.5 sm:py-4 rounded-2xl bg-[#E5382E] text-white font-bold text-sm sm:text-base shadow-sm hover:bg-[#CC2E25] cursor-pointer text-center">
            Vào Học Tiếp Khóa Học
          </a>
        </div>
      </div>

      {/* CASE 3: NOT FOUND VIEW */}
      <div id="certNotFoundView" className="hidden bg-white rounded-3xl border border-rose-200 p-8 sm:p-12 shadow-lg text-center space-y-6 animate-pop-in">
        <div className="w-20 h-20 rounded-3xl bg-rose-50 text-rose-500 flex items-center justify-center mx-auto border border-rose-200">
          <span className="material-symbols-outlined text-4xl">gpp_bad</span>
        </div>
        <div className="space-y-2">
          <h3 className="text-xl sm:text-2xl font-extrabold text-[#0E1424]">Không Tìm Thấy Mã Chứng Chỉ Trên Sổ Cái</h3>
          <p className="text-sm sm:text-base text-[#555562] max-w-lg mx-auto leading-relaxed">
            Mã xác thực bạn vừa nhập không tồn tại hoặc đã bị chỉnh sửa sai lệch so với bản ghi gốc tại StudioLMS Root CA.
          </p>
        </div>
        <div className="pt-2">
          <button onClick={(e) => { try { (new Function('event', 'e', "setSampleCert('valid')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-8 py-3.5 sm:py-4 rounded-2xl bg-[#0E1424] text-white font-extrabold text-sm sm:text-base shadow-sm hover:bg-slate-800 cursor-pointer">
            Thử Lại Với Mã Mẫu Hợp Lệ
          </button>
        </div>
      </div>

    </div>
  </main>


  
{/* ================= GLOBAL FOOTER ================= */}

  
<footer className="bg-navy-950 text-white/80 pt-16 pb-8 border-t border-white/10 mt-auto">
    <div className="wrap grid grid-cols-1 md:grid-cols-4 gap-10 pb-12">
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <img src="https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/icon-header.png" alt="StudioLMS" className="h-10 w-auto brightness-0 invert" onError={(e) => { try { (new Function('event', 'e', "this.style.display='none';this.nextElementSibling.style.display='block'")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} />
          <span style={{"display":"none"}} className="font-mono font-bold text-2xl text-white">STUDIO<span className="text-brand-500">.LMS</span></span>
        </div>
        <p className="leading-relaxed text-slate-400 text-sm">Nơi giúp bạn rèn luyện cách tư duy, học tập và phát triển mọi kỹ năng kiến trúc phần mềm chuyên sâu.</p>
        <div className="flex gap-2.5 pt-1">
          <a href="#" className="w-9 h-9 rounded-xl bg-white/10 hover:bg-[#E5382E] flex items-center justify-center transition-colors"><span className="material-symbols-outlined text-lg">public</span></a>
          <a href="#" className="w-9 h-9 rounded-xl bg-white/10 hover:bg-[#E5382E] flex items-center justify-center transition-colors"><span className="material-symbols-outlined text-lg">smart_display</span></a>
          <a href="#" className="w-9 h-9 rounded-xl bg-white/10 hover:bg-[#E5382E] flex items-center justify-center transition-colors"><span className="material-symbols-outlined text-lg">mail</span></a>
        </div>
      </div>
      <div className="space-y-2.5">
        <div className="font-bold text-white mb-3.5 text-base">Khám phá</div>
        <a href="index.html#trang-chu" className="block hover:text-white text-sm">Trang chủ</a>
        <a href="index.html#danh-sach" className="block hover:text-white text-sm">Khóa học</a>
        <a href="student-dashboard.html" className="block hover:text-white text-sm">Góc học tập</a>
        <a href="index.html#lien-he" className="block hover:text-white text-sm">Liên hệ</a>
      </div>
      <div className="space-y-2.5">
        <div className="font-bold text-white mb-3.5 text-base">Hỗ trợ &amp; Xác thực</div>
        <a href="certificate-verify.html" className="block hover:text-white text-sm font-semibold text-[#E5382E]">Thẩm định chứng chỉ</a>
        <a href="login.html" className="block hover:text-white text-sm">Đăng nhập</a>
        <a href="register.html" className="block hover:text-white text-sm">Đăng ký</a>
        <a href="forgot-password.html" className="block hover:text-white text-sm">Quên mật khẩu</a>
      </div>
      <div className="space-y-2.5">
        <div className="font-bold text-white mb-3.5 text-base">Liên hệ</div>
        <div className="flex items-center gap-2 text-sm"><span className="material-symbols-outlined text-lg">mail</span>contact@studiolms.vn</div>
        <div className="flex items-center gap-2 text-sm"><span className="material-symbols-outlined text-lg">call</span>0900 000 000</div>
        <div className="flex items-center gap-2 text-sm"><span className="material-symbols-outlined text-lg">location_on</span>TP. Hồ Chí Minh, Việt Nam</div>
      </div>
    </div>
    <div className="border-t border-white/10">
      <div className="wrap py-5 flex flex-col sm:flex-row justify-between gap-3 text-xs sm:text-sm text-slate-400">
        <span>© 2026 StudioLMS. Bảo lưu mọi quyền.</span>
        <span>Điều khoản sử dụng • Chính sách bảo mật • Sổ cái mật mã Ed25519</span>
      </div>
    </div>
  </footer>


  
{/* Shared Global Modals & JS Components */}

  



  






    </div>
  );
}
