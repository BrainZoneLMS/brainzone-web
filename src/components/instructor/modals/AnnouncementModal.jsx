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
                  placeholder="Ví dụ: Đã cập nhật tài liệu kiến trúc & Lịch Office Hour..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828] focus:outline-none focus:border-[#D92D20] shadow-2xs font-medium"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#344054]">Nội dung chi tiết *</label>
                <textarea
                  rows={4}
                  required
                  value={announcementForm.content}
                  onChange={(e) => setAnnouncementForm({ ...announcementForm, content: e.target.value })}
                  placeholder="Soạn nội dung thông báo gửi đến toàn bộ học viên đã ghi danh..."
                  className="w-full p-3.5 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828] focus:outline-none focus:border-[#D92D20] shadow-2xs leading-relaxed"
                />
              </div>

              {/* Kênh phát thông báo theo UC-INS-09 & Sơ đồ UML (Actor Phụ: Hệ thống Email) */}
              <div className="p-3.5 rounded-2xl bg-slate-50/70 border border-[#EAECF0] space-y-2.5">
                <div className="text-xs font-bold text-[#344054] flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-base text-[#D92D20]">broadcast_on_personal</span>
                  <span>Kênh phát sóng thông báo (UC-INS-09)</span>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <label className="flex items-center gap-2 p-2 rounded-xl bg-white border border-[#EAECF0] cursor-pointer hover:border-slate-300">
                    <input
                      type="checkbox"
                      checked={announcementForm.sendInApp !== false}
                      onChange={(e) => setAnnouncementForm({ ...announcementForm, sendInApp: e.target.checked })}
                      className="rounded text-[#D92D20] focus:ring-[#D92D20]"
                    />
                    <div>
                      <span className="font-bold text-[#101828]">Thông báo In-App</span>
                      <p className="text-[10px] text-[#667085]">Chuông thông báo hệ thống</p>
                    </div>
                  </label>

                  <label className="flex items-center gap-2 p-2 rounded-xl bg-white border border-[#EAECF0] cursor-pointer hover:border-slate-300">
                    <input
                      type="checkbox"
                      checked={announcementForm.sendEmail !== false}
                      onChange={(e) => setAnnouncementForm({ ...announcementForm, sendEmail: e.target.checked })}
                      className="rounded text-[#D92D20] focus:ring-[#D92D20]"
                    />
                    <div>
                      <div className="flex items-center gap-1">
                        <span className="font-bold text-[#101828]">Gửi Email Học Viên</span>
                        <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-blue-50 text-blue-700">Actor Phụ</span>
                      </div>
                      <p className="text-[10px] text-[#667085]">Hệ thống Email tự động</p>
                    </div>
                  </label>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-[#EAECF0]">
                <button
                  type="button"
                  onClick={() => setIsAnnouncementModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#EAECF0] text-xs font-bold text-[#344054] hover:bg-slate-50 cursor-pointer transition-colors"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white text-xs font-bold shadow-xs cursor-pointer transition-all flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-base">send</span>
                  <span>Phát Đi Thông Báo</span>
                </button>
              </div>
            </form>
          </div>
        </div>
  );
}
