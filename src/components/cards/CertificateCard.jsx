import React from 'react';
import { Link } from 'react-router-dom';

/**
 * Reusable Certificate Card Component (Thẻ Chứng Chỉ Số Mật Mã)
 * Phục vụ kho chứng chỉ của học viên (Student Dashboard / Certs) và trang thẩm định (Certificate Verify).
 * Nhận trực tiếp dữ liệu từ API (GET /api/v1/certificates hoặc GET /api/v1/certificates/:id).
 *
 * @param {Object} props
 * @param {Object} props.certificate - Dữ liệu chứng chỉ từ API
 * @param {string} props.certificate.certCode - Mã số chứng chỉ (vd: "LMS-CERT-2026-8821")
 * @param {string} props.certificate.courseTitle - Tên khóa học đã cấp bằng
 * @param {string} [props.certificate.issuedDate] - Ngày cấp (vd: "18/09/2026")
 * @param {string} [props.certificate.signature] - Chuỗi chữ ký mật mã Ed25519
 * @param {string} [props.certificate.status='verified'] - Trạng thái: 'verified' | 'pending'
 * @param {number} [props.certificate.score] - Điểm thi trắc nghiệm (vd: 92)
 * @param {number} [props.certificate.progress] - Tiến độ (nếu đang chờ cấp, vd: 65)
 * @param {string} [props.certificate.remainingItems] - Nội dung còn thiếu nếu chưa đủ điều kiện
 * @param {Function} [props.onPreview] - Callback mở modal xem trước bản in
 * @param {Function} [props.onDownloadPdf] - Callback khi bấm tải PDF
 * @param {Function} [props.onViewRequirements] - Callback xem điều kiện còn thiếu
 * @param {string} [props.className] - CSS class bổ sung
 */
export default function CertificateCard({
  certificate = {},
  onPreview,
  onDownloadPdf,
  onViewRequirements,
  className = '',
}) {
  const certCode = certificate.certificateUuid || certificate.certCode || certificate.code || certificate.id || '';
  const courseTitle = certificate.courseTitle || certificate.title || 'Khóa học hoàn thành';
  const issuedDate = certificate.issuedDate || (certificate.issuedAt ? new Date(certificate.issuedAt).toLocaleDateString('vi-VN') : '');
  const status = certificate.status || 'verified';
  const isVerified = status === 'verified';
  const signature = certificate.signature || certificate.verificationHash || '';
  const score = certificate.score ?? null;
  const progress = certificate.progress ?? 65;
  const verifyUrl = certCode ? `/certificate-verify?cert=${encodeURIComponent(certCode)}` : '/certificate-verify';

  const handleCopyCode = () => {
    if (!certCode) return;
    navigator.clipboard?.writeText(certCode);
    if (typeof window.showToast === 'function') {
      window.showToast('Đã sao chép', `Đã sao chép mã chứng chỉ: ${certCode}`, 'success');
    }
  };

  if (!isVerified) {
    // Thẻ chứng chỉ đang hoàn thiện điều kiện (Pending / In-progress)
    return (
      <div
        className={`bg-white rounded-2xl border border-dashed border-[#ECECF1] p-6 shadow-xs space-y-4 flex flex-col justify-between ${className}`}
      >
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="badge badge-amber font-mono text-[11px]">ĐANG HOÀN THIỆN ĐIỀU KIỆN</span>
            <span className="font-mono text-xs text-[#6E6E7A]">Tiến độ: {progress}%</span>
          </div>
          <div>
            <div className="text-[11px] text-[#6E6E7A] uppercase font-mono">DỰ KIẾN CẤP</div>
            <div className="text-sm font-bold text-[#0E1424]">{courseTitle}</div>
          </div>
          <div className="text-xs text-[#6E6E7A] leading-relaxed">
            {certificate.remainingItems || (
              <>
                Bạn cần hoàn thiện các bài giảng còn lại và đạt điểm ≥ 80% ở bài thi trắc nghiệm cuối khóa để mở khóa chứng chỉ số.
              </>
            )}
          </div>
          <div className="w-full h-2 rounded-full bg-[#F3F3F6] overflow-hidden">
            <div className="h-full bg-amber-500 rounded-full transition-all duration-500" style={{ width: `${progress}%` }}></div>
          </div>
        </div>

        <div className="pt-4 border-t border-[#ECECF1] flex items-center justify-between">
          <button
            type="button"
            onClick={() => onViewRequirements && onViewRequirements(certificate)}
            className="text-xs font-semibold text-[#E5382E] hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span className="material-symbols-outlined text-sm">checklist</span>
            <span>Xem danh sách còn thiếu</span>
          </button>
          <Link
            to={certificate?.courseId ? `/learn-player?courseId=${certificate.courseId}` : '/student-dashboard'}
            className="tactile-btn px-4 py-1.5 rounded-lg bg-[#0E1424] hover:bg-slate-800 text-white font-bold text-xs shadow-xs"
          >
            Học Tiếp Ngay
          </Link>
        </div>
      </div>
    );
  }

  // Thẻ chứng chỉ đã đạt (Verified Ed25519)
  return (
    <div
      className={`bg-white rounded-2xl border-2 border-emerald-300 p-6 shadow-xs space-y-4 hover:border-emerald-500 transition-all flex flex-col justify-between ${className}`}
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="badge badge-green font-mono text-[11px]">ED25519 VERIFIED</span>
          <span className="font-mono text-xs text-[#6E6E7A]">Cấp ngày: {issuedDate}</span>
        </div>
        <div>
          <div className="text-[11px] text-[#6E6E7A] uppercase font-mono">MÃ CHỨNG CHỈ SỐ</div>
          <div className="flex items-center gap-2">
            <div className="text-sm font-bold font-mono text-[#0E1424] break-all">{certCode || 'Đang cấp phát'}</div>
            {certCode && (
              <button
                type="button"
                onClick={handleCopyCode}
                title="Sao chép mã chứng chỉ"
                className="p-1 rounded-md hover:bg-slate-100 text-[#6E6E7A] hover:text-[#0E1424] cursor-pointer shrink-0"
              >
                <span className="material-symbols-outlined text-sm">content_copy</span>
              </button>
            )}
          </div>
        </div>
        <h3 className="font-bold text-base text-[#0E1424]">{courseTitle}</h3>
        <p className="text-xs text-emerald-800 bg-emerald-50/70 p-2.5 rounded-xl border border-emerald-100">
          Hoàn thành 100% chương trình đào tạo{score !== null && score !== undefined ? <> • Điểm trắc nghiệm: <strong>{score}%</strong></> : null} • Độc quyền BrainZone StudioLMS.
        </p>
        <div className="p-2.5 bg-[#F8FAFC] rounded-xl border border-[#ECECF1] text-xs font-mono text-[#6E6E7A] truncate">
          {signature ? `Chữ ký Ed25519: ${signature}` : `Mã xác thực UUID: ${certCode || 'Đang xử lý'}`}
        </div>
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-[#ECECF1]">
        <Link
          to={verifyUrl}
          className="text-emerald-700 font-bold text-xs hover:underline flex items-center gap-1"
        >
          <span className="material-symbols-outlined text-sm">qr_code_scanner</span>
          <span>Trang Thẩm Định</span>
        </Link>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onPreview && onPreview(certificate)}
            className="tactile-btn px-3 py-1.5 rounded-lg border border-[#ECECF1] bg-white hover:bg-slate-50 text-xs font-bold text-[#17171C] cursor-pointer"
          >
            Xem Bản In
          </button>
          <button
            type="button"
            onClick={() => onDownloadPdf && onDownloadPdf(certificate)}
            className="tactile-btn px-3.5 py-1.5 rounded-lg bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs shadow-xs flex items-center gap-1 cursor-pointer"
          >
            <span className="material-symbols-outlined text-xs">download</span>
            <span>Tải PDF</span>
          </button>
        </div>
      </div>
    </div>
  );
}
