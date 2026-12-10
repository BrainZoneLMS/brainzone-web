import React from 'react';

export default function InstructorCurriculumTab({
  courseData,
  setCourseData,
  isCourseLocked = false,
  expandedModules,
  loadingQuizModules = {},
  setIsAssignQuestionsModalOpen,
  setAssignQuizModuleIndex,
  setIsQuizScoreModalOpen,
  setSelectedQuizDetail,
  handleToggleModuleExpand,
  handleExpandAllModules,
  handleOpenAddModule,
  handleOpenEditModule,
  handleMoveModule,
  handleDeleteModule,
  handleOpenAddLesson,
  handleOpenEditLesson,
  handleDeleteLesson,
  handleToggleLessonFreePreview,
  handleQuickManageMedia,
  addToast
}) {
  return (
              <section className="space-y-6 animate-pop-in">
                {/* Header (Ghi trực tiếp xuống nền như Video & Tài Liệu) */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h1 className="text-2xl font-bold text-[#101828] tracking-tight">
                      Cấu Trúc Đề Cương
                    </h1>
                    <p className="text-sm text-[#475467] mt-1">
                      Đang quản trị {(courseData?.modules || []).length} modules • {(courseData?.modules || []).reduce((acc, m) => acc + (m?.lessons?.length || 0), 0)} bài giảng
                    </p>
                  </div>
                  <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
                    <button
                      type="button"
                      onClick={() => handleExpandAllModules(true)}
                      className="h-9 sm:h-10 px-3.5 rounded-xl bg-white border border-[#EAECF0] hover:bg-slate-50 text-xs sm:text-sm font-medium text-[#344054] shadow-2xs cursor-pointer transition-colors"
                    >
                      Mở rộng tất cả
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExpandAllModules(false)}
                      className="h-9 sm:h-10 px-3.5 rounded-xl bg-white border border-[#EAECF0] hover:bg-slate-50 text-xs sm:text-sm font-medium text-[#344054] shadow-2xs cursor-pointer transition-colors"
                    >
                      Thu gọn
                    </button>
                    <button
                      type="button"
                      disabled={isCourseLocked}
                      onClick={handleOpenAddModule}
                      className="h-9 sm:h-10 px-4 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white font-medium text-xs sm:text-sm shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      <span className="material-symbols-outlined text-base">add</span>
                      <span>Thêm Module</span>
                    </button>
                  </div>
                </div>

                {/* Module List */}
                <div className="space-y-4">
                  {(courseData?.modules || []).length === 0 ? (
                    <div className="bg-white rounded-2xl border border-dashed border-[#EAECF0] p-12 text-center space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
                        <span className="material-symbols-outlined text-2xl">menu_book</span>
                      </div>
                      <div className="font-bold text-sm text-[#101828]">Chưa có module bài giảng nào</div>
                      <p className="text-xs text-[#667085] max-w-md mx-auto">
                        Bắt đầu xây dựng khóa học bằng cách thêm Module đầu tiên.
                      </p>
                      <button
                        type="button"
                        disabled={isCourseLocked}
                        onClick={handleOpenAddModule}
                        className="px-4 py-2 rounded-xl bg-[#D92D20] text-white text-xs font-bold shadow-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <span className="material-symbols-outlined text-base">add</span>
                        <span>Thêm Module Mới</span>
                      </button>
                    </div>
                  ) : (
                    courseData.modules.map((mod, modIdx) => {
                    const isExpanded = Boolean(expandedModules[mod.id]);
                    return (
                      <div
                        key={mod.id}
                        className="bg-white rounded-2xl border border-[#EAECF0] shadow-xs overflow-hidden transition-all"
                      >
                        {/* Module Card Header */}
                        <div className="p-4 sm:p-5 flex items-center justify-between gap-3 bg-slate-50/70 border-b border-[#EAECF0]">
                          <div
                            onClick={() => handleToggleModuleExpand(mod.id)}
                            className="flex items-center gap-3 cursor-pointer flex-1 min-w-0"
                          >
                            <span className={`material-symbols-outlined text-xl text-[#667085] transition-transform ${isExpanded ? 'rotate-90 text-[#101828]' : ''}`}>
                              chevron_right
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-bold text-[#D92D20]">
                                  Module {modIdx + 1}
                                </span>
                                {mod.hasDraftEdits && (
                                  <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200">
                                    Đã chỉnh sửa nháp
                                  </span>
                                )}
                              </div>
                              <h3 className="text-sm sm:text-base font-bold text-[#101828] truncate mt-0.5">
                                {mod.title}
                              </h3>
                            </div>
                          </div>

                          {/* Module Actions */}
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={isCourseLocked || modIdx === 0}
                              onClick={() => handleMoveModule(modIdx, -1)}
                              className="p-1.5 rounded-lg border border-[#EAECF0] bg-white hover:bg-slate-50 text-[#667085] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer shadow-2xs"
                              title="Di chuyển lên trên"
                            >
                              <span className="material-symbols-outlined text-base">arrow_upward</span>
                            </button>
                            <button
                              type="button"
                              disabled={isCourseLocked || modIdx === courseData.modules.length - 1}
                              onClick={() => handleMoveModule(modIdx, 1)}
                              className="p-1.5 rounded-lg border border-[#EAECF0] bg-white hover:bg-slate-50 text-[#667085] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer shadow-2xs"
                              title="Di chuyển xuống dưới"
                            >
                              <span className="material-symbols-outlined text-base">arrow_downward</span>
                            </button>
                            <button
                              type="button"
                              disabled={isCourseLocked}
                              onClick={() => handleOpenEditModule(modIdx)}
                              className="p-1.5 rounded-lg border border-[#EAECF0] bg-white hover:bg-slate-50 text-[#667085] hover:text-[#101828] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer shadow-2xs"
                              title="Chỉnh sửa tên Module"
                            >
                              <span className="material-symbols-outlined text-base">edit</span>
                            </button>
                            <button
                              type="button"
                              disabled={isCourseLocked}
                              onClick={() => handleOpenAddLesson(modIdx)}
                              className="px-2.5 py-1.5 rounded-lg bg-white border border-[#EAECF0] hover:bg-slate-50 text-xs font-bold text-[#344054] flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shadow-2xs"
                            >
                              <span className="material-symbols-outlined text-sm text-[#D92D20]">add</span>
                              <span>Bài học</span>
                            </button>
                            <button
                              type="button"
                              disabled={isCourseLocked}
                              onClick={() => handleDeleteModule(modIdx)}
                              className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer shadow-2xs"
                              title="Xóa Module"
                            >
                              <span className="material-symbols-outlined text-base">delete</span>
                            </button>
                          </div>
                        </div>

                        {/* Module Content (Expanded) */}
                        {isExpanded && (
                          <div className="p-4 sm:p-5 space-y-3">
                            {/* Lessons List */}
                            {mod.lessons.length === 0 ? (
                              <div className="py-8 text-center text-xs text-[#667085]">
                                Chưa có bài học nào trong module này. Bấm "+ Bài học" để bắt đầu soạn.
                              </div>
                            ) : (
                              <div className="space-y-2">
                                {mod.lessons.map((les, lesIdx) => (
                                  <div
                                    key={les.id}
                                    className="p-3.5 rounded-xl border border-[#EAECF0] bg-white hover:border-slate-300 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs"
                                  >
                                    <div className="flex items-center gap-3 min-w-0">
                                      <span className="material-symbols-outlined text-base text-[#98A2B3] shrink-0">drag_indicator</span>
                                      <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                                        <span className="material-symbols-outlined text-base text-[#344054]">
                                          {les.type === 'video' ? 'play_circle' : 'article'}
                                        </span>
                                      </div>
                                      <div className="min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                          <span className="text-xs font-bold text-[#101828] truncate">{les.title}</span>
                                          {les.freePreview && (
                                            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                              HỌC THỬ
                                            </span>
                                          )}
                                          {les.isNewInDraft && (
                                            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                              NHÁP MỚI
                                            </span>
                                          )}
                                        </div>
                                        <div className="text-xs text-[#667085] flex items-center gap-2 mt-0.5">
                                          <span>{les.duration}</span>
                                          <span>•</span>
                                          <span>{les.attachments.length} tài liệu</span>
                                          {les.type === 'video' && (
                                            <>
                                              <span>•</span>
                                              <span className="text-emerald-700 font-semibold">1080p HLS Ready</span>
                                            </>
                                          )}
                                        </div>
                                      </div>
                                    </div>

                                    {/* Lesson Actions */}
                                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                                      <label className={`flex items-center gap-1.5 text-xs text-[#475467] mr-2 ${isCourseLocked ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}>
                                        <input
                                          type="checkbox"
                                          disabled={isCourseLocked}
                                          checked={Boolean(les.freePreview)}
                                          onChange={(e) => handleToggleLessonFreePreview(modIdx, lesIdx, e.target.checked)}
                                          className="rounded text-[#D92D20] focus:ring-[#D92D20] disabled:cursor-not-allowed"
                                        />
                                        <span>Xem thử</span>
                                      </label>
                                      <button
                                        type="button"
                                        onClick={() => handleQuickManageMedia(les.id)}
                                        className="px-2.5 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-[#EAECF0] text-xs font-bold text-[#344054] flex items-center gap-1 cursor-pointer shadow-2xs"
                                        title="Quản lý video và tài liệu đính kèm"
                                      >
                                        <span className="material-symbols-outlined text-sm text-blue-600">video_library</span>
                                        <span>Media</span>
                                      </button>
                                      <button
                                        type="button"
                                        disabled={isCourseLocked}
                                        onClick={() => handleOpenEditLesson(modIdx, lesIdx)}
                                        className="p-1.5 rounded-lg border border-[#EAECF0] bg-white hover:bg-slate-50 text-[#667085] hover:text-[#101828] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer shadow-2xs"
                                        title="Sửa bài học"
                                      >
                                        <span className="material-symbols-outlined text-base">edit</span>
                                      </button>
                                      <button
                                        type="button"
                                        disabled={isCourseLocked}
                                        onClick={() => handleDeleteLesson(modIdx, lesIdx)}
                                        className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer shadow-2xs"
                                        title="Xóa bài học"
                                      >
                                        <span className="material-symbols-outlined text-base">delete</span>
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}

                            {/* Quiz Card for Module */}
                            <div className="pt-2">
                              {loadingQuizModules[mod.id] && !mod.quiz ? (
                                <div className="p-4 rounded-xl border border-[#EAECF0] bg-slate-50/70 flex items-center gap-3 text-xs text-[#667085]">
                                  <span className="material-symbols-outlined text-lg animate-spin text-blue-600">progress_activity</span>
                                  <span>Đang tải thông tin bài kiểm tra của module...</span>
                                </div>
                              ) : mod.quiz ? (
                                <div className="p-4 rounded-xl border border-blue-200 bg-blue-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                  <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                                      <span className="material-symbols-outlined text-xl">quiz</span>
                                    </div>
                                    <div>
                                      <div className="flex items-center gap-2">
                                        <span className="text-xs font-bold text-blue-900 font-mono">BÀI KIỂM TRA ĐÁNH GIÁ</span>
                                        <span className="px-2 py-0.2 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-300">
                                          {mod.quiz.questionCount} câu hỏi
                                        </span>
                                        <span
                                          className={`px-2 py-0.2 rounded-full text-[10px] font-bold border ${
                                            String(mod.quiz.status || 'DRAFT').toUpperCase() === 'PUBLISHED'
                                              ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                              : 'bg-amber-100 text-amber-800 border-amber-300'
                                          }`}
                                        >
                                          {String(mod.quiz.status || 'DRAFT').toUpperCase() === 'PUBLISHED' ? 'Đã xuất bản' : 'Bản nháp'}
                                        </span>
                                      </div>
                                      <div className="text-sm font-bold text-[#101828] mt-0.5">{mod.quiz.title}</div>
                                      <div className="text-xs text-[#475467] mt-0.5">
                                        Thời lượng: {mod.quiz.duration} phút • Điểm đạt: {mod.quiz.passScore}%
                                      </div>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2 shrink-0">
                                    <button
                                      type="button"
                                      disabled={isCourseLocked}
                                      onClick={() => {
                                        setAssignQuizModuleIndex(modIdx);
                                        setIsAssignQuestionsModalOpen(true);
                                      }}
                                      className="px-3 py-1.5 rounded-lg bg-white border border-blue-200 hover:bg-blue-50 text-xs font-bold text-blue-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shadow-2xs"
                                    >
                                      Gán câu hỏi
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedQuizDetail(mod.quiz);
                                        setIsQuizScoreModalOpen(true);
                                      }}
                                      className="px-3 py-1.5 rounded-lg bg-white border border-[#EAECF0] hover:bg-slate-50 text-xs font-bold text-[#344054] cursor-pointer shadow-2xs"
                                    >
                                      Kết quả thi
                                    </button>
                                    <button
                                      type="button"
                                      disabled={isCourseLocked}
                                      onClick={() => {
                                        if (isCourseLocked) return;
                                        const chId = mod.chapterId || mod.id;
                                        try {
                                          if (chId) localStorage.removeItem(`quiz_chapter_${chId}`);
                                        } catch {
                                          // ignore
                                        }
                                        setCourseData((prev) => {
                                          const next = [...prev.modules];
                                          next[modIdx] = { ...next[modIdx], quiz: null, hasDraftEdits: true };
                                          return { ...prev, modules: next };
                                        });
                                        addToast('Đã gỡ bài kiểm tra', `Đã gỡ quiz khỏi ${mod.title}`, 'info');
                                      }}
                                      className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer shadow-2xs"
                                      title="Gỡ quiz"
                                    >
                                      <span className="material-symbols-outlined text-base">close</span>
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  disabled={isCourseLocked}
                                  onClick={() => {
                                    if (isCourseLocked) return;
                                    setCourseData((prev) => {
                                      const next = [...prev.modules];
                                      next[modIdx] = {
                                        ...next[modIdx],
                                        quiz: {
                                          id: `quiz-${modIdx + 1}`,
                                          title: `Bài Kiểm Tra Đánh Giá: ${mod.title}`,
                                          duration: 30,
                                          passScore: 80,
                                          questionCount: 5
                                        },
                                        hasDraftEdits: true
                                      };
                                      return { ...prev, modules: next };
                                    });
                                    addToast('Gắn bài kiểm tra', `Đã tạo quiz đánh giá cho ${mod.title}`, 'success');
                                  }}
                                  className="w-full py-3 rounded-xl border border-dashed border-[#EAECF0] hover:border-blue-400 bg-slate-50/50 hover:bg-blue-50/30 text-xs font-bold text-[#475467] hover:text-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 cursor-pointer"
                                >
                                  <span className="material-symbols-outlined text-base text-blue-600">add_task</span>
                                  <span>+ Gắn bài kiểm tra đánh giá cho module này</span>
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
                </div>
              </section>
  );
}
