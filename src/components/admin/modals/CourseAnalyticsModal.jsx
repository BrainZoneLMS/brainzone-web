import React from 'react';

export default function CourseAnalyticsModal({ isOpen, course, onClose }) {
  if (!isOpen || !course) return null;

  return (
    <div className="lms-modal fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden animate-pop-in">
        <div className="p-4 border-b border-[#EAECF0] flex items-center justify-between bg-[#F8F9FC]">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-indigo-600">analytics</span>
            <h3 className="font-semibold text-sm text-[#101828]">Phân Tích Hiệu Suất Khóa Học</h3>
          </div>
          <button onClick={onClose} className="text-[#667085] hover:text-[#101828] p-1 rounded cursor-pointer">
            <span className="material-symbols-outlined text-base">close</span>
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-[#EAECF0]">
            <div className="font-semibold text-sm text-[#101828]">{course.name || course.title}</div>
            <div className="text-[11px] text-[#667085] mt-0.5">
              {course.instructor || 'Giảng viên'} • Danh mục: {course.category || 'Chưa phân loại'}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl border border-[#EAECF0] space-y-1">
              <span className="text-[#667085] text-[11px] block">Tổng lượt ghi danh</span>
              <strong className="text-[#101828] font-semibold font-mono text-sm">{course.enrollments ?? '0'}</strong>
            </div>
            <div className="p-3 rounded-xl border border-[#EAECF0] space-y-1">
              <span className="text-[#667085] text-[11px] block">Tỷ lệ hoàn thành khóa</span>
              <strong className="text-emerald-700 font-semibold font-mono text-sm">{course.completionRate || course.completion || '--'}</strong>
            </div>
            <div className="p-3 rounded-xl border border-[#EAECF0] space-y-1">
              <span className="text-[#667085] text-[11px] block">Đánh giá trung bình</span>
              <strong className="text-amber-700 font-semibold font-mono text-sm">{course.ratingText || (course.rating ? `${course.rating} ★` : 'Chưa có')}</strong>
            </div>
            <div className="p-3 rounded-xl border border-[#EAECF0] space-y-1">
              <span className="text-[#667085] text-[11px] block">Doanh thu ước tính</span>
              <strong className="text-blue-700 font-semibold font-mono text-sm">{course.estimatedRevenueFormatted || course.revenue || '0 đ'}</strong>
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-[#EAECF0] bg-[#F8F9FC] flex justify-end">
          <button onClick={onClose} className="px-4 py-2 rounded-lg border border-[#D0D5DD] bg-white font-medium text-xs text-[#344054] hover:bg-slate-50 cursor-pointer">
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
