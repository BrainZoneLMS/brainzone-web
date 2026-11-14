import React, { useState } from 'react';

export default function RejectCourseModal({ isOpen, targetTitle, onClose, onConfirm }) {
  const [reason, setReason] = useState('');

  if (!isOpen) return null;

  const handleConfirm = () => {
    if (onConfirm) onConfirm(reason);
    setReason('');
    onClose();
  };

  return (
    <div className="lms-modal fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-rose-200 shadow-2xl w-full max-w-md p-6 space-y-4 animate-pop-in">
        <div className="flex items-center gap-2 text-[#D92D20]">
          <span className="material-symbols-outlined text-2xl">error</span>
          <h3 className="font-semibold text-base text-[#101828]">Từ Chối Phê Duyệt Khóa Học</h3>
        </div>
        <p className="text-xs text-[#475467]">
          {targetTitle ? (
            <span>Khóa học: <strong className="text-[#101828]">{targetTitle}</strong>. </span>
          ) : null}
          Vui lòng nhập lý do từ chối. Hệ thống sẽ phát hành thông báo chính thức gửi trực tiếp đến Giảng viên để điều chỉnh lại nội dung.
        </p>
        <div>
          <label className="block font-medium text-xs text-[#101828] mb-1">Lý do từ chối chi tiết</label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD] text-xs bg-[#F8F9FC] focus:bg-white focus:outline-none focus:border-[#D92D20] text-[#101828]"
            placeholder="Ví dụ: Video bài học 3.3 chất lượng âm thanh chưa đạt yêu cầu, thiếu tài liệu tham khảo đính kèm..."
          />
        </div>
        <div className="flex justify-end gap-2.5 pt-2">
          <button
            onClick={() => {
              setReason('');
              onClose();
            }}
            className="px-3.5 py-2 rounded-lg border border-[#D0D5DD] text-xs font-medium text-[#344054] hover:bg-slate-50 cursor-pointer"
          >
            Hủy bỏ
          </button>
          <button
            onClick={handleConfirm}
            className="tactile-btn px-4 py-2 rounded-lg bg-[#D92D20] hover:bg-[#B42318] text-white font-medium text-xs shadow-xs cursor-pointer"
          >
            Gửi Từ Chối
          </button>
        </div>
      </div>
    </div>
  );
}
