import React from 'react';
import { Link } from 'react-router-dom';
import { courseService } from '../../api';

/**
 * Reusable Enrolled Course Card Component (Thẻ Khóa Học Đã Ghi Danh)
 * Phục vụ góc học tập cá nhân của học viên (Student Dashboard / My Courses).
 * Nhận dữ liệu động trực tiếp từ API (GET /api/v1/enrollments/me).
 *
 * @param {Object} props
 * @param {Object} props.course - Dữ liệu khóa học đã ghi danh từ API
 * @param {string|number} props.course.id - ID khóa học hoặc ID enrollment
 * @param {string} props.course.title - Tên khóa học
 * @param {string|Object} [props.course.instructor] - Tên hoặc object thông tin giảng viên
 * @param {string} [props.course.status] - Trạng thái: 'in_progress' | 'completed'
 * @param {number} [props.course.progress] - Tiến độ hoàn thành (%) từ 0 đến 100
 * @param {string} [props.course.hoursStudied] - Thời gian đã học (vd: "31h / 48h")
 * @param {string} [props.course.nextLesson] - Tên bài học tiếp theo cần học
 * @param {string} [props.course.lastActive] - Lần truy cập gần nhất (vd: "2 giờ trước")
 * @param {string} [props.course.category] - Chủ đề / danh mục (vd: "Architecture")
 * @param {string} [props.course.badge] - Nhãn hiển thị ("ĐANG HỌC DỞ" | "ĐÃ HOÀN THÀNH" | "MỚI BẮT ĐẦU")
 * @param {string} [props.course.certCode] - Mã chứng chỉ số nếu đã hoàn thành (vd: "LMS-CERT-2026-8821")
 * @param {Function} [props.onContinue] - Callback khi bấm "Tiếp tục học"
 * @param {Function} [props.onViewProgress] - Callback khi bấm "Chi tiết tiến độ"
 * @param {Function} [props.onViewCertificate] - Callback khi bấm "Xem bằng"
 * @param {Function} [props.onDownloadPdf] - Callback khi bấm "Tải PDF"
 * @param {string} [props.className] - CSS class bổ sung
 */
export default function EnrolledCourseCard({
  course = {},
  onContinue,
  onViewProgress,
  onViewCertificate,
  onDownloadPdf,
  className = '',
}) {
  // Normalizer: Hỗ trợ linh hoạt API camelCase lẫn data format ngắn gọn
  const id = course.id || course.courseId || course.enrollmentId || 'c1';
  const title = course.title || course.courseTitle || course.courseName || 'Khóa học';

  let instructorName = 'Giảng viên phụ trách';
  if (typeof course.instructor === 'string' && course.instructor.trim()) {
    instructorName = course.instructor;
  } else if (course.instructor && typeof course.instructor === 'object') {
    instructorName = course.instructor.name || course.instructor.fullName || instructorName;
  } else if (course.instructorName) {
    instructorName = course.instructorName;
  }

  const progress = Math.min(100, Math.max(0, Number(course.progress ?? course.progressPercent ?? course.completionRate ?? 0)));
  const rawStatus = String(course.status || '').toUpperCase();
  const isCompleted = rawStatus === 'COMPLETED' || progress >= 100 || Boolean(course.certificateUuid);
  const status = isCompleted ? 'completed' : 'in_progress';

  const totalHours = course.totalDurationSeconds > 0
    ? Math.max(1, Math.round(course.totalDurationSeconds / 3600))
    : 48;
  const hoursStudied = course.hoursStudied || `${Math.round((progress / 100) * totalHours)}h / ${totalHours}h`;
  const nextLesson = course.nextLesson || (isCompleted ? 'Đã hoàn thành toàn bộ khóa học' : 'Bài học tiếp theo');
  const lastActive = course.lastActive || (course.lastAccessedAt ? new Date(course.lastAccessedAt).toLocaleDateString('vi-VN') : 'Gần đây');
  const category = (course.category || course.categoryName || course.topic || 'CHUYÊN SÂU').toUpperCase();
  const certCode = course.certCode || course.certificateUuid || course.certificate?.certificateUuid || course.certificateId || '';
  
  const defaultBadge = isCompleted ? 'ĐÃ HOÀN THÀNH' : (progress > 0 ? 'ĐANG HỌC DỞ' : 'MỚI BẮT ĐẦU');
  const badgeText = course.badge || defaultBadge;

  const badgeColor = isCompleted
    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
    : 'bg-amber-50 text-amber-700 border-amber-200';

  const handleProgressClick = (e) => {
    e.preventDefault();
    if (typeof onViewProgress === 'function') {
      onViewProgress(course);
    }
  };

  const handleContinueClick = (e) => {
    if (typeof onContinue === 'function') {
      onContinue(course);
    }
  };

  const handleCertClick = (e) => {
    if (typeof onViewCertificate === 'function') {
      e.preventDefault();
      onViewCertificate(course);
    }
  };

  const handlePdfClick = (e) => {
    e.preventDefault();
    if (typeof onDownloadPdf === 'function') {
      onDownloadPdf(course);
    }
  };

  return (
    <article
      className={`bg-white rounded-2xl border border-[#ECECF1] p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-4 ${className}`}
    >
      <div className="space-y-3">
        {/* Badge status & Last active timestamp */}
        <div className="flex items-center justify-between">
          <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${badgeColor}`}>
            {badgeText}
          </span>
          <span className="text-xs font-semibold text-[#6E6E7A] flex items-center gap-1">
            <span className="material-symbols-outlined text-sm">schedule</span>
            <span>{lastActive}</span>
          </span>
        </div>

        {/* Category, Title & Instructor */}
        <div>
          <span className="text-[11px] font-mono text-[#E5382E] font-bold uppercase tracking-wider">
            {category}
          </span>
          <h3 className="text-base font-bold text-[#0E1424] leading-snug hover:text-[#E5382E] transition-colors mt-0.5">
            <Link to={`/learn-player?courseId=${id}`}>{title}</Link>
          </h3>
          <p className="text-xs text-[#6E6E7A] mt-1 flex items-center gap-1.5">
            <span className="material-symbols-outlined text-sm text-[#A6A6B0]">person</span>
            <span>Giảng viên: <strong className="text-[#17171C]">{instructorName}</strong></span>
          </p>
        </div>

        {/* Progress Bar & Percentage */}
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-[#6E6E7A]">Tiến độ học tập</span>
            <span className={`font-mono ${isCompleted ? 'text-emerald-600 font-bold' : 'text-[#E5382E]'}`}>
              {progress}% ({hoursStudied})
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${isCompleted ? 'bg-emerald-500' : 'bg-[#E5382E]'}`}
              style={{ width: `${progress}%` }}
            ></div>
          </div>
        </div>

        {/* Next Lesson Box */}
        <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#ECECF1] text-xs text-[#6E6E7A] flex items-start gap-2">
          <span className="material-symbols-outlined text-sm text-[#E5382E] shrink-0 mt-0.5">bookmark</span>
          <div className="min-w-0">
            <span className="text-[10px] font-bold text-[#A6A6B0] uppercase block">Bài học tiếp theo:</span>
            <span className="font-medium text-[#17171C] truncate block" title={nextLesson}>{nextLesson}</span>
          </div>
        </div>
      </div>

      {/* Action Footer */}
      <div className="pt-3 border-t border-[#ECECF1] flex items-center justify-between">
        <button
          type="button"
          onClick={handleProgressClick}
          className="text-xs font-semibold text-[#6E6E7A] hover:text-[#17171C] flex items-center gap-1 cursor-pointer"
        >
          <span className="material-symbols-outlined text-sm">history_edu</span>
          <span>Chi tiết tiến độ</span>
        </button>

        {isCompleted ? (
          <div className="flex items-center gap-2">
            {typeof onViewCertificate === 'function' ? (
              <button
                type="button"
                onClick={handleCertClick}
                className="tactile-btn px-3 py-1.5 rounded-lg border border-emerald-300 text-emerald-700 font-bold text-xs hover:bg-emerald-50 cursor-pointer"
              >
                Xem Bằng
              </button>
            ) : (
              <Link
                to={certCode ? `/certificate-verify?cert=${encodeURIComponent(certCode)}` : '/certificate-verify'}
                className="tactile-btn px-3 py-1.5 rounded-lg border border-emerald-300 text-emerald-700 font-bold text-xs hover:bg-emerald-50 cursor-pointer"
              >
                Xem Bằng
              </Link>
            )}
            <button
              type="button"
              onClick={handlePdfClick}
              className="tactile-btn px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs cursor-pointer"
            >
              Tải PDF
            </button>
          </div>
        ) : (
          <Link
            to={`/learn-player?courseId=${id}`}
            onClick={handleContinueClick}
            className="tactile-btn px-4 py-2 rounded-xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs shadow-xs flex items-center gap-1.5 cursor-pointer"
          >
            <span className="material-symbols-outlined text-sm">play_arrow</span>
            <span>Tiếp Tục Học</span>
          </Link>
        )}
      </div>
    </article>
  );
}
