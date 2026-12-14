import React, { useState, useRef, useMemo } from 'react';
import VideoPlayerEmbed from '../../common/VideoPlayerEmbed';
import AttachmentPreviewModal from '../../common/AttachmentPreviewModal';

export default function InstructorMediaTab({
  courseData,
  activeMediaLessonId,
  setActiveMediaLessonId,
  activeVideoTab,
  setActiveVideoTab,
  isUploadingVideo,
  uploadProgress,
  isUploadingAttachment = false,
  attachmentUploadProgress = 0,
  youtubeInputUrl,
  setYoutubeInputUrl,
  readingContentDraft,
  setReadingContentDraft,
  activeLesson,
  handleSimulateVideoUpload,
  handleSaveYoutubeUrl,
  handleSaveReadingContent,
  handleAddAttachment,
  handleDeleteAttachment,
  currentCourseStatus = 'draft',
  currentVersionMode = 'draft',
  handleSetVersionMode,
  setActiveTab,
  handleOpenCreateCourse
}) {
  const [previewAttachment, setPreviewAttachment] = useState(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [isUrlModalOpen, setIsUrlModalOpen] = useState(false);
  const [urlFormData, setUrlFormData] = useState({ name: '', url: '', type: 'PDF' });
  const [lessonSearch, setLessonSearch] = useState('');
  const [isVideoDetailModalOpen, setIsVideoDetailModalOpen] = useState(false);
  const [isReadingEditorOpen, setIsReadingEditorOpen] = useState(false);

  const isPendingReviewLocked = currentCourseStatus === 'pending_review' || currentCourseStatus === 'review';

  const fileInputRef = useRef(null);
  const videoFileInputRef = useRef(null);

  // Danh sách toàn bộ bài học trong khóa học
  const allLessons = useMemo(() => {
    if (!courseData?.modules) return [];
    return courseData.modules.flatMap((m, mIdx) =>
      (m.lessons || []).map((les, lIdx) => ({
        ...les,
        moduleIndex: mIdx + 1,
        moduleTitle: m.title || `Chương ${mIdx + 1}`,
        lessonOrder: `${mIdx + 1}.${lIdx + 1}`
      }))
    );
  }, [courseData]);

  // Lọc bài học theo tìm kiếm
  const filteredLessons = useMemo(() => {
    if (!lessonSearch.trim()) return allLessons;
    const term = lessonSearch.toLowerCase();
    return allLessons.filter(
      (l) => l.title?.toLowerCase().includes(term) || l.moduleTitle?.toLowerCase().includes(term)
    );
  }, [allLessons, lessonSearch]);

  // Kiểm tra xem bài học hiện tại đã có video hay chưa
  const hasVideo = Boolean(
    activeLesson?.videoUrl ||
    activeLesson?.videoSource === 'minio' ||
    activeLesson?.videoSource === 's3' ||
    activeLesson?.videoKey ||
    (activeVideoTab === 'youtube' && youtubeInputUrl?.trim())
  );

  // File extension helper cho icon tài liệu
  const getAttachmentIcon = (fileName = '') => {
    const ext = fileName.split('.').pop()?.toLowerCase();
    if (['png', 'jpg', 'jpeg', 'webp', 'svg', 'gif'].includes(ext)) return 'image';
    if (ext === 'pdf') return 'picture_as_pdf';
    if (['zip', 'rar', 'tar', 'gz'].includes(ext)) return 'folder_zip';
    if (['doc', 'docx'].includes(ext)) return 'article';
    if (['ppt', 'pptx'].includes(ext)) return 'slideshow';
    return 'description';
  };

  const handleSaveUrlAttachment = (e) => {
    e.preventDefault();
    if (!urlFormData.url.trim()) return;
    const cleanUrl = urlFormData.url.trim();
    const inferredName = urlFormData.name.trim() || cleanUrl.split('/').pop()?.split('?')[0] || 'Tai-lieu-dinh-kem.pdf';
    handleAddAttachment({
      name: inferredName,
      fileName: inferredName,
      url: cleanUrl,
      type: urlFormData.type,
      size: '1.5 MB'
    });
    setUrlFormData({ name: '', url: '', type: 'PDF' });
    setIsUrlModalOpen(false);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      handleAddAttachment(file);
    }
    e.target.value = '';
  };

  const handleVideoFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      handleSimulateVideoUpload?.(file);
    }
    e.target.value = '';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDraggingOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDraggingOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDraggingOver(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      if (currentCourseStatus === 'published' && currentVersionMode === 'live' && handleSetVersionMode) {
        handleSetVersionMode('draft');
      }
      handleAddAttachment(file);
    }
  };

  return (
    <section className="space-y-6 animate-pop-in">
      {/* 1. Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#101828] tracking-tight">
            Video &amp; Tài Liệu
          </h1>
          <p className="text-sm text-[#475467] mt-1">
            Quản lý video bài giảng, tài liệu đính kèm và nội dung đọc cho từng bài học.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab?.('curriculum')}
            className="h-9 sm:h-10 px-4 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white font-medium text-xs sm:text-sm shadow-xs flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <span className="material-symbols-outlined text-lg">edit_note</span>
            <span>Đề Cương Bài Học</span>
          </button>
          <button
            type="button"
            onClick={handleOpenCreateCourse}
            className="h-9 sm:h-10 px-3.5 rounded-xl bg-white hover:bg-slate-50 border border-[#EAECF0] text-[#344054] font-medium text-xs sm:text-sm shadow-2xs flex items-center gap-1.5 cursor-pointer transition-colors"
            title="Tạo thêm khóa học mới"
          >
            <span className="material-symbols-outlined text-base">add</span>
            <span>Tạo Khóa Học</span>
          </button>
        </div>
      </div>

      {/* 2. Top Notice Banner */}
      <div className="p-3.5 bg-white border border-[#EAECF0] rounded-xl flex items-center gap-3 text-xs text-[#475467] shadow-2xs">
        <span className="material-symbols-outlined text-lg text-[#D92D20] shrink-0">info</span>
        <span>Tạo khóa học và bài học trước khi thêm video hoặc tài liệu.</span>
      </div>

      {/* 3. Main 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Danh sách bài học (4 / 12) */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-sm text-[#101828]">Danh sách bài học</h2>
            <span className="text-xs font-mono font-semibold text-[#667085]">
              {allLessons.length}
            </span>
          </div>

          {/* Ô tìm kiếm bài học */}
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#667085] text-base">
              search
            </span>
            <input
              type="text"
              value={lessonSearch}
              onChange={(e) => setLessonSearch(e.target.value)}
              placeholder="Tìm bài học..."
              className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828] focus:outline-none focus:border-[#D92D20] shadow-2xs"
            />
          </div>

          {/* Content bài học: Danh sách hoặc Trạng thái rỗng */}
          {allLessons.length === 0 ? (
            /* Trạng thái chưa có bài học như trong mockup */
            <div className="py-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center mx-auto text-slate-400">
                <span className="material-symbols-outlined text-2xl">format_list_bulleted</span>
              </div>
              <div className="font-bold text-sm text-[#101828]">Chưa có bài học</div>
              <p className="text-xs text-[#667085] max-w-[200px] mx-auto leading-relaxed">
                Tạo đề cương để tổ chức nội dung khóa học của bạn.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab?.('curriculum')}
                className="text-xs font-bold text-[#D92D20] hover:underline cursor-pointer inline-flex items-center gap-1"
              >
                <span>Đề Cương &amp; Bài Học</span>
                <span>→</span>
              </button>
            </div>
          ) : (
            /* Danh sách bài học cuộn */
            <div className="space-y-1.5 max-h-[580px] overflow-y-auto custom-scrollbar -mr-1 pr-1">
              {filteredLessons.map((les) => {
                const isSelected = activeMediaLessonId === (les.lessonId || les.id);
                const isVideo = les.type === 'video';
                const hasVid = Boolean(les.videoUrl || les.videoSource);

                return (
                  <button
                    key={les.lessonId || les.id}
                    type="button"
                    onClick={() => setActiveMediaLessonId(les.lessonId || les.id)}
                    className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2.5 ${
                      isSelected
                        ? 'border-[#D92D20] bg-red-50/30 ring-1 ring-[#D92D20]/20'
                        : 'border-[#EAECF0] hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`material-symbols-outlined text-lg shrink-0 ${
                          isSelected
                            ? 'text-[#D92D20]'
                            : isVideo
                            ? 'text-slate-500'
                            : 'text-blue-500'
                        }`}
                      >
                        {isVideo ? 'videocam' : 'article'}
                      </span>
                      <div className="min-w-0">
                        <div
                          className={`text-xs font-semibold truncate ${
                            isSelected ? 'text-[#D92D20]' : 'text-[#101828]'
                          }`}
                        >
                          {les.title}
                        </div>
                        <div className="text-[10px] text-[#667085] flex items-center gap-1.5 mt-0.5">
                          <span>{les.moduleTitle}</span>
                          <span>•</span>
                          <span>{les.duration || '15:00'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 flex items-center gap-1">
                      {hasVid && (
                        <span
                          className="w-2 h-2 rounded-full bg-emerald-500"
                          title="Đã có video bài giảng"
                        />
                      )}
                      <span className="text-[10px] text-slate-400 font-mono">
                        {les.lessonOrder}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Video bài giảng & Tài liệu & Nội dung đọc (8 / 12) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Card 1: Video Bài Giảng */}
          <div className="bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-xs space-y-5">
            {/* Header: Title + Lesson Badge */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-xl text-[#101828]">smart_display</span>
                <h2 className="text-base font-bold text-[#101828]">Video bài giảng</h2>
              </div>
              <div>
                {activeLesson ? (
                  <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 text-xs font-medium">
                    {activeLesson.title}
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-500 text-xs font-medium">
                    Chưa chọn bài học
                  </span>
                )}
              </div>
            </div>

            {/* Sub-tabs Row: Tải lên trực tiếp | Amazon S3 | YouTube VÀ Đường dẫn chi tiết video căn phải */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#F2F4F7] pb-3">
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => setActiveVideoTab('minio')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    activeVideoTab === 'minio'
                      ? 'bg-red-50 text-[#D92D20]'
                      : 'text-[#667085] hover:text-[#101828]'
                  }`}
                >
                  Tải lên trực tiếp
                </button>
                <button
                  type="button"
                  onClick={() => setActiveVideoTab('s3')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    activeVideoTab === 's3'
                      ? 'bg-red-50 text-[#D92D20]'
                      : 'text-[#667085] hover:text-[#101828]'
                  }`}
                >
                  Amazon S3
                </button>
                <button
                  type="button"
                  onClick={() => setActiveVideoTab('youtube')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    activeVideoTab === 'youtube'
                      ? 'bg-red-50 text-[#D92D20]'
                      : 'text-[#667085] hover:text-[#101828]'
                  }`}
                >
                  YouTube
                </button>
              </div>

              {/* USER REQUIREMENT:
                  "sẽ có thêm đường dẫn nằm cùng dòng với youtube nhưng được căng phải chữ màu đỏ khi rê chuột vào thì sẽ hiện đường kẽ chân. khi click vào thì nó sẽ hiện form video đã up lên"
              */}
              {hasVideo && (
                <button
                  type="button"
                  onClick={() => setIsVideoDetailModalOpen(true)}
                  className="text-[#D92D20] hover:underline text-xs font-semibold cursor-pointer sm:ml-auto flex items-center gap-1 transition-all self-start sm:self-auto"
                  title="Nhấn để mở form chi tiết video đã tải lên"
                >
                  <span>Chi tiết video đã tải lên</span>
                  <span className="material-symbols-outlined text-sm">open_in_new</span>
                </button>
              )}
            </div>

            {/* Hidden native input for video upload */}
            <input
              type="file"
              ref={videoFileInputRef}
              onChange={handleVideoFileChange}
              className="hidden"
              accept=".mp4,.mov,.mkv,.webm"
            />

            {/* Video Body Content */}
            {!activeLesson ? (
              /* Chưa chọn bài học */
              <div className="border-2 border-dashed border-[#EAECF0] rounded-2xl p-10 text-center space-y-2">
                <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center mx-auto text-slate-400">
                  <span className="material-symbols-outlined text-2xl">upload</span>
                </div>
                <div className="text-sm font-bold text-[#101828]">Chọn bài học để tải video lên</div>
                <p className="text-xs text-[#667085]">Video sẽ được gắn với bài học bạn chọn.</p>
              </div>
            ) : (
              /* Đã chọn bài học */
              <div className="space-y-4">
                {/* Tab: YouTube */}
                {activeVideoTab === 'youtube' && (
                  <form onSubmit={handleSaveYoutubeUrl} className="space-y-3">
                    <div className="flex gap-2">
                      <input
                        type="url"
                        disabled={isPendingReviewLocked}
                        value={youtubeInputUrl}
                        onChange={(e) => setYoutubeInputUrl(e.target.value)}
                        placeholder="Dán link YouTube (https://www.youtube.com/watch?v=...)"
                        className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828] focus:outline-none focus:border-[#D92D20] shadow-2xs disabled:bg-slate-50 disabled:opacity-60 disabled:cursor-not-allowed"
                      />
                      <button
                        type="submit"
                        disabled={isPendingReviewLocked}
                        className="px-4 py-2.5 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white font-bold text-xs shadow-xs cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                      >
                        Lưu link
                      </button>
                    </div>
                  </form>
                )}

                {/* Tab: MinIO / S3 - Nếu chưa có video thì hiện khung upload */}
                {(activeVideoTab === 'minio' || activeVideoTab === 's3') && !hasVideo && (
                  <div
                    onClick={() => !isPendingReviewLocked && videoFileInputRef.current?.click()}
                    className={`border-2 border-dashed border-[#EAECF0] bg-slate-50/50 rounded-2xl p-8 text-center transition-all space-y-2 ${isPendingReviewLocked ? 'opacity-60 cursor-not-allowed' : 'hover:border-[#D92D20] hover:bg-red-50/10 cursor-pointer'}`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-red-50 text-[#D92D20] flex items-center justify-center mx-auto">
                      <span className="material-symbols-outlined text-2xl">cloud_upload</span>
                    </div>
                    <div className="text-sm font-bold text-[#101828]">
                      Chọn video bài giảng để tải lên
                    </div>
                    <p className="text-xs text-[#667085]">
                      Hỗ trợ MP4, MOV, MKV (Dung lượng tối đa 2GB)
                    </p>
                    <div className="pt-2">
                      <button
                        type="button"
                        disabled={isUploadingVideo || isPendingReviewLocked}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (isPendingReviewLocked) return;
                          videoFileInputRef.current?.click();
                        }}
                        className="px-4 py-2 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white font-bold text-xs shadow-xs cursor-pointer transition-all disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-1.5"
                      >
                        <span className="material-symbols-outlined text-base">upload_file</span>
                        <span>{isUploadingVideo ? 'Đang tải lên...' : 'Chọn file từ máy'}</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Progress bar khi đang tải video */}
                {isUploadingVideo && (
                  <div className="p-4 rounded-xl border border-blue-200 bg-blue-50/50 space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold text-blue-900">
                      <span className="flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-sm animate-spin">sync</span>
                        <span>Đang truyền phát tệp video đến máy chủ lưu trữ...</span>
                      </span>
                      <span className="font-mono font-bold">{uploadProgress}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-blue-200 overflow-hidden">
                      <div
                        className="h-full bg-blue-600 transition-all duration-300"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* USER REQUIREMENT:
                    "khi upload video lên thì vẫn hiện xem trước"
                    Hiển thị Video Preview khi đã có video
                */}
                {hasVideo && (
                  <div className="space-y-3">
                    <div className="rounded-2xl overflow-hidden border border-[#EAECF0] bg-black shadow-xs">
                      <VideoPlayerEmbed
                        url={
                          activeVideoTab === 'youtube'
                            ? youtubeInputUrl?.trim() || activeLesson?.videoUrl || 'https://www.youtube.com/watch?v=y8OnoxKotPQ'
                            : activeLesson?.videoUrl || 'http://localhost:9000/lms-docs/videos/sample.mp4'
                        }
                        title={activeLesson?.title || 'Xem trước bài giảng'}
                        aspectRatio="aspect-video"
                      />
                    </div>

                    {/* Dải trạng thái video bên dưới trình phát */}
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-[#EAECF0] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-emerald-600 text-lg">check_circle</span>
                        <span className="font-medium text-[#101828]">
                          Trạng thái: <strong>Sẵn sàng phát</strong> • Thời lượng: {activeLesson?.duration || '15:00'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isPendingReviewLocked}
                          onClick={() => !isPendingReviewLocked && videoFileInputRef.current?.click()}
                          className="px-2.5 py-1 rounded-lg border border-[#EAECF0] bg-white hover:bg-slate-100 text-[#344054] text-xs font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                        >
                          Tải video khác
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Hàng 2 Cards bên dưới: Tài Liệu Đính Kèm & Nội Dung Đọc */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Card: Tài liệu đính kèm */}
            <div className="bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-xs space-y-4 flex flex-col">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-xl text-[#101828]">description</span>
                  <h3 className="font-bold text-sm text-[#101828]">Tài liệu đính kèm</h3>
                </div>
                <span className="text-xs font-mono font-semibold text-[#667085]">
                  {activeLesson?.attachments?.length || 0}
                </span>
              </div>

              <p className="text-xs text-[#667085]">Bổ sung tài liệu để học viên tải về.</p>

              {/* Nút hành động */}
              <div className="pt-2 text-center my-auto">
                <div className="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={!activeLesson || isPendingReviewLocked}
                    onClick={() => {
                      if (isPendingReviewLocked) return;
                      if (currentCourseStatus === 'published' && currentVersionMode === 'live' && handleSetVersionMode) {
                        handleSetVersionMode('draft');
                      }
                      fileInputRef.current?.click();
                    }}
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed text-[#344054] font-medium text-xs transition-colors cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-base">add</span>
                    <span>Thêm tài liệu</span>
                  </button>
                  {activeLesson && (
                    <button
                      type="button"
                      disabled={isPendingReviewLocked}
                      onClick={() => !isPendingReviewLocked && setIsUrlModalOpen(true)}
                      className="px-3 py-2 rounded-xl border border-[#EAECF0] bg-white hover:bg-slate-50 text-[#344054] font-medium text-xs transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1"
                      title="Đính kèm từ URL"
                    >
                      <span className="material-symbols-outlined text-sm">link</span>
                      <span>Từ link</span>
                    </button>
                  )}
                </div>

                {!activeLesson && (
                  <p className="text-[11px] text-[#94A3B8] mt-2">
                    Chọn bài học để sử dụng chức năng này.
                  </p>
                )}
              </div>

              {/* Danh sách tài liệu hiện có (nếu có) */}
              {activeLesson?.attachments && activeLesson.attachments.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-[#F2F4F7]">
                  {activeLesson.attachments.map((att) => {
                    const attId = att.attachmentId || att.id;
                    const attName = att.name || att.fileName || 'Tài liệu';
                    const iconName = getAttachmentIcon(attName);
                    return (
                      <div
                        key={attId}
                        className="p-2.5 rounded-xl border border-[#EAECF0] bg-slate-50/70 hover:bg-slate-50 transition-colors flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="material-symbols-outlined text-lg text-[#D92D20] shrink-0">
                            {iconName}
                          </span>
                          <span className="font-semibold text-[#101828] truncate text-xs" title={attName}>
                            {attName}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => setPreviewAttachment(att)}
                            className="p-1 rounded-md text-slate-500 hover:text-[#D92D20] cursor-pointer"
                            title="Xem trước"
                          >
                            <span className="material-symbols-outlined text-sm">visibility</span>
                          </button>
                          <button
                            type="button"
                            disabled={isPendingReviewLocked}
                            onClick={() => handleDeleteAttachment(attId, attName)}
                            className="p-1 rounded-md text-slate-400 hover:text-rose-600 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                            title="Xóa"
                          >
                            <span className="material-symbols-outlined text-sm">delete</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Card: Nội dung đọc */}
            <div className="bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-xs space-y-4 flex flex-col">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-xl text-[#101828]">format_list_bulleted</span>
                  <h3 className="font-bold text-sm text-[#101828]">Nội dung đọc</h3>
                </div>
              </div>

              <p className="text-xs text-[#667085]">Soạn nội dung văn bản cho bài học.</p>

              {/* Nút hành động */}
              <div className="pt-2 text-center my-auto">
                <button
                  type="button"
                  disabled={!activeLesson}
                  onClick={() => setIsReadingEditorOpen((prev) => !prev)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-[#344054] font-medium text-xs transition-colors cursor-pointer"
                >
                  {isReadingEditorOpen ? 'Đóng soạn thảo' : 'Soạn nội dung'}
                </button>

                {!activeLesson && (
                  <p className="text-[11px] text-[#94A3B8] mt-2">
                    Chọn bài học để sử dụng chức năng này.
                  </p>
                )}
              </div>

              {/* Form soạn thảo mở rộng */}
              {isReadingEditorOpen && activeLesson && (
                <div className="pt-3 border-t border-[#F2F4F7] space-y-2">
                  <textarea
                    rows={6}
                    readOnly={isPendingReviewLocked}
                    value={readingContentDraft}
                    onChange={(e) => setReadingContentDraft(e.target.value)}
                    placeholder="Soạn nội dung giáo trình bài đọc tại đây..."
                    className="w-full p-3 rounded-xl border border-[#EAECF0] font-mono text-xs bg-slate-50/50 text-[#101828] focus:outline-none focus:border-[#D92D20] shadow-2xs read-only:opacity-70 read-only:cursor-not-allowed"
                  />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={isPendingReviewLocked}
                      onClick={handleSaveReadingContent}
                      className="px-3.5 py-1.5 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white text-xs font-bold shadow-xs cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      Lưu nội dung
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 4. Bottom Tip Banner */}
      <div className="p-3.5 bg-slate-50 border border-[#EAECF0] rounded-xl flex items-center gap-2.5 text-xs text-[#475467]">
        <span className="material-symbols-outlined text-base text-[#667085] shrink-0">info</span>
        <span>Mẹo: Sắp xếp đề cương trước, sau đó thêm video và tài liệu cho từng bài học.</span>
      </div>

      {/* ================= MODAL: FORM VIDEO ĐÃ TẢI LÊN ================= */}
      {/* USER REQUIREMENT:
          "khi click vào thì nó sẽ hiện form video đã up lên"
      */}
      {isVideoDetailModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden animate-pop-in space-y-5 p-6 sm:p-7">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-[#EAECF0]">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-red-50 text-[#D92D20] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-2xl">movie</span>
                </div>
                <div>
                  <h3 className="font-bold text-base text-[#101828]">Thông Tin Video Đã Tải Lên</h3>
                  <p className="text-xs text-[#667085]">
                    Bài học: <strong>{activeLesson?.title || 'Chưa đặt tên'}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsVideoDetailModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>

            {/* Video preview nhỏ */}
            <div className="rounded-xl overflow-hidden border border-[#EAECF0] bg-black">
              <VideoPlayerEmbed
                url={
                  activeVideoTab === 'youtube'
                    ? youtubeInputUrl?.trim() || activeLesson?.videoUrl || 'https://www.youtube.com/watch?v=y8OnoxKotPQ'
                    : activeLesson?.videoUrl || 'http://localhost:9000/lms-docs/videos/sample.mp4'
                }
                title={activeLesson?.title || 'Xem trước bài giảng'}
                aspectRatio="aspect-video"
              />
            </div>

            {/* Detailed Form Fields */}
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-[#EAECF0]">
                  <div className="text-[11px] text-[#667085] font-medium">Nguồn lưu trữ</div>
                  <div className="font-bold text-[#101828] mt-0.5">
                    {activeVideoTab === 'youtube' ? 'YouTube Embed' : activeVideoTab === 's3' ? 'Amazon AWS S3' : 'MinIO S3 (Nội bộ)'}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-[#EAECF0]">
                  <div className="text-[11px] text-[#667085] font-medium">Thời lượng video</div>
                  <div className="font-bold text-[#101828] mt-0.5">
                    {activeLesson?.duration || '15:00'}
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-[#EAECF0]">
                <div className="text-[11px] text-[#667085] font-medium">Đường dẫn tệp / URL</div>
                <div className="font-mono text-xs text-[#101828] truncate mt-0.5" title={activeLesson?.videoUrl || 'http://localhost:9000/lms-docs/videos/sample.mp4'}>
                  {activeLesson?.videoUrl || 'http://localhost:9000/lms-docs/videos/sample.mp4'}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-[#EAECF0]">
                  <div className="text-[11px] text-[#667085] font-medium">Định dạng mã hóa</div>
                  <div className="font-semibold text-emerald-700 mt-0.5">
                    HLS Multi-Bitrate (1080p, 720p, 480p)
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-[#EAECF0]">
                  <div className="text-[11px] text-[#667085] font-medium">Trạng thái phát trực tiếp</div>
                  <div className="font-semibold text-emerald-700 mt-0.5 flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span>Sẵn sàng phát</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#EAECF0]">
              <button
                type="button"
                onClick={() => {
                  setIsVideoDetailModalOpen(false);
                  videoFileInputRef.current?.click();
                }}
                className="px-4 py-2 rounded-xl border border-[#EAECF0] hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
              >
                Thay thế video khác
              </button>
              <button
                type="button"
                onClick={() => setIsVideoDetailModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-[#0E1424] hover:bg-slate-800 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hidden file input for attachment upload */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
        accept=".pdf,.doc,.docx,.ppt,.pptx,.zip,.rar,.tar,.gz,.png,.jpg,.jpeg,.webp,.svg,.txt,.sql"
      />

      {/* Modal Đính Kèm Tài Liệu Từ URL */}
      {isUrlModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md overflow-hidden animate-pop-in">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-xl text-[#D92D20]">link</span>
                <h3 className="font-bold text-sm text-[#101828]">Đính Kèm Tài Liệu Từ URL</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsUrlModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-base">close</span>
              </button>
            </div>
            <form onSubmit={handleSaveUrlAttachment} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#344054] mb-1.5">
                  Tên tài liệu hiển thị <span className="text-[#D92D20]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={urlFormData.name}
                  onChange={(e) => setUrlFormData((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="Ví dụ: Slide bài giảng - Kiến trúc hệ thống.pdf"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-[#101828] focus:outline-none focus:border-[#D92D20] shadow-2xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#344054] mb-1.5">
                  Đường dẫn liên kết (URL) <span className="text-[#D92D20]">*</span>
                </label>
                <input
                  type="url"
                  required
                  value={urlFormData.url}
                  onChange={(e) => setUrlFormData((prev) => ({ ...prev, url: e.target.value }))}
                  placeholder="https://example.com/tai-lieu-tham-khao.pdf"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-mono text-[#101828] focus:outline-none focus:border-[#D92D20] shadow-2xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#344054] mb-1.5">
                  Loại tài liệu
                </label>
                <select
                  value={urlFormData.type}
                  onChange={(e) => setUrlFormData((prev) => ({ ...prev, type: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-[#101828] focus:outline-none focus:border-[#D92D20] shadow-2xs bg-white cursor-pointer"
                >
                  <option value="PDF">Tài liệu PDF (.pdf)</option>
                  <option value="DOCX">Văn bản Word (.doc, .docx)</option>
                  <option value="PPTX">Slide trình chiếu (.ppt, .pptx)</option>
                  <option value="ZIP">Tệp nén mã nguồn (.zip, .rar)</option>
                  <option value="IMAGE">Hình ảnh sơ đồ (.png, .jpg)</option>
                  <option value="LINK">Liên kết web ngoài (.html / web)</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsUrlModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-sm">save</span>
                  <span>Lưu tài liệu</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Xem Trước Tệp Đính Kèm */}
      <AttachmentPreviewModal
        isOpen={Boolean(previewAttachment)}
        attachment={previewAttachment}
        onClose={() => setPreviewAttachment(null)}
      />
    </section>
  );
}
