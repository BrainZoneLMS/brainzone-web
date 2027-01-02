import React from 'react';

export default function InstructorQaTab({
  qaThreads,
  qaFilter,
  setQaFilter,
  qaReplyInputs,
  setQaReplyInputs,
  filteredQaThreads,
  handleTogglePinQa,
  handleToggleResolveQa,
  handleSubmitQaReply
}) {
  return (
              <section className="space-y-6 animate-pop-in">
                {/* Header & Filter Pills (Ghi trực tiếp xuống nền như Video & Tài Liệu) */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h1 className="text-2xl font-bold text-[#101828] tracking-tight">
                      Hỏi Đáp &amp; Thảo Luận
                    </h1>
                    <p className="text-sm text-[#475467] mt-1">
                      Giải đáp các thắc mắc kiến trúc kỹ thuật trực tiếp từ cộng đồng học viên
                    </p>
                  </div>
                  <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
                    <button
                      type="button"
                      onClick={() => setQaFilter('all')}
                      className={`h-8 sm:h-9 px-3 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                        qaFilter === 'all'
                          ? 'bg-[#101828] text-white shadow-2xs'
                          : 'bg-white border border-[#EAECF0] text-[#344054] hover:bg-slate-50'
                      }`}
                    >
                      Tất cả ({qaThreads.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setQaFilter('unresolved')}
                      className={`h-8 sm:h-9 px-3 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                        qaFilter === 'unresolved'
                          ? 'bg-[#101828] text-white shadow-2xs'
                          : 'bg-white border border-[#EAECF0] text-[#344054] hover:bg-slate-50'
                      }`}
                    >
                      Chưa trả lời ({qaThreads.filter((t) => !t.isResolved).length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setQaFilter('pinned')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        qaFilter === 'pinned'
                          ? 'bg-[#101828] text-white shadow-2xs'
                          : 'bg-white border border-[#EAECF0] text-[#344054] hover:bg-slate-50'
                      }`}
                    >
                      Đã ghim ({qaThreads.filter((t) => t.isPinned).length})
                    </button>
                  </div>
                </div>

                {/* Q&A Thread List */}
                <div className="space-y-4">
                  {filteredQaThreads.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-dashed border-[#EAECF0] p-12 text-center space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
                        <span className="material-symbols-outlined text-2xl">forum</span>
                      </div>
                      <div className="font-bold text-sm text-[#101828]">Chưa có câu hỏi thảo luận nào</div>
                      <p className="text-xs text-[#667085] max-w-md mx-auto">
                        Khi học viên gửi thắc mắc liên quan đến bài giảng, các câu hỏi sẽ hiển thị tại đây để bạn giải đáp.
                      </p>
                    </div>
                  ) : (
                    filteredQaThreads.map((thread) => (
                    <div
                      key={thread.id}
                      data-testid="instructor-qa-thread"
                      className="bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-xs space-y-4"
                    >
                      {/* Thread Header */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#F2F4F7] pb-3">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center font-bold text-xs text-[#344054] shrink-0">
                            {thread.studentName.split(' ').slice(-1)[0][0]}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-sm text-[#101828]">{thread.studentName}</span>
                              <span className="text-xs text-[#667085]">{thread.studentEmail}</span>
                              {thread.isPinned && (
                                <span className="px-2 py-0.2 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                  ĐÃ GHIM
                                </span>
                              )}
                              {thread.isResolved ? (
                                <span className="px-2 py-0.2 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  ĐÃ GIẢI QUYẾT
                                </span>
                              ) : (
                                <span className="px-2 py-0.2 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                  CHỜ TRẢ LỜI
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-[#667085] mt-0.5">
                              {thread.lessonContext} • {thread.time}
                            </div>
                          </div>
                        </div>

                        {/* Thread Action Buttons */}
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleTogglePinQa(thread.id)}
                            className="px-2.5 py-1.5 rounded-lg border border-[#EAECF0] bg-white hover:bg-slate-50 text-xs font-semibold text-[#344054] cursor-pointer shadow-2xs"
                          >
                            {thread.isPinned ? 'Bỏ ghim' : 'Ghim câu hỏi'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleResolveQa(thread.id)}
                            className="px-2.5 py-1.5 rounded-lg border border-[#EAECF0] bg-white hover:bg-slate-50 text-xs font-semibold text-[#344054] cursor-pointer shadow-2xs"
                          >
                            {thread.isResolved ? 'Mở lại' : 'Đánh dấu xong'}
                          </button>
                        </div>
                      </div>

                      {/* Question Content */}
                      <p className="text-sm text-[#101828] leading-relaxed font-medium">
                        {thread.content}
                      </p>

                      {/* Instructor Replies List */}
                      {thread.replies.length > 0 && (
                        <div className="space-y-3 pt-2">
                          {thread.replies.map((rep) => (
                            <div
                              key={rep.id}
                              className="p-4 rounded-xl bg-slate-50 border border-[#EAECF0] space-y-1.5"
                            >
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-bold text-[#A8241D]">{rep.author}</span>
                                <span className="text-[#667085]">{rep.time}</span>
                              </div>
                              <p className="text-xs text-[#344054] leading-relaxed">{rep.content}</p>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Reply Form */}
                      <div className="pt-2 flex flex-col sm:flex-row gap-2">
                        <textarea
                          rows={2}
                          value={qaReplyInputs[thread.id] || ''}
                          onChange={(e) =>
                            setQaReplyInputs((prev) => ({ ...prev, [thread.id]: e.target.value }))
                          }
                          placeholder="Nhập câu trả lời chuyên sâu cho học viên..."
                          className="flex-1 p-3 rounded-xl border border-[#EAECF0] text-xs bg-slate-50/50 text-[#101828] focus:outline-none focus:border-[#A8241D] shadow-2xs"
                        />
                        <button
                          type="button"
                          onClick={() => handleSubmitQaReply(thread.id)}
                          className="px-4 py-2.5 rounded-xl bg-[#A8241D] hover:bg-[#B42318] text-white font-bold text-xs shadow-xs cursor-pointer shrink-0 self-end sm:self-center"
                        >
                          Gửi Phản Hồi
                        </button>
                      </div>
                    </div>
                  ))
                )}
                </div>
              </section>
  );
}
