import React, { useState } from 'react';

export default function SubmitReviewModal({
  isOpen,
  onClose,
  setIsSubmitReviewModalOpen = onClose,
  currentCourse,
  courseData,
  handleSubmitForReview,
  setIsChangeLogModalOpen,
  isSubmitting = false
}) {
  const [changeSummary, setChangeSummary] = useState('');

  if (!isOpen) return null;

  const modules = courseData?.modules || [];
  const totalChapters = modules.length;
  const totalLessons = modules.reduce((sum, m) => sum + (m.lessons?.length || 0), 0);
  const lessonsWithContent = modules.reduce(
    (sum, m) => sum + (m.lessons?.filter((l) => l.videoUrl || l.content || l.readingContent)?.length || 0),
    0
  );

  // BR-COURSE-01: Tối thiểu 1 chương mục và 1 bài học trước khi nộp duyệt
  const hasMinChapters = totalChapters >= 1;
  const hasMinLessons = totalLessons >= 1;
  const isRuleCourse01Valid = hasMinChapters && hasMinLessons;

  const onSubmit = () => {
    if (!isRuleCourse01Valid || isSubmitting) return;
    handleSubmitForReview(changeSummary);
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-pop-in">
      <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xl w-full max-w-lg p-6 space-y-4">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[#EAECF0] pb-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                BR-COURSE-01
              </span>
              <span className="text-xs font-semibold text-[#667085]">
                {currentCourse?.code || 'CRS'}
              </span>
            </div>
            <h3 className="text-base font-bold text-[#101828] mt-1">
              Nộp Kiểm Duyệt Khóa Học
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setIsSubmitReviewModalOpen(false)}
            className="p-1 rounded text-[#98A2B3] hover:text-[#101828] cursor-pointer"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        {/* Course Info Summary */}
        <div className="p-3.5 rounded-xl bg-slate-50 border border-[#EAECF0] space-y-1 text-xs">
          <div className="font-bold text-[#101828] truncate">
            {currentCourse?.title || courseData?.title || 'Khóa học chưa đặt tên'}
          </div>
          <div className="text-[#667085] flex items-center gap-3">
            <span>Danh mục: <strong className="text-[#344054]">{currentCourse?.category || 'Chung'}</strong></span>
            <span>•</span>
            <span>Trạng thái: <strong className="text-[#344054]">{currentCourse?.statusText || currentCourse?.status || 'Bản nháp'}</strong></span>
          </div>
        </div>

        {/* BR-COURSE-01 Checklist */}
        <div className="space-y-3 text-xs text-[#344054]">
          <p className="font-semibold text-[#101828]">
            Đối soát điều kiện kiểm duyệt hệ thống (Quy tắc BR-COURSE-01):
          </p>

          <div className="space-y-2.5 p-3.5 rounded-xl bg-slate-50/80 border border-[#EAECF0]">
            {/* Condition 1: Min 1 Chapter */}
            <div className="flex items-start gap-2.5">
              <span className={`material-symbols-outlined text-base mt-0.5 shrink-0 ${
                hasMinChapters ? 'text-emerald-600' : 'text-rose-600'
              }`}>
                {hasMinChapters ? 'check_circle' : 'cancel'}
              </span>
              <div className="min-w-0">
                <div className={`font-semibold ${hasMinChapters ? 'text-emerald-900' : 'text-rose-900'}`}>
                  Tối thiểu 01 chương mục đề cương
                </div>
                <div className="text-[11px] text-[#667085]">
                  {hasMinChapters
                    ? `Hiện có ${totalChapters} chương mục đã tạo.`
                    : 'Chưa có chương mục nào. Cần tạo ít nhất 1 chương.'}
                </div>
              </div>
            </div>

            {/* Condition 2: Min 1 Lesson */}
            <div className="flex items-start gap-2.5">
              <span className={`material-symbols-outlined text-base mt-0.5 shrink-0 ${
                hasMinLessons ? 'text-emerald-600' : 'text-rose-600'
              }`}>
                {hasMinLessons ? 'check_circle' : 'cancel'}
              </span>
              <div className="min-w-0">
                <div className={`font-semibold ${hasMinLessons ? 'text-emerald-900' : 'text-rose-900'}`}>
                  Tối thiểu 01 bài học trực thuộc
                </div>
                <div className="text-[11px] text-[#667085]">
                  {hasMinLessons
                    ? `Hiện có ${totalLessons} bài học trong đề cương.`
                    : 'Chưa có bài học nào. Cần thêm ít nhất 1 bài học vào chương.'}
                </div>
              </div>
            </div>

            {/* Condition 3: Lesson Media / Content Readiness */}
            <div className="flex items-start gap-2.5">
              <span className={`material-symbols-outlined text-base mt-0.5 shrink-0 ${
                lessonsWithContent === totalLessons && totalLessons > 0 ? 'text-emerald-600' : 'text-amber-600'
              }`}>
                {lessonsWithContent === totalLessons && totalLessons > 0 ? 'check_circle' : 'info'}
              </span>
              <div className="min-w-0">
                <div className="font-semibold text-[#101828]">
                  Nội dung bài học &amp; Video bài giảng
                </div>
                <div className="text-[11px] text-[#667085]">
                  {totalLessons > 0
                    ? `${lessonsWithContent}/${totalLessons} bài học đã có video hoặc bài đọc hoàn thiện.`
                    : 'Chưa có bài học để kiểm tra nội dung.'}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Alert when requirements not met */}
        {!isRuleCourse01Valid && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
            <span className="material-symbols-outlined text-base text-rose-600 shrink-0 mt-0.5">error</span>
            <div>
              <strong className="font-bold">Chưa đủ điều kiện nộp duyệt:</strong> Khóa học phải có tối thiểu 1 chương mục và 1 bài học trước khi nộp duyệt theo quy tắc hệ thống.
            </div>
          </div>
        )}

        {/* Change summary input */}
        <div className="space-y-1 text-xs">
          <label className="font-semibold text-[#344054]">
            Ghi chú / Tóm tắt thay đổi nộp duyệt:
          </label>
          <textarea
            rows={2}
            value={changeSummary}
            onChange={(e) => setChangeSummary(e.target.value)}
            placeholder="Ví dụ: Đã hoàn thiện đề cương 2 chương, tải lên video bài giảng và tài liệu đính kèm..."
            className="w-full px-3 py-2 rounded-xl border border-[#EAECF0] text-xs focus:outline-none focus:ring-2 focus:ring-[#D92D20]/20 focus:border-[#D92D20] text-[#101828]"
          />
        </div>

        {/* Modal Actions */}
        <div className="pt-2 flex items-center justify-between border-t border-[#EAECF0]">
          <button
            type="button"
            onClick={() => {
              setIsSubmitReviewModalOpen(false);
              setIsChangeLogModalOpen?.(true);
            }}
            className="text-xs font-bold text-[#D92D20] hover:underline cursor-pointer"
          >
            Xem cấu trúc đề cương nộp duyệt →
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => setIsSubmitReviewModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#EAECF0] text-xs font-bold text-[#344054] hover:bg-slate-50 cursor-pointer disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={!isRuleCourse01Valid || isSubmitting}
              onClick={onSubmit}
              className={`px-4 py-2 rounded-xl text-white text-xs font-bold shadow-xs transition-all flex items-center gap-1.5 ${
                isRuleCourse01Valid && !isSubmitting
                  ? 'bg-[#D92D20] hover:bg-[#B42318] cursor-pointer'
                  : 'bg-slate-300 text-slate-500 cursor-not-allowed'
              }`}
            >
              {isSubmitting ? (
                <>
                  <span className="inline-block w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Đang xử lý...</span>
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-sm">send</span>
                  <span>Xác nhận nộp duyệt</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
