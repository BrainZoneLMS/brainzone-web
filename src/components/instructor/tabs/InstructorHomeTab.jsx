import React from 'react';

export default function InstructorHomeTab({
  currentCourse,
  courseData,
  questionBank = [],
  qaThreads = [],
  setActiveTab,
  handleSetVersionMode,
  setIsSubmitReviewModalOpen,
  handleQuickManageMedia,
  handleOpenAddModule,
  handleOpenAddQuestion,
  handleOpenCreateAnnouncement
}) {
  const modules = courseData?.modules || [];
  const totalChapters = modules.length;
  const totalLessons = modules.reduce((sum, m) => sum + (m.lessons?.length || 0), 0);
  const lessonsWithoutMedia = modules.flatMap((m) =>
    (m.lessons || []).filter((l) => !l.videoUrl && !l.content && !l.readingContent)
  );
  const unresolvedQa = qaThreads.filter((t) => !(t.isResolved ?? t.resolved));
  const questionsCount = questionBank.length;

  // Quy tắc BR-COURSE-01: Tối thiểu 1 chương mục và 1 bài học
  const isRuleCourse01Valid = totalChapters >= 1 && totalLessons >= 1;

  // Tính toán các công việc ưu tiên cần xử lý thực tế từ khóa học
  const pendingTasks = [];

  if (totalChapters === 0) {
    pendingTasks.push({
      id: 'task-no-chapter',
      icon: 'create_new_folder',
      title: 'Đề cương chưa có chương mục nào',
      desc: 'Yêu cầu tối thiểu 1 chương mục theo quy tắc BR-COURSE-01 để nộp duyệt',
      actionText: 'Thêm Chương',
      onClick: handleOpenAddModule,
      priority: 'high'
    });
  } else if (totalLessons === 0) {
    pendingTasks.push({
      id: 'task-no-lesson',
      icon: 'menu_book',
      title: 'Chưa có bài học nào trong đề cương',
      desc: 'Bổ sung bài học vào chương để đủ điều kiện nộp duyệt BR-COURSE-01',
      actionText: 'Soạn Bài Học',
      onClick: () => setActiveTab('curriculum'),
      priority: 'high'
    });
  }

  if (lessonsWithoutMedia.length > 0) {
    pendingTasks.push({
      id: 'task-missing-media',
      icon: 'videocam',
      title: `${lessonsWithoutMedia.length} bài học chưa tải lên nội dung / video`,
      desc: `Bài: "${lessonsWithoutMedia[0].title}" cần hoàn thiện tài nguyên giảng dạy`,
      actionText: 'Tải Media',
      onClick: () => setActiveTab('media'),
      priority: 'medium'
    });
  }

  if (questionsCount === 0) {
    pendingTasks.push({
      id: 'task-no-quiz',
      icon: 'quiz',
      title: 'Ngân hàng đề thi chưa có câu hỏi trắc nghiệm',
      desc: 'Soạn câu hỏi trắc nghiệm để cấu hình bài kiểm tra Quiz cho khóa học',
      actionText: 'Soạn Câu Hỏi',
      onClick: handleOpenAddQuestion,
      priority: 'low'
    });
  }

  if (unresolvedQa.length > 0) {
    pendingTasks.push({
      id: 'task-unresolved-qa',
      icon: 'question_answer',
      title: `${unresolvedQa.length} câu hỏi thảo luận cần giảng viên phản hồi`,
      desc: unresolvedQa[0].title || 'Thảo luận mới từ học viên',
      actionText: 'Trả Lời',
      onClick: () => setActiveTab('qa'),
      priority: 'high'
    });
  }

  // Khóa học đủ điều kiện và ở trạng thái nháp
  const isDraftStatus =
    !currentCourse?.status ||
    currentCourse?.status === 'draft' ||
    currentCourse?.status === 'DRAFT';

  if (isRuleCourse01Valid && isDraftStatus) {
    pendingTasks.push({
      id: 'task-ready-review',
      icon: 'verified',
      title: 'Khóa học đã đủ điều kiện nộp kiểm duyệt',
      desc: `Đã có ${totalChapters} chương và ${totalLessons} bài học. Sẵn sàng gửi duyệt lên Admin.`,
      actionText: 'Gửi Duyệt',
      onClick: () => setIsSubmitReviewModalOpen(true),
      priority: 'ready'
    });
  }

  // Format trạng thái
  const rawStatus = (currentCourse?.status || 'draft').toUpperCase();
  let statusBadgeText = 'Bản nháp';
  let statusBadgeClass = 'bg-amber-50 text-amber-700';

  if (rawStatus === 'PUBLISHED') {
    statusBadgeText = 'Đã xuất bản';
    statusBadgeClass = 'bg-emerald-50 text-emerald-700';
  } else if (rawStatus === 'PENDING_REVIEW') {
    statusBadgeText = 'Đang chờ duyệt';
    statusBadgeClass = 'bg-blue-50 text-blue-700';
  } else if (rawStatus === 'REJECTED') {
    statusBadgeText = 'Cần chỉnh sửa';
    statusBadgeClass = 'bg-rose-50 text-rose-700';
  }

  // Tính % hoàn thiện chuẩn bị nộp duyệt
  let readinessPercent = 0;
  if (totalChapters >= 1) readinessPercent += 40;
  if (totalLessons >= 1) readinessPercent += 40;
  if (lessonsWithoutMedia.length === 0 && totalLessons > 0) readinessPercent += 20;

  return (
    <section className="space-y-6 animate-pop-in">
      {/* Welcome & Overview Header (Ghi trực tiếp xuống nền như Video & Tài Liệu) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap mb-1.5">
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${statusBadgeClass}`}>
              {statusBadgeText}
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
              {pendingTasks.length > 0 ? `${pendingTasks.length} việc cần xử lý` : 'Đã tối ưu'}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-[#101828] tracking-tight">
            {currentCourse?.title || 'Trang Chủ Giảng Viên'}
          </h1>
          <div className="flex items-center gap-3 text-xs text-[#667085] mt-1.5 flex-wrap">
            <span>
              Mã khóa học: <span className="font-mono font-semibold text-[#101828]">{currentCourse?.code || currentCourse?.id?.slice(0, 8)}</span>
            </span>
            <span>•</span>
            <span>
              Danh mục: <span className="font-medium text-[#101828]">{currentCourse?.category || 'Chung'}</span>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('curriculum')}
            className="h-9 sm:h-10 px-4 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white font-medium text-xs sm:text-sm shadow-xs flex items-center gap-2 cursor-pointer transition-colors"
          >
            <span className="material-symbols-outlined text-lg">edit_note</span>
            <span>Soạn Đề Cương</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('analytics')}
            className="h-9 sm:h-10 px-3.5 rounded-xl bg-white hover:bg-slate-50 border border-[#EAECF0] text-[#344054] font-medium text-xs sm:text-sm flex items-center gap-2 cursor-pointer transition-colors shadow-2xs"
          >
            <span className="material-symbols-outlined text-lg">analytics</span>
            <span>Xem Báo Cáo</span>
          </button>
        </div>
      </div>

      {/* Dual Priority Cards */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Card 1: Publishing Control Status */}
        <div className="xl:col-span-7 rounded-2xl border border-[#EAECF0] bg-white p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                rawStatus === 'PUBLISHED' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
              }`}>
                <span className="material-symbols-outlined text-xl">
                  {rawStatus === 'PUBLISHED' ? 'verified' : 'layers'}
                </span>
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                    Quản trị xuất bản
                  </span>
                  <span className="text-xs font-mono font-medium text-slate-500">
                    {currentCourse?.version || 'v1.0'}
                  </span>
                </div>
                <h2 className="text-base font-bold text-[#101828] mt-1 tracking-tight">
                  {rawStatus === 'PUBLISHED'
                    ? 'Khóa học đang hoạt động trực tuyến (Live)'
                    : rawStatus === 'PENDING_REVIEW'
                    ? 'Khóa học đang trong hàng đợi kiểm duyệt'
                    : 'Tiến trình chuẩn bị nộp kiểm duyệt'}
                </h2>
              </div>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-[#475467] leading-relaxed">
            {rawStatus === 'PUBLISHED' ? (
              <>
                Khóa học hiện đang mở trực tuyến cho toàn bộ học viên ghi danh. Nếu bạn cần nâng cấp chương mục lớn hoặc cập nhật video mới, bạn có thể tạo <strong>Bản Nháp Song Song (Shadow Draft)</strong> để chỉnh sửa mà không gây gián đoạn học viên đang học.
              </>
            ) : rawStatus === 'PENDING_REVIEW' ? (
              <>
                Nội dung đề cương và bài giảng đã được gửi đến <strong>Quản trị viên (ROLE_ADMIN)</strong> để thẩm định chất lượng. Trong thời gian này, các thao tác chỉnh sửa đề cương tạm thời bị đóng băng.
              </>
            ) : (
              <>
                Khóa học đang ở chế độ <strong>Bản Nháp (Draft)</strong>. Để gửi yêu cầu kiểm duyệt lên hệ thống, khóa học cần đáp ứng quy tắc <strong>BR-COURSE-01</strong>: tối thiểu 1 chương mục và 1 bài học.
              </>
            )}
          </p>

          <div className="pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-[#F2F4F7]">
            <div className="flex items-center gap-3">
              <div className="text-2xl font-bold font-mono text-[#101828]">{readinessPercent}%</div>
              <div className="text-xs text-[#475467] leading-normal">
                Tiến độ điều kiện nộp duyệt<br />
                {isRuleCourse01Valid ? (
                  <span className="text-emerald-700 font-semibold flex items-center gap-1 mt-0.5">
                    <span className="material-symbols-outlined text-sm">check_circle</span>
                    <span>Đủ điều kiện BR-COURSE-01</span>
                  </span>
                ) : (
                  <span className="text-rose-600 font-semibold flex items-center gap-1 mt-0.5">
                    <span className="material-symbols-outlined text-sm">warning</span>
                    <span>Chưa đủ điều kiện nộp duyệt</span>
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {rawStatus === 'DRAFT' && (
                <button
                  type="button"
                  disabled={!isRuleCourse01Valid}
                  onClick={() => setIsSubmitReviewModalOpen(true)}
                  className={`h-9 px-3.5 rounded-xl font-medium text-xs shadow-xs flex items-center gap-1.5 transition-all ${
                    isRuleCourse01Valid
                      ? 'bg-[#D92D20] hover:bg-[#B42318] text-white cursor-pointer'
                      : 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
                  }`}
                >
                  <span className="material-symbols-outlined text-base">verified</span>
                  <span>Gửi Kiểm Duyệt</span>
                </button>
              )}
              {rawStatus === 'PUBLISHED' && (
                <button
                  type="button"
                  onClick={() => setActiveTab('courses')}
                  className="h-9 px-3.5 rounded-xl bg-white hover:bg-slate-50 text-[#344054] border border-[#EAECF0] font-medium text-xs cursor-pointer shadow-2xs transition-all flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-base">visibility</span>
                  <span>Xem Khóa Học</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Card 2: Real Actionable Tasks */}
        <div className="xl:col-span-5 rounded-2xl border border-[#EAECF0] bg-white p-6 shadow-xs flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-[#F2F4F7]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-slate-50 text-slate-700 flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-xl">checklist</span>
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#101828]">Công Việc Cần Giảng Viên Xử Lý</h3>
                  <span className="text-xs text-[#667085]">
                    {pendingTasks.length > 0 ? `${pendingTasks.length} việc cần lưu ý` : 'Không có việc tồn đọng'}
                  </span>
                </div>
              </div>
              <span className={`w-2 h-2 rounded-full ${pendingTasks.length > 0 ? 'bg-[#D92D20]' : 'bg-emerald-500'}`} />
            </div>

            <div className="mt-3.5 space-y-2.5 max-h-60 overflow-y-auto custom-scrollbar pr-1">
              {pendingTasks.length === 0 ? (
                <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 text-emerald-900 text-xs text-center space-y-1">
                  <span className="material-symbols-outlined text-xl text-emerald-600 block">check_circle</span>
                  <div className="font-bold">Đã hoàn thành mọi công việc!</div>
                  <div className="text-[11px] text-emerald-700">Khóa học đang ở trạng thái tốt, không có vấn đề nào cần xử lý khẩn cấp.</div>
                </div>
              ) : (
                pendingTasks.map((task) => (
                  <div
                    key={task.id}
                    className="p-3 rounded-xl bg-slate-50/70 hover:bg-slate-100/60 border border-[#EAECF0] flex items-center justify-between gap-3 text-xs transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={`material-symbols-outlined text-base shrink-0 ${
                        task.priority === 'high' ? 'text-[#D92D20]' : 'text-slate-600'
                      }`}>
                        {task.icon}
                      </span>
                      <div className="min-w-0">
                        <div className="font-semibold text-[#101828] truncate">{task.title}</div>
                        <div className="text-[11px] text-[#667085] truncate">{task.desc}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={task.onClick}
                      className="h-7 px-2.5 rounded-lg bg-white border border-[#EAECF0] text-xs font-semibold text-[#344054] hover:text-[#D92D20] cursor-pointer shrink-0 shadow-2xs transition-colors"
                    >
                      {task.actionText}
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Real HUD Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Students */}
        <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#667085]">Học viên ghi danh</span>
            <span className="w-8 h-8 rounded-xl bg-slate-50 text-slate-600 flex items-center justify-center">
              <span className="material-symbols-outlined text-lg">group</span>
            </span>
          </div>
          <div className="text-2xl font-bold font-mono text-[#101828] mt-2">
            {(currentCourse?.studentsCount || 0).toLocaleString('vi-VN')}
          </div>
          <div className="text-xs text-[#667085] mt-1">
            {(currentCourse?.studentsCount || 0) > 0 ? 'Đang theo học thực tế' : 'Chưa có học viên ghi danh'}
          </div>
        </div>

        {/* Metric 2: Structure */}
        <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#667085]">Cấu trúc đề cương</span>
            <span className="w-8 h-8 rounded-xl bg-slate-50 text-slate-600 flex items-center justify-center">
              <span className="material-symbols-outlined text-lg">menu_book</span>
            </span>
          </div>
          <div className="text-2xl font-bold font-mono text-[#101828] mt-2">
            {totalChapters} <span className="text-sm font-normal text-[#667085]">chương</span> / {totalLessons} <span className="text-sm font-normal text-[#667085]">bài</span>
          </div>
          <div className="text-xs text-[#667085] mt-1">
            Thời lượng: {currentCourse?.durationHours || '0h'}
          </div>
        </div>

        {/* Metric 3: Rating */}
        <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#667085]">Đánh giá khóa học</span>
            <span className="w-8 h-8 rounded-xl bg-slate-50 text-slate-600 flex items-center justify-center">
              <span className="material-symbols-outlined text-lg">star</span>
            </span>
          </div>
          <div className="text-2xl font-bold font-mono text-[#101828] mt-2">
            {currentCourse?.rating || '0.0'} <span className="text-sm font-normal text-[#667085]">/ 5.0</span>
          </div>
          <div className="text-xs text-[#667085] mt-1">
            {currentCourse?.reviewCount || 0} lượt đánh giá thực tế
          </div>
        </div>

        {/* Metric 4: Revenue */}
        <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#667085]">Doanh thu ước tính</span>
            <span className="w-8 h-8 rounded-xl bg-slate-50 text-slate-600 flex items-center justify-center">
              <span className="material-symbols-outlined text-lg">payments</span>
            </span>
          </div>
          <div className="text-2xl font-bold font-mono text-[#101828] mt-2">
            {currentCourse?.price > 0
              ? `${((currentCourse.price || 0) * (currentCourse.studentsCount || 0)).toLocaleString('vi-VN')} đ`
              : '0 đ'}
          </div>
          <div className="text-xs text-[#667085] mt-1">
            {currentCourse?.price > 0
              ? `Giá bán: ${(currentCourse.price).toLocaleString('vi-VN')} đ`
              : 'Khóa học miễn phí (FREE)'}
          </div>
        </div>
      </div>

      {/* Quick Management Hub */}
      <div className="bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-[#F2F4F7] pb-3">
          <div>
            <h3 className="text-base font-bold text-[#101828]">Truy Cập Nhanh Nghiệp Vụ Studio</h3>
            <p className="text-xs text-[#667085] mt-0.5">Các thao tác quản lý trực tiếp khóa học</p>
          </div>
          <span className="text-xs font-medium text-[#667085] bg-slate-100 px-2.5 py-0.5 rounded-full">4 chức năng</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={handleOpenAddModule}
            className="p-4 rounded-xl border border-[#EAECF0] hover:border-slate-300 hover:bg-slate-50/70 text-left transition-all cursor-pointer group shadow-2xs flex items-start gap-3"
          >
            <span className="material-symbols-outlined text-xl text-[#475467] group-hover:text-[#D92D20] transition-colors mt-0.5 shrink-0">create_new_folder</span>
            <div>
              <div className="text-xs font-bold text-[#101828] group-hover:text-[#D92D20] transition-colors">Thêm Chương Mục</div>
              <div className="text-xs text-[#667085] mt-0.5">Mở rộng đề cương bài giảng</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('media')}
            className="p-4 rounded-xl border border-[#EAECF0] hover:border-slate-300 hover:bg-slate-50/70 text-left transition-all cursor-pointer group shadow-2xs flex items-start gap-3"
          >
            <span className="material-symbols-outlined text-xl text-[#475467] group-hover:text-[#D92D20] transition-colors mt-0.5 shrink-0">cloud_upload</span>
            <div>
              <div className="text-xs font-bold text-[#101828] group-hover:text-[#D92D20] transition-colors">Quản Lý Media</div>
              <div className="text-xs text-[#667085] mt-0.5">Tải video MinIO - YouTube</div>
            </div>
          </button>

          <button
            type="button"
            onClick={handleOpenAddQuestion}
            className="p-4 rounded-xl border border-[#EAECF0] hover:border-slate-300 hover:bg-slate-50/70 text-left transition-all cursor-pointer group shadow-2xs flex items-start gap-3"
          >
            <span className="material-symbols-outlined text-xl text-[#475467] group-hover:text-[#D92D20] transition-colors mt-0.5 shrink-0">post_add</span>
            <div>
              <div className="text-xs font-bold text-[#101828] group-hover:text-[#D92D20] transition-colors">Soạn Câu Hỏi Thi</div>
              <div className="text-xs text-[#667085] mt-0.5">Ngân hàng đề trắc nghiệm</div>
            </div>
          </button>

          <button
            type="button"
            onClick={handleOpenCreateAnnouncement}
            className="p-4 rounded-xl border border-[#EAECF0] hover:border-slate-300 hover:bg-slate-50/70 text-left transition-all cursor-pointer group shadow-2xs flex items-start gap-3"
          >
            <span className="material-symbols-outlined text-xl text-[#475467] group-hover:text-[#D92D20] transition-colors mt-0.5 shrink-0">send</span>
            <div>
              <div className="text-xs font-bold text-[#101828] group-hover:text-[#D92D20] transition-colors">Phát Bản Tin</div>
              <div className="text-xs text-[#667085] mt-0.5">Thông báo đến học viên</div>
            </div>
          </button>
        </div>
      </div>
    </section>
  );
}
