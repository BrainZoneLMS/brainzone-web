import React from 'react';

export default function ConfirmModal({
  isOpen,
  onClose,
  title,
  message,
  onConfirm,
  confirmText = 'Xác nhận',
  confirmClass = 'bg-[#D92D20] text-white'
}) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[110] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-pop-in">
      <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xl w-full max-w-sm p-6 space-y-4 text-center">
        <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
          <span className="material-symbols-outlined text-2xl">warning</span>
        </div>
        <div>
          <h4 className="text-base font-bold text-[#101828]">{title}</h4>
          <p className="text-xs text-[#667085] mt-1 leading-relaxed">{message}</p>
        </div>
        <div className="pt-2 flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-[#EAECF0] text-xs font-bold text-[#344054] hover:bg-slate-50 cursor-pointer"
          >
            Hủy bỏ
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer shadow-xs ${confirmClass}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
