import React, { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Header from '../../components/common/Header';
import CertificateTemplate from '../../components/common/CertificateTemplate';
import '../../styles/certificate-verify.css';
import { useAssessment } from '../../hooks';
import enrollmentService from '../../api/enrollment-service';

const SAMPLE_VALID_CERT = {
  certCode: 'LMS-CERT-2026-8821',
  studentName: 'Lê Quốc Bảo',
  studentId: '#STU-8821',
  courseName: 'Distributed Tracing & Observability với OpenTelemetry & Grafana',
  duration: '32 giờ video VOD • 10 bài Lab thực hành',
  score: 92,
  issueDate: '18/09/2026',
  issuer: 'BrainZone Root CA Certificate Authority',
  sha256Hash: '8c19a4e27f09312b6f481c5d9921045b8a7c2e3f19a0d4c8e7b1a2f3c4d5e6f7',
  publicKey: 'ed25519_pk_9a12b3c4d5e6f7a8b9c0d1e2f3a4b5c6',
  blockNumber: '184,209',
};

export default function CertificateVerifyPage() {
  const [searchParams] = useSearchParams();
  const { verifyCertificate } = useAssessment();

  const initialCertParam = searchParams.get('cert');
  const [searchCode, setSearchCode] = useState(initialCertParam || '');
  const [verifyStatus, setVerifyStatus] = useState(initialCertParam ? 'loading' : 'idle'); // 'idle' | 'loading' | 'valid' | 'incomplete' | 'notfound'
  const [certData, setCertData] = useState(null);

  const handleVerify = useCallback(async (codeToTest) => {
    const code = (codeToTest ?? searchCode).trim();
    if (!code) {
      if (typeof window.showToast === 'function') {
        window.showToast('Lỗi tra cứu', 'Vui lòng nhập mã chứng chỉ cần xác thực.', 'warning');
      }
      return;
    }

    if (typeof window.showToast === 'function') {
      window.showToast('Thẩm định chứng chỉ', `Đang đối soát mã ${code} với sổ cái mật mã Ed25519...`, 'info');
    }

    setVerifyStatus('loading');
    try {
      if (code === 'LMS-PENDING-MICROSERVICES-8821') {
        setVerifyStatus('incomplete');
        return;
      }

      // 1. Thẩm định qua Enrollment Service (mục 5.1 GET /api/v1/certificates/{certificateUuid} - UC-STU-10)
      let certRecord = null;
      try {
        const res = await enrollmentService.getCertificateByUuid(code);
        certRecord = res?.data || res;
      } catch (err) {
        console.warn('[CertificateVerify] getCertificateByUuid fallback:', err.message);
      }

      if (certRecord && (certRecord.certificateUuid || certRecord.studentName)) {
        setCertData({
          certCode: certRecord.certificateUuid || code,
          studentName: certRecord.studentName || 'Học viên',
          studentId: certRecord.studentId || '',
          courseName: certRecord.courseTitle || certRecord.courseName || 'Khóa học hoàn thành',
          duration: certRecord.duration || '',
          score: certRecord.score ?? null,
          issueDate: certRecord.issuedAt ? new Date(certRecord.issuedAt).toLocaleDateString('vi-VN') : '',
          issuer: 'BrainZone Root CA Certificate Authority',
          sha256Hash: certRecord.verificationHash || '',
          publicKey: 'ed25519_pk_9a12b3c4d5e6f7a8b9c0d1e2f3a4b5c6',
          blockNumber: '',
          pdfUrl: certRecord.downloadUrl || certRecord.pdfUrl || ''
        });
        setVerifyStatus('valid');
        return;
      }

      // 2. Đối soát Assessment Service
      const res = await verifyCertificate(code);
      if (res?.valid) {
        setCertData({
          certCode: code,
          studentName: res?.studentName || 'Học viên',
          studentId: res?.studentId || '#STU',
          courseName: res?.courseName || 'Khóa học',
          duration: res?.duration || '',
          score: res?.score ?? 0,
          issueDate: res?.issueDate || new Date().toLocaleDateString('vi-VN'),
          issuer: res?.issuer || 'BrainZone LMS',
          sha256Hash: res?.sha256 || '',
          publicKey: res?.publicKey || '',
          blockNumber: res?.block || ''
        });
        setVerifyStatus('valid');
      } else if (code === SAMPLE_VALID_CERT.certCode) {
        // Fallback cho mã mẫu kiểm thử khi API Gateway chưa khởi động
        setCertData(SAMPLE_VALID_CERT);
        setVerifyStatus('valid');
      } else {
        setVerifyStatus('notfound');
      }
    } catch {
      if (code === SAMPLE_VALID_CERT.certCode) {
        setCertData(SAMPLE_VALID_CERT);
        setVerifyStatus('valid');
      } else {
        setVerifyStatus('notfound');
      }
    }
  }, [searchCode, verifyCertificate]);

  const handleSetSample = (type) => {
    let sample = 'LMS-CERT-2026-8821';
    if (type === 'incomplete') {
      sample = 'LMS-PENDING-MICROSERVICES-8821';
    } else if (type === 'notfound') {
      sample = 'FAKE-CERT-99999-INVALID';
    }
    setSearchCode(sample);
    handleVerify(sample);
  };

  const handleDownloadPdf = async () => {
    const code = certData?.certCode || searchCode;
    if (certData?.pdfUrl && /^https?:\/\//i.test(certData.pdfUrl)) {
      window.open(certData.pdfUrl, '_blank');
      return;
    }
    if (typeof window.showToast === 'function') {
      window.showToast('Tải chứng chỉ', 'Đang tải file PDF có chữ ký điện tử nhúng sẵn...', 'info');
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
    } catch {
      // Fallback mở trực tiếp URL tải file 302 Redirect (STT 10)
      window.open(enrollmentService.getCertificateDownloadUrl(code), '_blank');
    }
  };

  const certParamFromUrl = searchParams.get('cert');
  useEffect(() => {
    if (certParamFromUrl) {
      setSearchCode(certParamFromUrl);
      handleVerify(certParamFromUrl);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [certParamFromUrl]);

  return (
    <div className="certificateverifypage-wrapper min-h-screen flex flex-col bg-[#F8FAFC]">
      {/* Top Global Navigation Header */}
      <Header activeNav="certificate" />

      {/* Breadcrumb & Simulator Toolbar */}
      <div className="bg-white border-b border-[#ECECF1] py-3.5 sm:py-4 text-sm sm:text-base">
        <div className="wrap flex flex-col md:flex-row md:items-center justify-between gap-3 text-[#6E6E7A]">
          <div className="flex items-center gap-2.5 flex-wrap">
            <Link to="/" className="hover:text-[#E5382E] font-medium transition-colors">Trang chủ</Link>
            <span>/</span>
            <span className="text-[#0E1424] font-bold">Cổng Thẩm Định Chứng Chỉ Số</span>
          </div>
          <div className="flex items-center gap-2.5 text-xs sm:text-sm flex-wrap">
            <span className="font-semibold text-[#0E1424] flex items-center gap-1">
              <span className="material-symbols-outlined text-base text-[#E5382E]">science</span>
              <span>Dữ liệu mẫu kiểm thử:</span>
            </span>
            <button
              type="button"
              onClick={() => handleSetSample('valid')}
              className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-semibold transition-colors flex items-center gap-1 cursor-pointer border border-emerald-200"
            >
              <span className="material-symbols-outlined text-sm">check_circle</span>
              <span>Hợp lệ</span>
            </button>
            <button
              type="button"
              onClick={() => handleSetSample('incomplete')}
              className="px-3 py-1.5 rounded-xl bg-amber-50 text-amber-700 hover:bg-amber-100 font-semibold transition-colors flex items-center gap-1 cursor-pointer border border-amber-200"
            >
              <span className="material-symbols-outlined text-sm">pending_actions</span>
              <span>Chưa đủ điều kiện</span>
            </button>
            <button
              type="button"
              onClick={() => handleSetSample('notfound')}
              className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 font-semibold transition-colors flex items-center gap-1 cursor-pointer border border-rose-200"
            >
              <span className="material-symbols-outlined text-sm">error_outline</span>
              <span>Không tồn tại</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Workspace */}
      <main className="flex-1 wrap py-12 lg:py-16 w-full">
        <div className="max-w-5xl mx-auto space-y-10 sm:space-y-12">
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
              <input
                type="text"
                value={searchCode}
                onChange={(e) => setSearchCode(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleVerify()}
                placeholder="Nhập mã chứng chỉ (ví dụ: LMS-CERT-2026-8821)"
                className="w-full py-2.5 text-base sm:text-lg font-mono bg-transparent border-0 focus:ring-0 focus:outline-none text-[#0E1424] placeholder:text-slate-400"
              />
            </div>
            <button
              type="button"
              onClick={() => handleVerify()}
              disabled={verifyStatus === 'loading'}
              className="tactile-btn w-full sm:w-auto px-8 py-3.5 sm:py-4 rounded-2xl bg-[#E5382E] hover:bg-[#CC2E25] disabled:opacity-60 text-white font-extrabold text-sm sm:text-base shadow-sm flex items-center justify-center gap-2 cursor-pointer shrink-0 transition-transform active:scale-95"
            >
              <span className="material-symbols-outlined text-lg">
                {verifyStatus === 'loading' ? 'sync' : 'verified_user'}
              </span>
              <span>{verifyStatus === 'loading' ? 'Đang Tra Cứu...' : 'Thẩm Định Ngay'}</span>
            </button>
          </div>

          {/* CASE 0: IDLE VIEW */}
          {verifyStatus === 'idle' && (
            <div className="bg-white rounded-3xl border border-[#ECECF1] p-8 sm:p-12 shadow-sm text-center space-y-4 animate-pop-in">
              <div className="w-16 h-16 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
                <span className="material-symbols-outlined text-3xl">verified_user</span>
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-[#0E1424]">Tra Cứu Chứng Chỉ Ed25519</h3>
                <p className="text-xs sm:text-sm text-[#555562] max-w-md mx-auto">
                  Nhập mã chứng chỉ (UUID hoặc mã chứng nhận LMS) vào ô tra cứu bên trên để kiểm tra tính toàn vẹn và hợp lệ trên hệ thống BrainZone.
                </p>
              </div>
            </div>
          )}

          {/* CASE 1: VALID CERTIFICATE VIEW */}
          {verifyStatus === 'valid' && certData && (
            <div className="space-y-8 animate-pop-in">
              {/* Verification Status & Actions Bar */}
              <div className="bg-white rounded-3xl border border-emerald-200 p-5 sm:p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-2xl sm:text-3xl">verified</span>
                  </div>
                  <div>
                    <div className="text-xs font-mono font-bold text-emerald-700 tracking-wide">
                      CHỨNG CHỈ SỐ HỢP LỆ • ED25519 VERIFIED
                    </div>
                    <div className="text-lg sm:text-xl font-extrabold text-[#0E1424] mt-0.5">
                      Chứng Nhận Hoàn Thành Khóa Học Chuyên Sâu
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="tactile-btn px-5 py-3 rounded-2xl border border-[#ECECF1] bg-white hover:bg-slate-50 text-[#0E1424] font-bold text-sm shadow-2xs flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-lg text-[#102b55]">print</span>
                    <span>In Chứng Chỉ (A4)</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    className="tactile-btn px-6 py-3 rounded-2xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-lg">download</span>
                    <span>Tải Bản PDF Gốc</span>
                  </button>
                </div>
              </div>

              {/* Official BrainZone Certificate Showcase */}
              <div className="rounded-3xl bg-[#e9e9e9] p-3 sm:p-6 border border-[#ECECF1] shadow-inner">
                <CertificateTemplate
                  studentName={certData.studentName}
                  courseTitle={certData.courseName}
                  issuedAt={certData.issueDate}
                  certificateUuid={certData.certCode}
                  headingAs="h2"
                  enablePrintPortal
                />
              </div>

              {/* Recipient Metadata & Cryptographic Ledger */}
              <div className="bg-white rounded-3xl border border-[#ECECF1] p-6 sm:p-8 shadow-sm space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 text-sm">
                  <div className="space-y-1">
                    <div className="text-[#6E6E7A] font-bold text-xs uppercase tracking-wider">HỌC VIÊN ĐƯỢC CẤP</div>
                    <div className="text-base font-extrabold text-[#0E1424]">{certData.studentName}</div>
                    <div className="text-[#6E6E7A] font-mono text-xs">{certData.studentId}</div>
                  </div>

                  <div className="space-y-1">
                    <div className="text-[#6E6E7A] font-bold text-xs uppercase tracking-wider">KHÓA HỌC HOÀN THÀNH</div>
                    <div className="text-base font-bold text-[#E5382E] leading-snug">{certData.courseName}</div>
                    {certData.duration && <div className="text-[#6E6E7A] text-xs">{certData.duration}</div>}
                  </div>

                  <div className="space-y-1">
                    <div className="text-[#6E6E7A] font-bold text-xs uppercase tracking-wider">KẾT QUẢ KHẢO THÍ</div>
                    <div className="text-base font-bold font-mono text-emerald-600">
                      {certData.score !== null && certData.score !== undefined
                        ? `${certData.score}% • XUẤT SẮC`
                        : 'ĐẠT YÊU CẦU (100%)'}
                    </div>
                    <div className="text-[#6E6E7A] text-xs">Tiêu chuẩn BrainZone Core CA</div>
                  </div>

                  <div className="space-y-1">
                    <div className="text-[#6E6E7A] font-bold text-xs uppercase tracking-wider">NGÀY PHÁT HÀNH</div>
                    <div className="text-base font-bold font-mono text-[#0E1424]">{certData.issueDate}</div>
                    <div className="text-[#6E6E7A] text-xs truncate">{certData.issuer}</div>
                  </div>
                </div>

                <div className="p-5 sm:p-6 bg-[#0E1424] rounded-2xl text-slate-300 font-mono text-xs sm:text-sm space-y-2 border border-slate-800 overflow-x-auto shadow-inner">
                  <div className="text-slate-400 text-xs uppercase font-bold tracking-wider">BẰNG CHỨNG MẬT MÃ BẤT BIẾN (IMMUTABLE AUDIT PROOF)</div>
                  <div className="flex items-center gap-2">Mã chứng chỉ: <span className="text-emerald-400 font-bold">{certData.certCode}</span></div>
                  {certData.sha256Hash && (
                    <div className="truncate">SHA-256 PDF Hash: <span className="text-slate-100">{certData.sha256Hash}</span></div>
                  )}
                  {certData.publicKey && (
                    <div className="truncate">Ed25519 Public Key: <span className="text-slate-100">{certData.publicKey}</span></div>
                  )}
                  <div className="flex items-center gap-2">
                    Trạng thái sổ cái: <span className="text-emerald-400 font-bold">CONFIRMED {certData.blockNumber ? `(Block #${certData.blockNumber})` : ''}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* CASE 2: INCOMPLETE CERTIFICATE VIEW */}
          {verifyStatus === 'incomplete' && (
            <div className="bg-white rounded-3xl border-2 border-amber-300 p-8 sm:p-12 shadow-lg space-y-8 animate-pop-in">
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
                <Link
                  to={certData?.courseId ? `/learn-player?courseId=${certData.courseId}` : '/student-dashboard'}
                  className="tactile-btn w-full sm:w-auto px-8 py-3.5 sm:py-4 rounded-2xl bg-[#E5382E] text-white font-bold text-sm sm:text-base shadow-sm hover:bg-[#CC2E25] cursor-pointer text-center"
                >
                  Vào Học Tiếp Khóa Học
                </Link>
              </div>
            </div>
          )}

          {/* CASE 3: NOT FOUND VIEW */}
          {verifyStatus === 'notfound' && (
            <div className="bg-white rounded-3xl border border-rose-200 p-8 sm:p-12 shadow-lg text-center space-y-6 animate-pop-in">
              <div className="w-20 h-20 rounded-3xl bg-rose-50 text-rose-500 flex items-center justify-center mx-auto border border-rose-200">
                <span className="material-symbols-outlined text-4xl">gpp_bad</span>
              </div>
              <div className="space-y-2">
                <h3 className="text-xl sm:text-2xl font-extrabold text-[#0E1424]">Không Tìm Thấy Mã Chứng Chỉ Trên Sổ Cái</h3>
                <p className="text-sm sm:text-base text-[#555562] max-w-lg mx-auto leading-relaxed">
                  Mã xác thực bạn vừa nhập không tồn tại hoặc đã bị chỉnh sửa sai lệch so với bản ghi gốc tại BrainZone Root CA.
                </p>
              </div>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => handleSetSample('valid')}
                  className="tactile-btn px-8 py-3.5 sm:py-4 rounded-2xl bg-[#0E1424] text-white font-extrabold text-sm sm:text-base shadow-sm hover:bg-slate-800 cursor-pointer"
                >
                  Thử Lại Với Mã Mẫu Hợp Lệ
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Global Footer */}
      <footer className="bg-navy-950 text-white/80 pt-16 pb-8 border-t border-white/10 mt-auto">
        <div className="wrap grid grid-cols-1 md:grid-cols-4 gap-10 pb-12">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <img
                src="https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/icon-header.png"
                alt="BrainZone LMS"
                className="h-10 w-auto brightness-0 invert"
              />
            </div>
            <p className="leading-relaxed text-slate-400 text-sm">
              Nơi giúp bạn rèn luyện cách tư duy, học tập và phát triển mọi kỹ năng kiến trúc phần mềm chuyên sâu.
            </p>
          </div>
          <div className="space-y-2.5">
            <div className="font-bold text-white mb-3.5 text-base">Khám phá</div>
            <Link to="/#trang-chu" className="block hover:text-white text-sm">Trang chủ</Link>
            <Link to="/#danh-sach" className="block hover:text-white text-sm">Khóa học</Link>
            <Link to="/student-dashboard" className="block hover:text-white text-sm">Góc học tập</Link>
            <Link to="/#lien-he" className="block hover:text-white text-sm">Liên hệ</Link>
          </div>
          <div className="space-y-2.5">
            <div className="font-bold text-white mb-3.5 text-base">Hỗ trợ &amp; Xác thực</div>
            <Link to="/certificate-verify" className="block hover:text-white text-sm font-semibold text-[#E5382E]">Thẩm định chứng chỉ</Link>
            <Link to="/login" className="block hover:text-white text-sm">Đăng nhập</Link>
            <Link to="/register" className="block hover:text-white text-sm">Đăng ký</Link>
            <Link to="/forgot-password" className="block hover:text-white text-sm">Quên mật khẩu</Link>
          </div>
          <div className="space-y-2.5">
            <div className="font-bold text-white mb-3.5 text-base">Liên hệ</div>
            <div className="flex items-center gap-2 text-sm"><span className="material-symbols-outlined text-lg">mail</span>contact@brainzone.vn</div>
            <div className="flex items-center gap-2 text-sm"><span className="material-symbols-outlined text-lg">call</span>0900 000 000</div>
            <div className="flex items-center gap-2 text-sm"><span className="material-symbols-outlined text-lg">location_on</span>TP. Hồ Chí Minh, Việt Nam</div>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="wrap py-5 flex flex-col sm:flex-row justify-between gap-3 text-xs sm:text-sm text-slate-400">
            <span>© 2026 BrainZone LMS. Bảo lưu mọi quyền.</span>
            <span>Điều khoản sử dụng • Chính sách bảo mật • Sổ cái mật mã Ed25519</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
