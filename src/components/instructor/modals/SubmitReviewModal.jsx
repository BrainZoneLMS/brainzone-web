import React from 'react';

export default function SubmitReviewModal({
  isOpen,
  onClose,
  setIsSubmitReviewModalOpen = onClose,
  handleSubmitForReview,
  setIsChangeLogModalOpen
}) {
  if (!isOpen) return null;
  return (
        <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-pop-in">
          <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xl w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#EAECF0] pb-3">
              <h3 className="text-base font-bold text-[#101828]">Nộp Duyệt Bản Cập Nhật v1.3</h3>
              <button
                type="button"
                onClick={() => setIsSubmitReviewModalOpen(false)}
                className="p-1 rounded text-[#98A2B3] hover:text-[#101828] cursor-pointer"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>

            <div className="space-y-3 text-xs text-[#344054]">
              <p className="leading-relaxed">
                Trước khi gửi duyệt, vui lòng đối soát danh mục tiêu chuẩn chất lượng sau:
              </p>
              <div className="space-y-2 p-3.5 rounded-xl bg-slate-50 border border-[#EAECF0]">
                <div className="flex items-center gap-2 text-emerald-800 font-semibold">
                  <span>✓</span>
                  <span>Toàn bộ 8 bài giảng đều có video hoặc bài đọc hoàn chỉnh</span>
                </div>
                <div className="flex items-center gap-2 text-emerald-800 font-semibold">
                  <span>✓</span>
                  <span>Đã đính kèm file docker-compose.yml cho bài 3.3</span>
                </div>
                <div className="flex items-center gap-2 text-emerald-800 font-semibold">
                  <span>✓</span>
                  <span>Đã kiểm tra cấu hình Quiz đạt chuẩn tối thiểu 80%</span>
                </div>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between border-t border-[#EAECF0]">
              <button
                type="button"
                onClick={() => {
                  setIsSubmitReviewModalOpen(false);
                  setIsChangeLogModalOpen(true);
                }}
                className="text-xs font-bold text-[#D92D20] hover:underline cursor-pointer"
              >
                Xem chi tiết ChangeLog →
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsSubmitReviewModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#EAECF0] text-xs font-bold text-[#344054] hover:bg-slate-50 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={handleSubmitForReview}
                  className="px-4 py-2 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  Xác nhận nộp duyệt
                </button>
              </div>
            </div>
          </div>
        </div>
  );
}
