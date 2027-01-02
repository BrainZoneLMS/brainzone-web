import React from 'react';
import NoteItem from './NoteItem';

/**
 * Accordion Chương -> nhóm Bài học -> danh sách NoteItem.
 */
export default function NotebookChapterGroup({
  chapter,
  isExpanded = true,
  onToggleExpand,
  searchQuery = '',
  onUpdateNote,
  onDeleteNote,
}) {
  const chapterHeading =
    chapter.chapterOrder && chapter.chapterOrder < 9999 && !/^Chương\s+\d+/i.test(chapter.chapterTitle || '')
      ? `Chương ${chapter.chapterOrder}: ${chapter.chapterTitle}`
      : chapter.chapterTitle;

  return (
    <div
      data-testid="notebook-chapter-group"
      className="bg-white rounded-2xl border border-[#ECECF1] shadow-xs overflow-hidden"
    >
      <button
        type="button"
        aria-expanded={isExpanded}
        onClick={onToggleExpand}
        className="w-full px-4 py-3 flex items-center justify-between gap-3 bg-[#F8FAFC] hover:bg-slate-100/70 transition-colors cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#E5382E]"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="material-symbols-outlined text-lg text-[#6E6E7A] shrink-0 transition-transform">
            {isExpanded ? 'expand_more' : 'chevron_right'}
          </span>
          <h4 className="font-bold text-xs sm:text-sm text-[#0E1424] truncate">
            {chapterHeading}
          </h4>
        </div>
        <span className="px-2 py-0.5 rounded-full bg-white border border-[#ECECF1] text-[11px] font-bold text-[#6E6E7A] shrink-0">
          {chapter.totalNotes} ghi chú
        </span>
      </button>

      {isExpanded && (
        <div className="divide-y divide-[#F1F2F6]">
          {chapter.lessons.map((lesson) => {
            const isReading = lesson.lessonType === 'READING';
            return (
              <div key={lesson.lessonId} data-testid="notebook-lesson-group" className="p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`material-symbols-outlined text-base shrink-0 ${
                        isReading ? 'text-blue-600' : 'text-[#E5382E]'
                      }`}
                    >
                      {isReading ? 'article' : 'play_circle'}
                    </span>
                    <span className="font-bold text-xs text-[#0E1424] truncate">
                      {lesson.lessonTitle}
                    </span>
                    {lesson.inCurriculum === false && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-semibold">
                        Bài cũ
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-[#8C8C9A] font-medium shrink-0">
                    {lesson.notes.length} ghi chú
                  </span>
                </div>

                <div className="space-y-2 pl-0 sm:pl-6">
                  {lesson.notes.map((note) => (
                    <NoteItem
                      key={note.id}
                      note={note}
                      searchQuery={searchQuery}
                      onUpdateNote={onUpdateNote}
                      onDeleteNote={onDeleteNote}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

