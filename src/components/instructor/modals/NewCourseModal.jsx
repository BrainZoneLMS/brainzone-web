import React from 'react';

export default function NewCourseModal({
  isOpen,
  onClose,
  setIsNewCourseModalOpen = onClose,
  newCourseForm,
  setNewCourseForm,
  handleCreateCourseSubmit
}) {
  if (!isOpen) return null;
  return (
        <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-pop-in">
          <div className="bg-white rounded-3xl border border-[#EAECF0] shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto custom-scrollbar p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between border-b border-[#EAECF0] pb-4">
              <div>
                <h3 className="text-lg font-bold text-[#101828]">Khởi Tạo Khóa Học Mới</h3>
                <p className="text-xs text-[#667085] mt-0.5">Điền thông tin ban đầu để mở không gian thiết kế Studio</p>
              </div>
              <button
                type="button"
                onClick={() => setIsNewCourseModalOpen(false)}
                className="p-1.5 rounded-lg text-[#98A2B3] hover:text-[#101828] cursor-pointer"
              >
                <span className="material-symbols-outlined text-xl">close</span>
              </button>
            </div>

            <form onSubmit={handleCreateCourseSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#344054]">Tên khóa học *</label>
                <input
                  type="text"
                  required
                  value={newCourseForm.title}
                  onChange={(e) => setNewCourseForm({ ...newCourseForm, title: e.target.value })}
                  placeholder="Ví dụ: Thiết Kế Hệ Thống Event Streaming Với Kafka"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828] focus:outline-none focus:border-[#D92D20]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#344054]">Mã khóa học</label>
                  <input
                    type="text"
                    readOnly
                    value={newCourseForm.code}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#EAECF0] text-xs bg-slate-50 font-mono text-[#667085]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#344054]">Học phí dự kiến</label>
                  <input
                    type="text"
                    value={newCourseForm.price}
                    onChange={(e) => setNewCourseForm({ ...newCourseForm, price: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#344054]">Mô tả ngắn khóa học</label>
                <textarea
                  rows={3}
                  value={newCourseForm.description}
                  onChange={(e) => setNewCourseForm({ ...newCourseForm, description: e.target.value })}
                  placeholder="Mô tả mục tiêu và đối tượng học viên..."
                  className="w-full p-3.5 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828]"
                />
              </div>

              <div className="pt-4 border-t border-[#EAECF0] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsNewCourseModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#EAECF0] text-xs font-bold text-[#344054] hover:bg-slate-50 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  Bắt đầu thiết kế
                </button>
              </div>
            </form>
          </div>
        </div>
  );
}
