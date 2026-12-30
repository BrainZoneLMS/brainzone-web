import React, { useMemo } from 'react';

const formatCount = (value) => {
  const num = Number(value) || 0;
  return num >= 0 && num < 10 ? `0${num}` : num.toLocaleString('vi-VN');
};

const getCourseIconName = (category = '') => {
  const lower = String(category).toLowerCase();
  if (lower.includes('backend') || lower.includes('java') || lower.includes('frontend') || lower.includes('web')) return 'code';
  if (lower.includes('dữ liệu') || lower.includes('data') || lower.includes('sql')) return 'database';
  if (lower.includes('trí tuệ') || lower.includes('ai') || lower.includes('ml')) return 'psychology';
  if (lower.includes('devops') || lower.includes('hạ tầng') || lower.includes('cloud')) return 'cloud';
  if (lower.includes('di động') || lower.includes('mobile')) return 'smartphone';
  if (lower.includes('an toàn') || lower.includes('bảo mật') || lower.includes('security')) return 'shield';
  if (lower.includes('kiến trúc') || lower.includes('architecture')) return 'architecture';
  return 'code';
};

export default function InstructorHomeTab({
  instructorName = 'Giảng viên',
  instructorCourses = [],
  currentCourse,
  courseData,
  questionBank = [],
  qaThreads = [],
  pendingIssuesCount,
  setActiveTab,
  setIsSubmitReviewModalOpen,
  handleOpenCreateCourse,
  handleOpenAddModule,
  handleOpenAddQuestion,
  handleOpenCreateAnnouncement
}) {
  const hasSelectedCourse = Boolean(currentCourse?.id && currentCourse.id !== 'NONE');
  const modules = courseData?.modules || [];
  const totalChapters = modules.length;
  const totalLessons = modules.reduce((sum, m) => sum + (m.lessons?.length || 0), 0);
  const lessonsWithoutMedia = useMemo(
    () =>
      modules.flatMap((m) =>
        (m.lessons || []).filter((l) => !l.videoUrl && !l.content && !l.readingContent)
      ),
    [modules]
  );
  const unresolvedQa = useMemo(
    () => (qaThreads || []).filter((t) => !(t.isResolved ?? t.resolved)),
    [qaThreads]
  );
  const questionsCount = (questionBank || []).length;

  const totalCoursesCount = instructorCourses.length;
  const publishedCoursesCount = useMemo(
    () =>
      instructorCourses.filter((c) => {
        const st = String(c.status || '').toLowerCase();
        return st === 'published' || st === 'live';
      }).length,
    [instructorCourses]
  );

  // Quy tắc BR-COURSE-01: Tối thiểu 1 chương mục và 1 bài học
  const isRuleCourse01Valid = totalChapters >= 1 && totalLessons >= 1;

  // Tổng số việc cần xử lý đồng bộ với badge trên sidebar
  const openTasksCount = useMemo(() => {
    if (typeof pendingIssuesCount === 'number') return pendingIssuesCount;
    let count = 0;
    if (totalChapters === 0) count += 1;
    if (totalChapters > 0 && totalLessons === 0) count += 1;
    if (lessonsWithoutMedia.length > 0) count += 1;
    if (unresolvedQa.length > 0) count += unresolvedQa.length;
    return count;
  }, [pendingIssuesCount, totalChapters, totalLessons, lessonsWithoutMedia.length, unresolvedQa.length]);

  // Danh sách việc cần ưu tiên gọn gàng, phẳng theo thiết kế mẫu
  const priorityItems = useMemo(() => {
    const items = [];

    if (unresolvedQa.length > 0) {
      items.push({
        id: 'priority-qa',
        icon: 'chat',
        iconWrapClass: 'bg-[#FEF3F2] text-[#B42318]',
        title: 'Phản hồi câu hỏi học viên',
        desc: `${unresolvedQa.length} câu hỏi đang chờ phản hồi.`,
        badge: 'Chờ phản hồi',
        badgeClass: 'bg-[#FEF3F2] text-[#B42318]',
        onClick: () => setActiveTab('qa')
      });
    }

    if (lessonsWithoutMedia.length > 0) {
      items.push({
        id: 'priority-media',
        icon: 'smart_display',
        iconWrapClass: 'bg-[#FEF8E7] text-[#B54708]',
        title: 'Bổ sung nội dung bài học',
        desc: `${lessonsWithoutMedia.length} bài học chưa có video hoặc nội dung đọc.`,
        badge: 'Thiếu nội dung',
        badgeClass: 'bg-[#FEF8E7] text-[#B54708]',
        onClick: () => setActiveTab('media')
      });
    }

    if (hasSelectedCourse && totalChapters === 0) {
      items.push({
        id: 'priority-chapter',
        icon: 'create_new_folder',
        iconWrapClass: 'bg-[#FEF3F2] text-[#B42318]',
        title: 'Tạo chương trong đề cương',
        desc: 'Cần tối thiểu 1 chương mục để đủ điều kiện gửi duyệt.',
        badge: 'Cần bổ sung',
        badgeClass: 'bg-[#FEF3F2] text-[#B42318]',
        onClick: () => handleOpenAddModule?.()
      });
    } else if (hasSelectedCourse && totalLessons === 0) {
      items.push({
        id: 'priority-lesson',
        icon: 'menu_book',
        iconWrapClass: 'bg-[#FEF8E7] text-[#B54708]',
        title: 'Thêm bài học vào đề cương',
        desc: 'Đề cương chưa có bài học nào để kiểm duyệt.',
        badge: 'Cần bổ sung',
        badgeClass: 'bg-[#FEF8E7] text-[#B54708]',
        onClick: () => setActiveTab('curriculum')
      });
    }

    return items;
  }, [
    unresolvedQa.length,
    lessonsWithoutMedia.length,
    hasSelectedCourse,
    totalChapters,
    totalLessons,
    setActiveTab,
    handleOpenAddModule
  ]);

  // Trạng thái xuất bản khóa học đang chọn
  const rawStatus = String(currentCourse?.status || 'draft').toUpperCase();
  const isPublished = rawStatus === 'PUBLISHED' || rawStatus === 'LIVE';
  const isPendingReview = rawStatus === 'PENDING_REVIEW' || rawStatus === 'REVIEW';
  const isRejected = rawStatus === 'REJECTED';

  let statusLabel = 'Bản nháp';
  let statusBadgeClass = 'bg-[#FEF8E7] text-[#B54708]';
  let activeStepIndex = 1;
  let infoTitle = 'Trước khi gửi duyệt';
  let infoDesc = 'Kiểm tra đề cương và nội dung các bài học.';

  if (isPublished) {
    statusLabel = 'Đã xuất bản';
    statusBadgeClass = 'bg-[#ECFDF3] text-[#067647]';
    activeStepIndex = 3;
    infoTitle = 'Khóa học đang trực tuyến';
    infoDesc = 'Bạn có thể chỉnh sửa trên bản nháp song song mà không ảnh hưởng học viên đang học.';
  } else if (isPendingReview) {
    statusLabel = 'Chờ duyệt';
    statusBadgeClass = 'bg-[#EFF8FF] text-[#175CD3]';
    activeStepIndex = 2;
    infoTitle = 'Đang chờ quản trị viên duyệt';
    infoDesc = 'Nội dung đề cương và bài học tạm thời được khóa trong lúc thẩm định.';
  } else if (isRejected) {
    statusLabel = 'Cần chỉnh sửa';
    statusBadgeClass = 'bg-[#FEF3F2] text-[#B42318]';
    activeStepIndex = 1;
    infoTitle = 'Khóa học cần cập nhật lại';
    infoDesc = 'Hoàn thiện các góp ý kiểm duyệt và gửi duyệt lại khi đã sẵn sàng.';
  }

  const workflowSteps = [
    { step: 1, label: 'Soạn bản nháp' },
    { step: 2, label: 'Gửi duyệt' },
    { step: 3, label: 'Xuất bản' }
  ];

  const kpiCards = [
    {
      id: 'kpi-courses',
      icon: 'folder',
      value: formatCount(totalCoursesCount),
      label: 'Khóa học của bạn',
      sub: `${publishedCoursesCount} đã xuất bản`,
      onClick: () => setActiveTab('courses')
    },
    {
      id: 'kpi-chapters',
      icon: 'layers',
      value: formatCount(totalChapters),
      label: 'Chương trong đề cương',
      sub: 'Khóa học đang chọn',
      onClick: () => setActiveTab('curriculum')
    },
    {
      id: 'kpi-lessons',
      icon: 'slideshow',
      value: formatCount(totalLessons),
      label: 'Bài học',
      sub:
        lessonsWithoutMedia.length > 0
          ? `${lessonsWithoutMedia.length} bài thiếu nội dung`
          : totalLessons > 0
          ? 'Đầy đủ nội dung'
          : 'Khóa học đang chọn',
      onClick: () => setActiveTab('media')
    },
    {
      id: 'kpi-questions',
      icon: 'assignment',
      value: formatCount(questionsCount),
      label: 'Câu hỏi trong ngân hàng',
      sub: 'Khóa học đang chọn',
      onClick: () => setActiveTab('quizbank')
    }
  ];

  const quickActions = [
    {
      id: 'qa-add-chapter',
      icon: 'add',
      label: 'Thêm chương',
      onClick: () => handleOpenAddModule?.()
    },
    {
      id: 'qa-add-question',
      icon: 'quiz',
      label: 'Thêm câu hỏi',
      onClick: () => handleOpenAddQuestion?.()
    },
    {
      id: 'qa-create-announcement',
      icon: 'campaign',
      label: 'Tạo bản tin',
      onClick: () => handleOpenCreateAnnouncement?.()
    }
  ];

  const courseIconName = getCourseIconName(currentCourse?.category);

  return (
    <section className="space-y-5 sm:space-y-6 animate-pop-in">
      {/* 1. Deep Burgundy Hero Welcome Banner */}
      <div className="studio-hero-banner rounded-[22px] sm:rounded-3xl px-6 py-7 sm:px-9 sm:py-8 lg:px-10 lg:py-9">
        {/* Decorative concentric arcs on the right side */}
        <svg
          aria-hidden="true"
          viewBox="0 0 520 300"
          fill="none"
          className="pointer-events-none select-none absolute right-[-40px] top-1/2 -translate-y-1/2 h-[170%] w-auto opacity-80"
        >
          {[90, 128, 166, 204, 242, 280, 318].map((r) => (
            <circle
              key={r}
              cx="320"
              cy="150"
              r={r}
              stroke="rgba(255, 255, 255, 0.08)"
              strokeWidth="1"
            />
          ))}
        </svg>

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          {/* Left Greeting & Primary Actions */}
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-white/80">
              <span className="w-1.5 h-1.5 rounded-full bg-[#F97066]" aria-hidden="true" />
              <span>Không gian giảng viên</span>
            </div>

            <h1 className="mt-2.5 text-[28px] sm:text-[34px] lg:text-[38px] font-bold text-white leading-[1.15] tracking-[-0.025em]">
              Chào {instructorName}!
            </h1>

            <p className="mt-2 text-sm sm:text-[15px] text-white/75 leading-relaxed max-w-[50ch]">
              Theo dõi tiến độ và hoàn thiện khóa học ngay tại Studio.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => (handleOpenCreateCourse ? handleOpenCreateCourse() : setActiveTab('courses'))}
                className="h-11 px-5 rounded-xl bg-white hover:bg-[#FFF5F5] text-[#5C131A] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors shadow-[0_2px_8px_rgba(0,0,0,0.14)]"
              >
                <span className="material-symbols-outlined text-[19px]">add</span>
                <span>Tạo khóa học</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('courses')}
                className="h-11 px-5 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] border border-white/25 text-white text-sm font-medium inline-flex items-center gap-2 cursor-pointer transition-colors"
              >
                <span>Quản lý khóa học</span>
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </button>
            </div>
          </div>

          {/* Right Translucent Priority Summary Box */}
          <button
            type="button"
            onClick={() => {
              const target = unresolvedQa.length > 0 ? 'qa' : lessonsWithoutMedia.length > 0 ? 'media' : 'curriculum';
              setActiveTab(target);
            }}
            className="studio-hero-stat rounded-2xl px-6 py-5 text-left lg:min-w-[228px] shrink-0 cursor-pointer transition-colors hover:bg-black/30"
          >
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-white/75">
              <span className="material-symbols-outlined text-[15px] text-white/70">flag</span>
              <span>Cần ưu tiên</span>
            </div>
            <div className="mt-2.5 text-[38px] sm:text-[42px] font-bold text-white leading-none tabular-nums tracking-[-0.03em]">
              {formatCount(openTasksCount)}
            </div>
            <div className="mt-2 text-[13px] text-white/75">
              {openTasksCount > 0 ? 'Việc cần xử lý' : 'Tất cả ổn định'}
            </div>
          </button>
        </div>
      </div>

      {/* 2. 4-Column KPI Metric Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map((kpi) => (
          <button
            key={kpi.id}
            type="button"
            onClick={kpi.onClick}
            className="studio-card-interactive p-5 text-left cursor-pointer w-full group"
          >
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-xl bg-[#FEF3F2] text-[#A8241D] flex items-center justify-center shrink-0 transition-colors group-hover:bg-[#FEE4E2]">
                <span className="material-symbols-outlined text-[20px]">{kpi.icon}</span>
              </span>
              <span className="text-[28px] font-bold text-[#101828] leading-none tabular-nums tracking-[-0.025em]">
                {kpi.value}
              </span>
            </div>
            <div className="mt-3.5">
              <div className="text-[13.5px] font-semibold text-[#101828] leading-snug">
                {kpi.label}
              </div>
              <div className="text-xs text-[#667085] mt-0.5 leading-normal">
                {kpi.sub}
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* 3. Asymmetric 2-Column Workspace (8 / 4) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left Column: Việc cần ưu tiên */}
        <div className="xl:col-span-8 studio-card overflow-hidden">
          <div className="px-6 py-5 flex items-start justify-between gap-4 border-b border-[#F2F4F7]">
            <div>
              <h2 className="text-[18px] font-bold text-[#101828] leading-snug tracking-[-0.02em]">
                Việc cần ưu tiên
              </h2>
              <p className="text-[13px] text-[#667085] mt-0.5">
                Hoàn thiện nội dung và phản hồi học viên.
              </p>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold shrink-0 whitespace-nowrap ${
                openTasksCount > 0
                  ? 'bg-[#FEF3F2] text-[#B42318]'
                  : 'bg-[#ECFDF3] text-[#067647]'
              }`}
            >
              {openTasksCount > 0 ? `${openTasksCount} việc đang mở` : 'Đã hoàn tất'}
            </span>
          </div>

          {/* Flat Divider-Separated Priority List */}
          <div className="divide-y divide-[#F2F4F7]">
            {priorityItems.length === 0 ? (
              <div className="px-6 py-7 flex items-center gap-4">
                <span className="w-10 h-10 rounded-xl bg-[#ECFDF3] text-[#067647] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px]">check_circle</span>
                </span>
                <div>
                  <div className="text-[14px] font-semibold text-[#101828]">
                    Không có công việc tồn đọng
                  </div>
                  <div className="text-[13px] text-[#667085] mt-0.5">
                    Nội dung bài học và câu hỏi học viên hiện đã được xử lý đầy đủ.
                  </div>
                </div>
              </div>
            ) : (
              priorityItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-[#F9FAFB] transition-colors cursor-pointer group"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${item.iconWrapClass}`}>
                      <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
                    </span>
                    <div className="min-w-0">
                      <div className="text-[14px] font-semibold text-[#101828] group-hover:text-[#A8241D] transition-colors truncate">
                        {item.title}
                      </div>
                      <div className="text-[13px] text-[#667085] mt-0.5 truncate">
                        {item.desc}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className={`hidden sm:inline-flex px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${item.badgeClass}`}>
                      {item.badge}
                    </span>
                    <span className="material-symbols-outlined text-[20px] text-[#98A2B3] group-hover:text-[#475467] group-hover:translate-x-0.5 transition-all">
                      chevron_right
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>

          {/* Info Callout & Publishing Stepper */}
          <div className="px-6 pt-4 pb-6 space-y-5 border-t border-[#F2F4F7]">
            <div className="rounded-xl bg-[#F4F5F7] px-4 py-3.5 flex items-center gap-3">
              <span className="material-symbols-outlined text-[19px] text-[#667085] shrink-0">
                info
              </span>
              <div className="min-w-0">
                <div className="text-[13px] font-semibold text-[#101828] leading-snug">
                  {infoTitle}
                </div>
                <div className="text-[13px] text-[#667085] mt-0.5 leading-snug">
                  {infoDesc}
                </div>
              </div>
            </div>

            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.07em] text-[#667085] mb-2.5">
                Quy trình xuất bản
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {workflowSteps.map((s, idx) => {
                  const isActive = s.step === activeStepIndex;
                  const isDone = s.step < activeStepIndex;

                  let pillClass = 'bg-[#F4F5F7] text-[#475467]';
                  let numClass = 'bg-white text-[#667085]';

                  if (isActive) {
                    if (isPublished) {
                      pillClass = 'bg-[#ECFDF3] text-[#067647] font-semibold';
                      numClass = 'bg-[#067647] text-white';
                    } else if (isPendingReview) {
                      pillClass = 'bg-[#EFF8FF] text-[#175CD3] font-semibold';
                      numClass = 'bg-[#175CD3] text-white';
                    } else {
                      pillClass = 'bg-[#FEF3F2] text-[#912018] font-semibold';
                      numClass = 'bg-[#FECDCA] text-[#912018]';
                    }
                  } else if (isDone) {
                    pillClass = 'bg-[#ECFDF3] text-[#067647]';
                    numClass = 'bg-[#D1FADF] text-[#067647]';
                  }

                  return (
                    <React.Fragment key={s.step}>
                      <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-[12.5px] font-medium ${pillClass}`}>
                        <span className={`w-5 h-5 rounded-md inline-flex items-center justify-center text-[11px] font-bold tabular-nums ${numClass}`}>
                          {isDone ? (
                            <span className="material-symbols-outlined text-[13px]">check</span>
                          ) : (
                            s.step
                          )}
                        </span>
                        <span>{s.label}</span>
                      </div>
                      {idx < workflowSteps.length - 1 && (
                        <span className="material-symbols-outlined text-[16px] text-[#98A2B3]" aria-hidden="true">
                          chevron_right
                        </span>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Selected Course & Quick Actions */}
        <div className="xl:col-span-4 space-y-5">
          {/* Card 1: Khóa học đang chọn */}
          <div className="studio-card p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[16px] font-bold text-[#101828] tracking-[-0.02em]">
                Khóa học đang chọn
              </h2>
              <span className={`px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 whitespace-nowrap ${statusBadgeClass}`}>
                {statusLabel}
              </span>
            </div>

            <div className="rounded-xl bg-[#F2F4F7] p-3.5 flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[#1D2432] text-white flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[22px]">{courseIconName}</span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[14px] font-bold text-[#101828] truncate leading-snug">
                  {currentCourse?.title || 'Chưa có khóa học'}
                </div>
                <div className="text-xs text-[#667085] truncate mt-0.5">
                  {currentCourse?.category || 'Chưa chọn danh mục'}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setActiveTab('curriculum')}
                className="flex-1 min-w-[130px] h-10 px-4 rounded-xl bg-white hover:bg-[#F9FAFB] border border-[#D0D5DD] text-[#344054] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <span className="material-symbols-outlined text-[17px]">edit</span>
                <span>Mở đề cương</span>
              </button>

              {isPendingReview ? (
                <button
                  type="button"
                  disabled
                  className="flex-1 min-w-[120px] h-10 px-4 rounded-xl bg-[#EFF8FF] border border-[#B2DDFF] text-[#175CD3] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-not-allowed"
                >
                  <span className="material-symbols-outlined text-[17px]">lock_clock</span>
                  <span>Chờ duyệt</span>
                </button>
              ) : isPublished ? (
                <button
                  type="button"
                  onClick={() => setActiveTab('courses')}
                  className="flex-1 min-w-[120px] h-10 px-4 rounded-xl bg-[#A8241D] hover:bg-[#881B15] text-white text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-[0_1px_2px_rgba(16,24,40,0.08)]"
                >
                  <span className="material-symbols-outlined text-[17px]">visibility</span>
                  <span>Xem khóa học</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!hasSelectedCourse || !isRuleCourse01Valid}
                  onClick={() => setIsSubmitReviewModalOpen(true)}
                  title={
                    !isRuleCourse01Valid
                      ? 'Cần tối thiểu 1 chương mục và 1 bài học trước khi gửi duyệt'
                      : 'Gửi khóa học lên quản trị viên kiểm duyệt'
                  }
                  className={`flex-1 min-w-[120px] h-10 px-4 rounded-xl text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    hasSelectedCourse && isRuleCourse01Valid
                      ? 'bg-[#A8241D] hover:bg-[#881B15] text-white cursor-pointer shadow-[0_1px_2px_rgba(16,24,40,0.08)]'
                      : 'bg-[#F2F4F7] text-[#98A2B3] border border-[#EAECF0] cursor-not-allowed'
                  }`}
                >
                  <span className="material-symbols-outlined text-[17px]">send</span>
                  <span>Gửi duyệt</span>
                </button>
              )}
            </div>
          </div>

          {/* Card 2: Thao tác nhanh */}
          <div className="studio-card overflow-hidden">
            <div className="px-6 py-4 border-b border-[#F2F4F7]">
              <h2 className="text-[16px] font-bold text-[#101828] tracking-[-0.02em]">
                Thao tác nhanh
              </h2>
            </div>

            <div className="divide-y divide-[#F2F4F7]">
              {quickActions.map((action) => (
                <button
                  key={action.id}
                  type="button"
                  onClick={action.onClick}
                  className="w-full px-6 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#F9FAFB] transition-colors cursor-pointer group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="material-symbols-outlined text-[19px] text-[#A8241D] shrink-0">
                      {action.icon}
                    </span>
                    <span className="text-[13.5px] font-semibold text-[#101828] group-hover:text-[#A8241D] transition-colors truncate">
                      {action.label}
                    </span>
                  </div>
                  <span className="material-symbols-outlined text-[19px] text-[#98A2B3] group-hover:text-[#475467] group-hover:translate-x-0.5 transition-all shrink-0">
                    chevron_right
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
