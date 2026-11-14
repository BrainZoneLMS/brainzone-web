import React, { useState } from 'react';

export default function ViolationModal({ isOpen, targetTitle, onClose, onConfirm }) {
  const [violationType, setViolationType] = useState('suspend');
  const [reason, setReason] = useState('');

  if (!isOpen) return null;

  const handleConfirm = () => {
    if (onConfirm) onConfirm(violationType, reason);
    setReason('');
    onClose();
  };

  return (
    <div className="lms-modal fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-rose-200 shadow-2xl w-full max-w-lg p-6 space-y-4 animate-pop-in">
        <div className="flex items-center gap-2 text-[#D92D20]">
          <span className="material-symbols-outlined text-2xl">shield_with_heart</span>
          <h3 className="font-semibold text-base text-[#101828]">Xử Lý Khóa Học Vi Phạm Chính Sách</h3>
        </div>
        <p className="text-xs text-[#475467]">
          {targetTitle ? (
            <span>Khóa học: <strong className="text-[#101828]">{targetTitle}</strong>. </span>
          ) : null}
          Khóa học sẽ bị đưa ra khỏi danh mục tìm kiếm công khai. Học viên đã ghi danh từ trước vẫn được bảo lưu quyền truy cập nội dung.
        </p>

        <div className="space-y-2 text-xs">
          <label className="font-medium text-[#101828] block">Hình thức xử lý chế tài</label>
          <div className="space-y-2">
            <label className="flex items-center gap-2.5 p-3 rounded-xl border border-[#EAECF0] hover:bg-slate-50 cursor-pointer transition-colors">
              <input
                type="radio"
                name="violationType"
                value="suspend"
                checked={violationType === 'suspend'}
                onChange={() => setViolationType('suspend')}
                className="text-[#D92D20] focus:ring-[#D92D20]"
              />
              <div>
                <div className="font-semibold text-[#101828]">Tạm ẩn khóa học (Soft Unpublish)</div>
                <div className="text-[11px] text-[#667085]">Giảng viên có 14 ngày để kháng nghị hoặc cập nhật lại tài nguyên vi phạm.</div>
              </div>
            </label>
            <label className="flex items-center gap-2.5 p-3 rounded-xl border border-[#EAECF0] hover:bg-slate-50 cursor-pointer transition-colors">
              <input
                type="radio"
                name="violationType"
                value="unpublish"
                checked={violationType === 'unpublish'}
                onChange={() => setViolationType('unpublish')}
                className="text-[#D92D20] focus:ring-[#D92D20]"
              />
              <div>
                <div className="font-semibold text-[#101828]">Khóa vĩnh viễn &amp; Hủy hợp đồng đào tạo</div>
                <div className="text-[11px] text-[#667085]">Áp dụng cho các vi phạm nghiêm trọng về sở hữu trí tuệ hoặc nội dung cấm.</div>
              </div>
            </label>
          </div>
        </div>

        <div>
          <label className="block font-medium text-xs text-[#101828] mb-1">Ghi chú biên bản xử lý nội bộ</label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={2}
            className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD] text-xs bg-[#F8F9FC] focus:bg-white focus:outline-none focus:border-[#D92D20]"
            placeholder="Căn cứ điều khoản 4.2 quy chế xuất bản nội dung LMS..."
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
            Xác Nhận Chế Tài
          </button>
        </div>
      </div>
    </div>
  );
}
