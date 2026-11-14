import React from 'react';

export default function AnnouncementModal({
  isOpen,
  onClose,
  setIsAnnouncementModalOpen = onClose,
  editingAnnouncementIndex,
  announcementForm,
  setAnnouncementForm,
  handleSaveAnnouncement
}) {
  if (!isOpen) return null;
  return (
        <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-pop-in">
          <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xl w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#EAECF0] pb-3">
              <h3 className="text-base font-bold text-[#101828]">
                {editingAnnouncementIndex !== null ? 'Chỉnh Sửa Bản Tin' : 'Phát Bản Tin Cho Học Viên'}
              </h3>
              <button
                type="button"
                onClick={() => setIsAnnouncementModalOpen(false)}
                className="p-1 rounded text-[#98A2B3] hover:text-[#101828] cursor-pointer"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>

            <form onSubmit={handleSaveAnnouncement} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#344054]">Tiêu đề bản tin *</label>
                <input
                  type="text"
                  required
                  value={announcementForm.title}
                  onChange={(e) => setAnnouncementForm({ ...announcementForm, title: e.target.value })}
                  placeholder="Ví dụ: Lịch Office Hour trực tuyến tháng này..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828] focus:outline-none focus:border-[#D92D20]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#344054]">Nội dung chi tiết *</label>
                <textarea
                  rows={5}
                  required
                  value={announcementForm.content}
                  onChange={(e) => setAnnouncementForm({ ...announcementForm, content: e.target.value })}
                  placeholder="Soạn nội dung thông báo cho học viên..."
                  className="w-full p-3.5 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAnnouncementModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#EAECF0] text-xs font-bold text-[#344054] hover:bg-slate-50 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  Phát Bản Tin
                </button>
              </div>
            </form>
          </div>
        </div>
  );
}
