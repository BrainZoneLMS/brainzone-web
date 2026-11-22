import React from 'react';

export default function ChangeLogModal({
  isOpen,
  onClose,
  setIsChangeLogModalOpen = onClose,
  currentCourse,
  courseData
}) {
  if (!isOpen) return null;

  const modules = courseData?.modules || [];
  const totalLessons = modules.reduce((sum, m) => sum + (m.lessons?.length || 0), 0);

  return (
    <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-pop-in">
      <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xl w-full max-w-lg p-6 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EAECF0] pb-3">
          <div>
            <div className="text-[10px] font-mono font-bold text-[#667085] uppercase">
              {currentCourse?.code || 'CRS'}
            </div>
            <h3 className="text-base font-bold text-[#101828]">
              Cấu Trúc Đề Cương Nộp Kiểm Duyệt
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setIsChangeLogModalOpen(false)}
            className="p-1 rounded text-[#98A2B3] hover:text-[#101828] cursor-pointer"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        {/* Course Summary */}
        <div className="p-3.5 rounded-xl bg-slate-50 border border-[#EAECF0] text-xs space-y-1">
          <div className="font-bold text-[#101828]">
            {currentCourse?.title || courseData?.title || 'Khóa học'}
          </div>
          <div className="text-[#667085] flex items-center gap-2">
            <span>Tổng cộng: <strong className="text-[#101828]">{modules.length} chương mục</strong></span>
            <span>•</span>
            <span><strong className="text-[#101828]">{totalLessons} bài học</strong></span>
          </div>
        </div>

        {/* Modules & Lessons List */}
        <div className="space-y-2.5 max-h-72 overflow-y-auto custom-scrollbar pr-1 text-xs">
          {modules.length === 0 ? (
            <div className="p-4 text-center text-[#667085] italic bg-slate-50 rounded-xl">
              Chưa có chương mục nào trong đề cương.
            </div>
          ) : (
            modules.map((m, mIdx) => (
              <div
                key={m.id || mIdx}
                className="p-3 rounded-xl border border-[#EAECF0] bg-white shadow-2xs space-y-2"
              >
                <div className="flex items-center justify-between font-bold text-[#101828]">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="material-symbols-outlined text-base text-[#D92D20]">folder</span>
                    <span className="truncate">{m.title || `Chương ${mIdx + 1}`}</span>
                  </div>
                  <span className="text-[11px] font-mono text-[#667085] shrink-0 font-normal">
                    {m.lessons?.length || 0} bài học
                  </span>
                </div>

                {m.lessons && m.lessons.length > 0 && (
                  <div className="pl-6 space-y-1 border-l-2 border-slate-100 ml-2">
                    {m.lessons.map((l, lIdx) => (
                      <div
                        key={l.id || lIdx}
                        className="flex items-center justify-between py-1 text-[11px] text-[#475467]"
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="material-symbols-outlined text-xs text-[#667085]">
                            {l.type === 'reading' ? 'article' : 'play_circle'}
                          </span>
                          <span className="truncate">{l.title}</span>
                        </div>
                        <span className="font-mono text-[#667085] shrink-0 ml-2">
                          {l.duration || (l.type === 'reading' ? 'Đọc' : 'Video')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="pt-2 flex items-center justify-end border-t border-[#EAECF0]">
          <button
            type="button"
            onClick={() => setIsChangeLogModalOpen(false)}
            className="px-4 py-2 rounded-xl bg-[#101828] text-white text-xs font-bold cursor-pointer hover:bg-black transition-colors"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
