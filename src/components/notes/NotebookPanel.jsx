import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  buildCourseRailItems,
  filterNotes,
  groupNotesHierarchy,
} from '../../utils/notebookSelectors';
import NotebookCourseRail from './NotebookCourseRail';
import NotebookToolbar from './NotebookToolbar';
import NotebookChapterGroup from './NotebookChapterGroup';

const UNDO_DELAY_MS = 5000;

function NotebookSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 animate-pulse" aria-busy="true">
      <div className="lg:col-span-4 xl:col-span-3 bg-white rounded-2xl border border-[#ECECF1] p-4 space-y-2.5">
        <div className="h-3 w-24 bg-slate-200 rounded" />
        <div className="h-9 w-full bg-slate-100 rounded-xl" />
        <div className="h-9 w-full bg-slate-100 rounded-xl" />
        <div className="h-9 w-3/4 bg-slate-100 rounded-xl" />
      </div>
      <div className="lg:col-span-8 xl:col-span-9 space-y-3">
        <div className="h-24 bg-white rounded-2xl border border-[#ECECF1]" />
        <div className="h-44 bg-white rounded-2xl border border-[#ECECF1]" />
      </div>
    </div>
  );
}

/**
 * Sổ Tay Ghi Chú theo Khóa học (2 cột: Rail khóa học bên trái + Nhóm Chương/Bài bên phải).
 * Hỗ trợ tìm kiếm, lọc Video/Bài đọc, sắp xếp theo giáo trình, sửa inline, xóa có Hoàn tác 5s và đồng bộ URL.
 */
export default function NotebookPanel({
  notes = [],
  enrolledCourses = [],
  loading = false,
  onUpdateNote,
  onDeleteNoteConfirmed,
  onSwitchToCourses,
}) {
  const [searchParams, setSearchParams] = useSearchParams();

  const [selectedCourseId, setSelectedCourseId] = useState(
    () => searchParams.get('course') || 'all'
  );
  const [typeFilter, setTypeFilter] = useState(() => {
    const t = (searchParams.get('type') || 'all').toUpperCase();
    return t === 'VIDEO' || t === 'READING' ? t : 'all';
  });
  const [searchQuery, setSearchQuery] = useState(() => searchParams.get('q') || '');
  const [sortMode, setSortMode] = useState(() => {
    const s = searchParams.get('sort') || 'curriculum';
    return s === 'newest' || s === 'oldest' ? s : 'curriculum';
  });
  const [collapsedChapters, setCollapsedChapters] = useState(() => new Set());

  // Undo Delete queue (optimistic UI: ẩn tạm 5s trước khi gọi DELETE thật)
  const [pendingDelete, setPendingDelete] = useState(null); // { note, timerId }
  const pendingDeleteRef = useRef(null);

  useEffect(() => {
    pendingDeleteRef.current = pendingDelete;
  }, [pendingDelete]);

  // Nếu unmount mà vẫn còn bản ghi đang chờ xóa -> commit xóa ngay để không mất hành động
  useEffect(() => {
    return () => {
      const pending = pendingDeleteRef.current;
      if (pending) {
        clearTimeout(pending.timerId);
        onDeleteNoteConfirmed?.(pending.note.id).catch?.(() => {});
      }
    };
  }, [onDeleteNoteConfirmed]);

  // Đồng bộ filter lên URL (?tab=notes&course=...&type=...&q=...&sort=...)
  useEffect(() => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set('tab', 'notes');
        if (selectedCourseId && selectedCourseId !== 'all') next.set('course', selectedCourseId);
        else next.delete('course');

        if (typeFilter && typeFilter !== 'all') next.set('type', typeFilter);
        else next.delete('type');

        if (searchQuery.trim()) next.set('q', searchQuery.trim());
        else next.delete('q');

        if (sortMode && sortMode !== 'curriculum') next.set('sort', sortMode);
        else next.delete('sort');

        return next;
      },
      { replace: true }
    );
  }, [selectedCourseId, typeFilter, searchQuery, sortMode, setSearchParams]);

  // Danh sách ghi chú khả dụng (trừ bản ghi đang trong cửa sổ Hoàn tác 5s)
  const visibleBaseNotes = useMemo(() => {
    if (!pendingDelete) return notes;
    return notes.filter((n) => n.id !== pendingDelete.note.id);
  }, [notes, pendingDelete]);

  const railCourses = useMemo(
    () => buildCourseRailItems(visibleBaseNotes, enrolledCourses),
    [visibleBaseNotes, enrolledCourses]
  );

  // Số đếm theo loại trong phạm vi khóa học đang chọn
  const scopeNotes = useMemo(
    () => filterNotes(visibleBaseNotes, { courseId: selectedCourseId, type: 'all', query: '' }),
    [visibleBaseNotes, selectedCourseId]
  );

  const typeCounts = useMemo(() => {
    let video = 0;
    let reading = 0;
    for (const n of scopeNotes) {
      if (String(n?.lessonType || 'VIDEO').toUpperCase() === 'READING') reading += 1;
      else video += 1;
    }
    return { all: scopeNotes.length, video, reading };
  }, [scopeNotes]);

  const filteredNotes = useMemo(
    () =>
      filterNotes(visibleBaseNotes, {
        courseId: selectedCourseId,
        type: typeFilter,
        query: searchQuery,
      }),
    [visibleBaseNotes, selectedCourseId, typeFilter, searchQuery]
  );

  const groupedCourses = useMemo(
    () => groupNotesHierarchy(filteredNotes, sortMode),
    [filteredNotes, sortMode]
  );

  const allChapterKeys = useMemo(
    () => groupedCourses.flatMap((c) => c.chapters.map((ch) => ch.chapterKey)),
    [groupedCourses]
  );

  const allExpanded = allChapterKeys.length > 0 && collapsedChapters.size === 0;

  const handleToggleChapter = (chapterKey) => {
    setCollapsedChapters((prev) => {
      const next = new Set(prev);
      if (next.has(chapterKey)) next.delete(chapterKey);
      else next.add(chapterKey);
      return next;
    });
  };

  const handleToggleExpandAll = () => {
    if (allExpanded) {
      setCollapsedChapters(new Set(allChapterKeys));
    } else {
      setCollapsedChapters(new Set());
    }
  };

  const handleRequestDelete = (note) => {
    // Nếu đang có 1 bản ghi khác chờ xóa -> commit bản ghi trước ngay lập tức
    if (pendingDeleteRef.current) {
      const prev = pendingDeleteRef.current;
      clearTimeout(prev.timerId);
      onDeleteNoteConfirmed?.(prev.note.id);
    }

    const timerId = setTimeout(() => {
      setPendingDelete(null);
      onDeleteNoteConfirmed?.(note.id);
    }, UNDO_DELAY_MS);

    setPendingDelete({ note, timerId });
  };

  const handleUndoDelete = () => {
    if (!pendingDeleteRef.current) return;
    clearTimeout(pendingDeleteRef.current.timerId);
    setPendingDelete(null);
    if (typeof window.showToast === 'function') {
      window.showToast('Đã hoàn tác', 'Ghi chú đã được khôi phục về sổ tay của bạn.', 'success');
    }
  };

  const handleCommitDeleteNow = () => {
    if (!pendingDeleteRef.current) return;
    const current = pendingDeleteRef.current;
    clearTimeout(current.timerId);
    setPendingDelete(null);
    onDeleteNoteConfirmed?.(current.note.id);
  };

  const handleResetFilters = () => {
    setTypeFilter('all');
    setSearchQuery('');
  };

  const activeRailCourse =
    selectedCourseId !== 'all'
      ? railCourses.find((c) => String(c.courseId) === String(selectedCourseId))
      : null;

  if (loading) {
    return <NotebookSkeleton />;
  }

  return (
    <section className="space-y-4 text-xs" data-testid="notebook-panel">
      {/* Undo Delete Banner (Nielsen #3 User Control & Freedom) */}
      {pendingDelete && (
        <div
          role="status"
          aria-live="polite"
          data-testid="notebook-undo-banner"
          className="bg-[#0E1424] text-white rounded-2xl px-4 py-3 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="material-symbols-outlined text-base text-amber-400 shrink-0">delete_sweep</span>
            <span className="text-xs truncate">
              Đã xóa ghi chú khỏi <strong>{pendingDelete.note.lessonTitle || 'bài học'}</strong>.
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleUndoDelete}
              data-testid="notebook-undo-btn"
              className="px-3 py-1.5 rounded-lg bg-[#E5382E] hover:bg-[#C92D24] text-white text-xs font-bold cursor-pointer transition-colors"
            >
              Hoàn tác
            </button>
            <button
              type="button"
              onClick={handleCommitDeleteNow}
              aria-label="Đóng thông báo và xóa ngay"
              className="p-1 rounded-md text-slate-400 hover:text-white cursor-pointer"
            >
              <span className="material-symbols-outlined text-base">close</span>
            </button>
          </div>
        </div>
      )}

      {/* 2-Column Layout: Left Course Rail + Right Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-4 xl:col-span-3 min-w-0">
          <NotebookCourseRail
            courses={railCourses}
            totalNotesCount={visibleBaseNotes.length}
            selectedCourseId={selectedCourseId}
            onSelectCourse={(id) => {
              setSelectedCourseId(id);
              setCollapsedChapters(new Set());
            }}
          />
        </div>

        <div className="lg:col-span-8 xl:col-span-9 space-y-4 min-w-0">
          <NotebookToolbar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            typeFilter={typeFilter}
            onTypeFilterChange={setTypeFilter}
            sortMode={sortMode}
            onSortModeChange={setSortMode}
            counts={typeCounts}
            allExpanded={allExpanded}
            onToggleExpandAll={handleToggleExpandAll}
            showExpandToggle={allChapterKeys.length > 1}
          />

          {/* Content Area: 3 distinct Empty States or Grouped Hierarchy */}
          {visibleBaseNotes.length === 0 ? (
            <div
              data-testid="notebook-empty-global"
              className="bg-white rounded-2xl border border-dashed border-[#D0D5DD] p-10 text-center space-y-3"
            >
              <span className="material-symbols-outlined text-4xl text-[#98A2B3]">edit_note</span>
              <h3 className="text-sm font-bold text-[#0E1424]">Bạn chưa có ghi chú bài học nào</h3>
              <p className="text-xs text-[#6E6E7A] max-w-md mx-auto">
                Trong lúc xem Video hoặc đọc Bài đọc, hãy ghi lại các ý quan trọng — tất cả sẽ tự động nhóm theo khóa học và chương tại đây.
              </p>
              {onSwitchToCourses && (
                <button
                  type="button"
                  onClick={onSwitchToCourses}
                  className="tactile-btn px-4 py-2 rounded-xl bg-[#E5382E] hover:bg-[#C92D24] text-white text-xs font-bold cursor-pointer"
                >
                  Mở khóa học của tôi
                </button>
              )}
            </div>
          ) : scopeNotes.length === 0 && activeRailCourse ? (
            <div
              data-testid="notebook-empty-course"
              className="bg-white rounded-2xl border border-dashed border-[#D0D5DD] p-10 text-center space-y-3"
            >
              <span className="material-symbols-outlined text-4xl text-[#98A2B3]">menu_book</span>
              <h3 className="text-sm font-bold text-[#0E1424]">
                Chưa có ghi chú nào trong khóa học này
              </h3>
              <p className="text-xs text-[#6E6E7A] max-w-md mx-auto">
                Khóa <strong>{activeRailCourse.courseTitle}</strong> hiện chưa có ghi chú. Vào lớp học để tạo ghi chú đầu tiên.
              </p>
              <Link
                to={`/learn-player?courseId=${encodeURIComponent(activeRailCourse.courseId)}`}
                className="inline-flex items-center gap-1.5 tactile-btn px-4 py-2 rounded-xl bg-[#E5382E] hover:bg-[#C92D24] text-white text-xs font-bold"
              >
                <span className="material-symbols-outlined text-sm">play_arrow</span>
                <span>Vào học để ghi chú</span>
              </Link>
            </div>
          ) : filteredNotes.length === 0 ? (
            <div
              data-testid="notebook-empty-filter"
              className="bg-white rounded-2xl border border-dashed border-[#D0D5DD] p-10 text-center space-y-3"
            >
              <span className="material-symbols-outlined text-4xl text-[#98A2B3]">search_off</span>
              <h3 className="text-sm font-bold text-[#0E1424]">Không tìm thấy ghi chú phù hợp</h3>
              <p className="text-xs text-[#6E6E7A] max-w-md mx-auto">
                Thử đổi từ khóa hoặc xóa bộ lọc loại bài để xem lại các ghi chú của bạn.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0E1424] text-xs font-bold cursor-pointer"
              >
                Xóa bộ lọc
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {groupedCourses.map((courseGroup) => (
                <div
                  key={courseGroup.courseId}
                  data-testid="notebook-course-section"
                  data-course-id={courseGroup.courseId}
                  className="space-y-3"
                >
                  {/* Course Section Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2 h-2 rounded-full bg-[#E5382E] shrink-0" />
                      <h3 className="font-extrabold text-sm text-[#0E1424] truncate">
                        {courseGroup.courseTitle}
                      </h3>
                      <span className="px-2 py-0.5 rounded-full bg-[#FDECEB] text-[#E5382E] text-[11px] font-bold shrink-0">
                        {courseGroup.totalNotes} ghi chú
                      </span>
                    </div>
                    <Link
                      to={`/learn-player?courseId=${encodeURIComponent(courseGroup.courseId)}`}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#E5382E] hover:underline shrink-0"
                    >
                      <span>Tiếp tục học</span>
                      <span className="material-symbols-outlined text-sm">arrow_forward</span>
                    </Link>
                  </div>

                  {/* Chapters inside this Course */}
                  <div className="space-y-3">
                    {courseGroup.chapters.map((chapter) => (
                      <NotebookChapterGroup
                        key={chapter.chapterKey}
                        chapter={chapter}
                        isExpanded={!collapsedChapters.has(chapter.chapterKey)}
                        onToggleExpand={() => handleToggleChapter(chapter.chapterKey)}
                        searchQuery={searchQuery}
                        onUpdateNote={onUpdateNote}
                        onDeleteNote={handleRequestDelete}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

