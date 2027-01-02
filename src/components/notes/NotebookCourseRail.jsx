import React from 'react';

/**
 * Cột điều hướng Khóa học cho Sổ tay Ghi chú:
 * - Desktop (lg+): danh sách dọc bên trái kèm đếm số ghi chú.
 * - Mobile (<lg): dải chip cuộn ngang.
 */
export default function NotebookCourseRail({
  courses = [],
  totalNotesCount = 0,
  selectedCourseId = 'all',
  onSelectCourse,
}) {
  return (
    <aside aria-label="Lọc ghi chú theo khóa học" className="min-w-0">
      {/* Mobile / Tablet: Horizontal Scroll Chips */}
      <div className="flex lg:hidden items-center gap-2 overflow-x-auto pb-2 -mx-1 px-1" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={selectedCourseId === 'all'}
          data-testid="notebook-course-chip-all"
          onClick={() => onSelectCourse('all')}
          className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5382E] ${
            selectedCourseId === 'all'
              ? 'bg-[#E5382E] text-white border-[#E5382E]'
              : 'bg-white text-[#3F3F49] border-[#ECECF1] hover:bg-slate-50'
          }`}
        >
          <span>Tất cả khóa</span>
          <span
            className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
              selectedCourseId === 'all' ? 'bg-white/20 text-white' : 'bg-slate-100 text-[#6E6E7A]'
            }`}
          >
            {totalNotesCount}
          </span>
        </button>

        {courses.map((course) => {
          const isActive = String(selectedCourseId) === String(course.courseId);
          return (
            <button
              key={course.courseId}
              type="button"
              role="tab"
              aria-selected={isActive}
              data-testid={`notebook-course-chip-${course.courseId}`}
              onClick={() => onSelectCourse(course.courseId)}
              className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer max-w-[220px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5382E] ${
                isActive
                  ? 'bg-[#E5382E] text-white border-[#E5382E]'
                  : 'bg-white text-[#3F3F49] border-[#ECECF1] hover:bg-slate-50'
              }`}
            >
              <span className="truncate">{course.courseTitle}</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono shrink-0 ${
                  isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-[#6E6E7A]'
                }`}
              >
                {course.totalCount}
              </span>
            </button>
          );
        })}
      </div>

      {/* Desktop: Sticky Vertical Course Rail */}
      <div className="hidden lg:block bg-white rounded-2xl border border-[#ECECF1] p-3 shadow-xs sticky top-6">
        <div className="px-2.5 py-2 flex items-center justify-between border-b border-[#F1F2F6] mb-2">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#6E6E7A]">
            Khóa học ({courses.length})
          </span>
        </div>

        <nav className="space-y-1" role="tablist" aria-orientation="vertical">
          <button
            type="button"
            role="tab"
            aria-selected={selectedCourseId === 'all'}
            data-testid="notebook-rail-all"
            onClick={() => onSelectCourse('all')}
            className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5382E] ${
              selectedCourseId === 'all'
                ? 'bg-[#FDECEB] text-[#E5382E]'
                : 'text-[#3F3F49] hover:bg-slate-50'
            }`}
          >
            <span className="flex items-center gap-2 min-w-0">
              <span className="material-symbols-outlined text-base shrink-0">library_books</span>
              <span className="truncate">Tất cả khóa học</span>
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-mono shrink-0 ${
                selectedCourseId === 'all'
                  ? 'bg-[#E5382E] text-white'
                  : 'bg-slate-100 text-[#6E6E7A]'
              }`}
            >
              {totalNotesCount}
            </span>
          </button>

          {courses.map((course) => {
            const isActive = String(selectedCourseId) === String(course.courseId);
            const isEmpty = course.totalCount === 0;
            return (
              <button
                key={course.courseId}
                type="button"
                role="tab"
                aria-selected={isActive}
                data-testid={`notebook-rail-course-${course.courseId}`}
                onClick={() => onSelectCourse(course.courseId)}
                title={course.courseTitle}
                className={`w-full flex items-start justify-between gap-2 px-3 py-2.5 rounded-xl text-xs transition-colors cursor-pointer text-left border-l-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5382E] ${
                  isActive
                    ? 'bg-[#FDECEB]/75 text-[#0E1424] font-bold border-[#E5382E]'
                    : isEmpty
                      ? 'text-[#8C8C9A] hover:bg-slate-50 border-transparent'
                      : 'text-[#3F3F49] hover:bg-slate-50 font-semibold border-transparent'
                }`}
              >
                <span className="line-clamp-2 leading-snug min-w-0 flex-1">{course.courseTitle}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-mono shrink-0 mt-0.5 ${
                    isActive
                      ? 'bg-[#E5382E] text-white'
                      : isEmpty
                        ? 'bg-slate-100 text-[#98A2B3]'
                        : 'bg-slate-100 text-[#3F3F49]'
                  }`}
                >
                  {course.totalCount}
                </span>
              </button>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}

