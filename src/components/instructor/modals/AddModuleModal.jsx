import React from 'react';

export default function AddModuleModal({
  isOpen,
  onClose,
  setIsAddModuleModalOpen = onClose,
  editingModuleIndex,
  moduleTitleInput,
  setModuleTitleInput,
  handleSaveModule
}) {
  if (!isOpen) return null;
  return (
        <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-pop-in">
          <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#EAECF0] pb-3">
              <h3 className="text-base font-bold text-[#101828]">
                {editingModuleIndex !== null ? 'Chỉnh Sửa Module' : 'Thêm Module Mới'}
              </h3>
              <button
                type="button"
                onClick={() => setIsAddModuleModalOpen(false)}
                className="p-1 rounded text-[#98A2B3] hover:text-[#101828] cursor-pointer"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>

            <form onSubmit={handleSaveModule} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#344054]">Tên Module đề cương *</label>
                <input
                  type="text"
                  required
                  value={moduleTitleInput}
                  onChange={(e) => setModuleTitleInput(e.target.value)}
                  placeholder="Ví dụ: Bảo mật & Phân quyền Microservices"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828] focus:outline-none focus:border-[#D92D20]"
                />
                <p className="text-[11px] text-[#667085] mt-1.5">
                  Chỉ cần nhập tên nội dung chương — hệ thống tự động đánh số Chương 1, 2, ... theo thứ tự hiển thị.
                </p>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddModuleModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#EAECF0] text-xs font-bold text-[#344054] hover:bg-slate-50 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  Lưu Module
                </button>
              </div>
            </form>
          </div>
        </div>
  );
}
