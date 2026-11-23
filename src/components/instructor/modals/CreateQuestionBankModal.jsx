import React, { useState } from 'react';

export default function CreateQuestionBankModal({
  isOpen,
  onClose,
  onCreateBank
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMessage('Vui lòng nhập tên ngân hàng đề thi.');
      return;
    }
    setErrorMessage('');
    setIsSubmitting(true);
    try {
      const success = await onCreateBank(name.trim(), description.trim());
      if (success) {
        setName('');
        setDescription('');
        onClose();
      }
    } catch (err) {
      setErrorMessage(err.message || 'Không thể tạo ngân hàng đề thi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[110] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-pop-in">
      <div className="bg-white rounded-3xl border border-[#EAECF0] shadow-2xl w-full max-w-md p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-[#EAECF0] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-rose-50 flex items-center justify-center text-[#D92D20]">
              <span className="material-symbols-outlined text-base">folder_special</span>
            </div>
            <div>
              <h3 className="text-base font-bold text-[#101828]">Tạo Ngân Hàng Đề Thi Mới</h3>
              <p className="text-xs text-[#667085]">Khởi tạo danh mục ngân hàng để quản lý và gán câu hỏi</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-[#98A2B3] hover:text-[#101828] cursor-pointer"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        {errorMessage && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-medium">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-[#344054]">Tên ngân hàng đề thi *</label>
            <input
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ví dụ: Ngân hàng Kiến trúc Microservices, Đề thi Java..."
              className="w-full px-3 py-2 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828] focus:border-[#D92D20] focus:outline-none shadow-2xs font-medium"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-[#344054]">Mô tả chi tiết</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mô tả mục đích, phạm vi kiến thức sát hạch của ngân hàng câu hỏi..."
              className="w-full p-3 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828] focus:border-[#D92D20] focus:outline-none shadow-2xs"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2 border-t border-[#EAECF0]">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-[#EAECF0] text-xs font-bold text-[#344054] hover:bg-slate-50 cursor-pointer disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !name.trim()}
              className="px-4 py-2 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
            >
              {isSubmitting && <span className="material-symbols-outlined text-sm animate-spin">progress_activity</span>}
              <span>{isSubmitting ? 'Đang tạo...' : 'Tạo Ngân Hàng'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
