import React from 'react';

export default function InstructorAnnouncementsTab({
  announcements,
  handleOpenCreateAnnouncement,
  handleOpenEditAnnouncement,
  handleDeleteAnnouncement
}) {
  return (
              <section className="space-y-6 animate-pop-in">
                {/* Header (Ghi trực tiếp xuống nền như Video & Tài Liệu) */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h1 className="text-2xl font-bold text-[#101828] tracking-tight">
                      Bản Tin &amp; Thông Báo
                    </h1>
                    <p className="text-sm text-[#475467] mt-1">
                      Gửi thông báo cập nhật, tài liệu bổ sung và lịch Office Hour trực tuyến đến học viên
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenCreateAnnouncement}
                    className="h-9 sm:h-10 px-4 rounded-xl bg-[#A8241D] hover:bg-[#881B15] text-white font-medium text-xs sm:text-sm shadow-xs flex items-center gap-1.5 cursor-pointer self-start sm:self-auto transition-colors"
                  >
                    <span className="material-symbols-outlined text-base">campaign</span>
                    <span>Tạo Bản Tin Mới</span>
                  </button>
                </div>

                {/* Announcements List */}
                <div className="space-y-4">
                  {announcements.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-dashed border-[#EAECF0] p-12 text-center space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
                        <span className="material-symbols-outlined text-2xl">campaign</span>
                      </div>
                      <div className="font-bold text-sm text-[#101828]">Chưa có bản tin nào</div>
                      <p className="text-xs text-[#667085] max-w-md mx-auto">
                        Gửi thông báo cập nhật, tài liệu bổ sung hoặc thông báo lịch Office Hour cho học viên.
                      </p>
                      <button
                        type="button"
                        onClick={handleOpenCreateAnnouncement}
                        className="px-4 py-2 rounded-xl bg-[#A8241D] text-white text-xs font-bold shadow-xs inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-base">campaign</span>
                        <span>Tạo Bản Tin Đầu Tiên</span>
                      </button>
                    </div>
                  ) : (
                    announcements.map((anc, idx) => (
                    <div
                      key={anc.id}
                      data-testid="instructor-announcement-card"
                      className="bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-xs space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#F2F4F7] pb-3">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-base font-bold text-[#101828]">{anc.title}</h3>
                          {anc.isEdited && (
                            <span className="px-2 py-0.2 rounded-full text-[10px] font-bold bg-slate-100 text-[#475467] border border-slate-200">
                              ĐÃ CHỈNH SỬA
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-[#667085]">
                          <span>{anc.time}</span>
                          <span>•</span>
                          <span className="text-emerald-700 font-semibold">{anc.inAppSent} thông báo app</span>
                          <span>•</span>
                          <span>{anc.emailSent} email</span>
                        </div>
                      </div>

                      <p className="text-xs text-[#475467] leading-relaxed">{anc.content}</p>

                      <div className="pt-2 flex items-center justify-end gap-2 border-t border-[#F2F4F7]">
                        <button
                          type="button"
                          onClick={() => handleOpenEditAnnouncement(idx)}
                          className="px-3 py-1.5 rounded-lg border border-[#EAECF0] bg-white hover:bg-slate-50 text-xs font-semibold text-[#344054] cursor-pointer shadow-2xs"
                        >
                          Chỉnh sửa
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAnnouncement(idx)}
                          className="px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-700 cursor-pointer shadow-2xs"
                        >
                          Xóa
                        </button>
                      </div>
                    </div>
                  ))
                )}
                </div>
              </section>
  );
}
