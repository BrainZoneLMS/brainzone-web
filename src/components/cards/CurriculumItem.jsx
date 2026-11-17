import React from 'react';

/**
 * Reusable Curriculum Item & Module Component (Thẻ Đề Cương & Bài Giảng)
 * Phục vụ hiển thị đề cương khóa học (Course Detail Syllabus) và danh sách bài học bên cạnh trình phát (Learn Player).
 * Đảm bảo thời lượng và tên bài hiển thị trên 1 dòng duy nhất, không bị tràn dòng.
 *
 * @param {Object} props
 * @param {Object} props.lesson - Dữ liệu bài học từ API (GET /api/v1/courses/:id/curriculum hoặc lessons)
 * @param {string|number} props.lesson.id - ID bài học
 * @param {string} props.lesson.title - Tiêu đề bài học
 * @param {string} [props.lesson.duration] - Thời lượng (vd: "28:45", "15 phút đọc")
 * @param {'video'|'reading'|'quiz'|'lab'} [props.lesson.type='video'] - Loại bài học
 * @param {boolean} [props.lesson.isPreview=false] - Cho phép học thử miễn phí
 * @param {boolean} [props.lesson.isLocked=false] - Trạng thái khóa
 * @param {boolean} [props.lesson.isCompleted=false] - Đã hoàn thành
 * @param {boolean} [props.isActive=false] - Đang được chọn phát
 * @param {Function} [props.onSelect] - Callback khi click chọn bài học
 * @param {Function} [props.onPreview] - Callback khi bấm học thử
 * @param {Function} [props.onLockedClick] - Callback khi bấm bài bị khóa
 * @param {string} [props.className] - CSS class bổ sung
 */
export default function CurriculumItem({
  lesson = {},
  isActive = false,
  isLocked = false,
  onSelect,
  onPreview,
  onLockedClick,
  className = '',
}) {
  const id = lesson.id || lesson.lessonId || '1';
  const title = lesson.title || 'Bài học chuyên sâu';
  const duration = lesson.duration || lesson.time || '15:00';
  const type = lesson.type || 'video';
  const isPreview = Boolean(lesson.isPreview || lesson.freePreview);
  const isCompleted = Boolean(lesson.isCompleted || lesson.completed);
  const locked = Boolean(isLocked || lesson.isLocked);

  // Icon biểu thị trạng thái
  let iconName = 'play_circle';
  let iconColor = 'text-slate-400';

  if (isCompleted) {
    iconName = 'check_circle';
    iconColor = 'text-emerald-600';
  } else if (isActive) {
    iconName = 'play_arrow';
    iconColor = 'text-[#E5382E]';
  } else if (locked) {
    iconName = 'lock';
    iconColor = 'text-slate-400';
  } else if (type === 'reading' || type === 'article') {
    iconName = 'article';
    iconColor = isPreview ? 'text-blue-600' : 'text-slate-500';
  } else if (type === 'quiz') {
    iconName = 'quiz';
    iconColor = 'text-amber-600';
  } else {
    iconName = 'play_circle';
    iconColor = isPreview ? 'text-emerald-600' : 'text-slate-500';
  }

  const handleClick = (e) => {
    if (locked) {
      if (typeof onLockedClick === 'function') {
        e.preventDefault();
        onLockedClick(lesson);
      }
      return;
    }
    if (typeof onSelect === 'function') {
      onSelect(lesson);
    }
  };

  const handlePreviewClick = (e) => {
    e.stopPropagation();
    if (typeof onPreview === 'function') {
      onPreview(lesson);
    }
  };

  return (
    <div
      onClick={handleClick}
      className={`p-3.5 sm:p-4 flex items-center justify-between gap-3 text-xs sm:text-sm transition-colors cursor-pointer select-none ${
        isActive
          ? 'bg-[#FDECEB] text-[#E5382E] font-bold ring-1 ring-inset ring-[#E5382E]/20 rounded-lg'
          : locked
          ? 'hover:bg-[#F8FAFC] text-[#6E6E7A]'
          : 'hover:bg-[#F8FAFC] text-[#17171C]'
      } ${className}`}
    >
      {/* Cụm biểu tượng & Tiêu đề bài giảng */}
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <span
          className={`material-symbols-outlined text-base sm:text-lg shrink-0 ${iconColor}`}
          style={{ fontVariationSettings: isActive || isCompleted ? "'FILL' 1" : "'FILL' 0" }}
        >
          {iconName}
        </span>

        <span className="truncate min-w-0" title={title}>
          {title}
        </span>

        {isPreview && !locked && (
          <span className="hidden sm:inline-flex badge badge-green text-[10px] font-mono font-bold px-2 py-0.5 shrink-0">
            {type === 'reading' ? 'BÀI ĐỌC • HỌC THỬ' : 'VIDEO • HỌC THỬ'}
          </span>
        )}
      </div>

      {/* Cụm thời lượng & Nút xem thử (Cố định nằm trên 1 dòng) */}
      <div className="flex items-center gap-2 sm:gap-3 font-mono text-xs shrink-0 whitespace-nowrap">
        <span className={isActive ? 'text-[#E5382E]' : 'text-[#6E6E7A]'}>
          {duration}
        </span>

        {isPreview && !locked && typeof onPreview === 'function' && (
          <button
            type="button"
            onClick={handlePreviewClick}
            className="text-[#E5382E] hover:underline font-bold text-xs cursor-pointer"
          >
            Học thử
          </button>
        )}
      </div>
    </div>
  );
}
