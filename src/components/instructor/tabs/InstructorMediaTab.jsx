import React, { useState, useRef } from 'react';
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
  handleSetVersionMode
}) {
  const [previewAttachment, setPreviewAttachment] = useState(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [isUrlModalOpen, setIsUrlModalOpen] = useState(false);
  const [urlFormData, setUrlFormData] = useState({ name: '', url: '', type: 'PDF' });
  const fileInputRef = useRef(null);

  // File extension helper cho icon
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
      {/* Header & Target Lesson Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-[#EAECF0] shadow-xs">
        <div>
          <h2 className="text-xl font-bold text-[#101828] tracking-tight">
            Quản Lý Video - Tài Liệu Đính Kèm
          </h2>
          <p className="text-xs sm:text-sm text-[#475467] mt-0.5">
            Lưu trữ MinIO S3 nội bộ, mã hóa đa phân giải HLS và xem trước trực tiếp bài giảng
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="text-xs font-bold text-[#667085]">Chọn bài học:</span>
          <select
            value={activeMediaLessonId}
            onChange={(e) => setActiveMediaLessonId(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#EAECF0] text-xs font-semibold bg-white text-[#101828] focus:outline-none focus:border-[#D92D20] shadow-2xs cursor-pointer max-w-[260px]"
          >
            {courseData.modules.flatMap((m) =>
              m.lessons.map((les) => (
                <option key={les.lessonId || les.id} value={les.lessonId || les.id}>
                  {les.title} ({les.type})
                </option>
              ))
            )}
          </select>
        </div>
      </div>

      {/* Main Media Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Video Uploader & Source Switcher (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Video Source Tabs Card */}
          <div className="bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-xs space-y-5">
            <div className="flex items-center justify-between border-b border-[#F2F4F7] pb-3">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-xl text-[#D92D20]">videocam</span>
                <h3 className="text-base font-bold text-[#101828]">Nguồn Video Bài Giảng</h3>
              </div>
              <div className="flex items-center gap-1 bg-[#F2F4F7] p-1 rounded-xl text-xs">
                <button
                  type="button"
                  onClick={() => setActiveVideoTab('minio')}
                  className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                    activeVideoTab === 'minio'
                      ? 'bg-white text-[#101828] shadow-2xs'
                      : 'text-[#667085] hover:text-[#101828]'
                  }`}
                >
                  MinIO (Nội bộ)
                </button>
                <button
                  type="button"
                  onClick={() => setActiveVideoTab('s3')}
                  className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                    activeVideoTab === 's3'
                      ? 'bg-white text-[#101828] shadow-2xs'
                      : 'text-[#667085] hover:text-[#101828]'
                  }`}
                >
                  AWS S3
                </button>
                <button
                  type="button"
                  onClick={() => setActiveVideoTab('youtube')}
                  className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                    activeVideoTab === 'youtube'
                      ? 'bg-white text-[#101828] shadow-2xs'
                      : 'text-[#667085] hover:text-[#101828]'
                  }`}
                >
                  YouTube
                </button>
              </div>
            </div>

            {/* Video Tab 1 & 2: MinIO / S3 Dropzone */}
            {(activeVideoTab === 'minio' || activeVideoTab === 's3') && (
              <div className="space-y-4">
                <div className="border-2 border-dashed border-[#EAECF0] hover:border-[#D92D20] bg-slate-50/50 hover:bg-red-50/10 rounded-2xl p-8 text-center transition-all">
                  <span className="material-symbols-outlined text-4xl text-[#D92D20] mb-2">cloud_upload</span>
                  <div className="text-sm font-bold text-[#101828]">Kéo và thả video bài giảng vào đây</div>
                  <p className="text-xs text-[#667085] mt-1">Hỗ trợ định dạng .MP4, .MOV, .MKV (Dung lượng tối đa 2GB)</p>
                  <div className="mt-4 flex items-center justify-center gap-3">
                    <button
                      type="button"
                      disabled={isUploadingVideo}
                      onClick={handleSimulateVideoUpload}
                      className="px-4 py-2 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white font-bold text-xs shadow-xs cursor-pointer transition-all disabled:opacity-50"
                    >
                      {isUploadingVideo ? 'Đang tải lên...' : 'Chọn file video từ máy'}
                    </button>
                  </div>
                </div>

                {/* Progress Bar when uploading */}
                {isUploadingVideo && (
                  <div className="p-4 rounded-xl border border-blue-200 bg-blue-50/50 space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold text-blue-900">
                      <span>Đang truyền phát trực tiếp đến cụm MinIO S3...</span>
                      <span>{uploadProgress}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-blue-200 overflow-hidden">
                      <div
                        className="h-full bg-blue-600 transition-all duration-300"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Transcode Status Card */}
                <div className="p-4 rounded-xl bg-slate-50 border border-[#EAECF0] flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-emerald-600 text-xl">check_circle</span>
                    <div>
                      <span className="font-bold text-[#101828]">Trạng thái video: Đã sẵn sàng phát</span>
                      <p className="text-xs text-[#667085] mt-0.5">Thời lượng {activeLesson?.duration || '15:00'} • Định dạng video tải lên MinIO</p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    SẴN SÀNG
                  </span>
                </div>

                {/* Live Video Preview cho MinIO / S3 */}
                <div className="pt-3 border-t border-[#F2F4F7] space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-bold text-[#344054]">
                    <span className="flex items-center gap-1.5 text-[#D92D20]">
                      <span className="material-symbols-outlined text-base">visibility</span>
                      <span>Xem trước Video Bài Giảng (HTML5 Video Player):</span>
                    </span>
                    <span className="text-[11px] font-mono text-slate-500">
                      Thẻ &lt;video controls&gt;
                    </span>
                  </div>
                  <div className="rounded-2xl overflow-hidden border border-[#EAECF0] bg-black shadow-xs">
                    <VideoPlayerEmbed
                      url={activeLesson?.videoUrl || (activeLesson?.videoSource === 'minio' ? 'http://localhost:9000/lms-docs/videos/sample.mp4' : '')}
                      title={activeLesson?.title || 'Xem trước bài giảng'}
                      aspectRatio="aspect-video"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Video Tab 3: YouTube */}
            {activeVideoTab === 'youtube' && (
              <div className="space-y-4">
                <form onSubmit={handleSaveYoutubeUrl} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-[#344054]">Đường dẫn Video YouTube:</label>
                    <div className="flex gap-2">
                      <input
                        type="url"
                        value={youtubeInputUrl}
                        onChange={(e) => setYoutubeInputUrl(e.target.value)}
                        placeholder="https://www.youtube.com/watch?v=..."
                        className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828] focus:outline-none focus:border-[#D92D20] shadow-2xs"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2.5 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white font-bold text-xs shadow-xs cursor-pointer"
                      >
                        Lưu URL
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-[#667085]">
                    Khuyến nghị sử dụng chế độ Unlisted (Không công khai) trên YouTube để bảo mật nội dung bài học.
                  </p>
                </form>

                {/* Live Video Preview cho YouTube */}
                <div className="pt-3 border-t border-[#F2F4F7] space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-bold text-[#344054]">
                    <span className="flex items-center gap-1.5 text-[#D92D20]">
                      <span className="material-symbols-outlined text-base">smart_display</span>
                      <span>Xem trước Video YouTube (Nhúng thẻ &lt;iframe&gt;):</span>
                    </span>
                    <span className="text-[11px] font-mono text-slate-500">
                      {youtubeInputUrl?.trim() ? 'Sẵn sàng nhúng' : 'Chờ nhập URL'}
                    </span>
                  </div>
                  <div className="rounded-2xl overflow-hidden border border-[#EAECF0] bg-black shadow-xs">
                    <VideoPlayerEmbed
                      url={youtubeInputUrl?.trim() || activeLesson?.videoUrl || 'https://www.youtube.com/watch?v=y8OnoxKotPQ'}
                      title={activeLesson?.title || 'Xem trước bài giảng YouTube'}
                      aspectRatio="aspect-video"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Reading Lesson Content (If active lesson is type reading) */}
          {activeLesson?.type === 'reading' && (
            <div className="bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-[#F2F4F7] pb-3">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-xl text-blue-600">article</span>
                  <h3 className="text-base font-bold text-[#101828]">Nội Dung Bài Đọc (Markdown / Giáo Trình)</h3>
                </div>
                <button
                  type="button"
                  onClick={handleSaveReadingContent}
                  className="px-3.5 py-1.5 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  Lưu nội dung bài đọc
                </button>
              </div>
              <textarea
                rows={12}
                value={readingContentDraft}
                onChange={(e) => setReadingContentDraft(e.target.value)}
                placeholder="Soạn nội dung giáo trình bài đọc tại đây..."
                className="w-full p-4 rounded-xl border border-[#EAECF0] font-mono text-xs bg-slate-50/50 text-[#101828] focus:outline-none focus:border-[#D92D20] shadow-2xs leading-relaxed"
              />
            </div>
          )}
        </div>

        {/* Right Column: Attachments Management with Real File Upload (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-[#F2F4F7] pb-3">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-xl text-[#D92D20]">attachment</span>
                <h3 className="text-base font-bold text-[#101828]">Tài Liệu Đính Kèm</h3>
                {currentCourseStatus === 'published' && (
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-md border font-mono ${
                      currentVersionMode === 'draft'
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    }`}
                  >
                    {currentVersionMode === 'draft' ? 'Bản nháp' : 'Bản trực tiếp'}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsUrlModalOpen(true)}
                  className="px-3 py-1.5 rounded-xl border border-[#EAECF0] bg-white hover:bg-slate-50 text-[#344054] text-xs font-bold shadow-2xs cursor-pointer transition-colors flex items-center gap-1.5"
                  title="Đính kèm từ URL / liên kết ngoài"
                >
                  <span className="material-symbols-outlined text-base text-slate-500">link</span>
                  <span>Từ URL</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (currentCourseStatus === 'published' && currentVersionMode === 'live' && handleSetVersionMode) {
                      handleSetVersionMode('draft');
                    }
                    fileInputRef.current?.click();
                  }}
                  className="px-3 py-1.5 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white text-xs font-bold shadow-xs cursor-pointer transition-colors flex items-center gap-1.5"
                  title="Tải tệp từ máy tính"
                >
                  <span className="material-symbols-outlined text-base">upload_file</span>
                  <span>Tải tệp lên</span>
                </button>
              </div>
            </div>

            {/* Informational banner when viewing Live version of Published course */}
            {currentCourseStatus === 'published' && currentVersionMode === 'live' && (
              <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50/70 flex items-center justify-between text-xs text-emerald-900">
                <div className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-base text-emerald-700">verified</span>
                  <span>Đang xem Bản trực tiếp. Chuyển sang Bản nháp để thêm tài liệu mới.</span>
                </div>
                {handleSetVersionMode && (
                  <button
                    type="button"
                    onClick={() => handleSetVersionMode('draft')}
                    className="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 font-bold text-[11px] cursor-pointer transition-colors"
                  >
                    Chuyển sang Bản nháp
                  </button>
                )}
              </div>
            )}

            {/* Hidden native file input */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              className="hidden"
              accept=".pdf,.doc,.docx,.ppt,.pptx,.zip,.rar,.tar,.gz,.png,.jpg,.jpeg,.webp,.svg,.txt,.sql"
            />

            {/* Drag & Drop Upload Dropzone */}
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-5 text-center cursor-pointer transition-all ${
                isDraggingOver
                  ? 'border-[#D92D20] bg-red-50/50 scale-[1.01]'
                  : 'border-[#EAECF0] hover:border-[#D92D20] bg-slate-50/60 hover:bg-red-50/15'
              }`}
            >
              <div className="w-10 h-10 rounded-xl bg-red-50 text-[#D92D20] flex items-center justify-center mx-auto mb-2">
                <span className="material-symbols-outlined text-2xl">cloud_upload</span>
              </div>
              <div className="text-xs font-bold text-[#101828]">
                Kéo thả file vào đây hoặc <span className="text-[#D92D20] underline">chọn từ máy</span>
              </div>
              <p className="text-[11px] text-[#667085] mt-1">
                Hỗ trợ PDF, Word, PowerPoint, Slide, ZIP, Ảnh (Tối đa 50MB)
              </p>
            </div>

            {/* Upload Progress Bar when uploading */}
            {isUploadingAttachment && (
              <div className="p-3.5 rounded-xl border border-blue-200 bg-blue-50/60 space-y-2 animate-pulse">
                <div className="flex items-center justify-between text-xs font-semibold text-blue-900">
                  <span className="flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-sm animate-spin">sync</span>
                    <span>Đang tải tệp đính kèm lên máy chủ MinIO...</span>
                  </span>
                  <span className="font-mono font-bold">{attachmentUploadProgress}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-blue-200 overflow-hidden">
                  <div
                    className="h-full bg-blue-600 transition-all duration-300"
                    style={{ width: `${attachmentUploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Attachment List */}
            {(!activeLesson?.attachments || activeLesson.attachments.length === 0) ? (
              <div className="py-6 text-center text-xs text-[#667085] space-y-1.5 border border-dashed border-[#EAECF0] rounded-xl bg-slate-50/40">
                <span className="material-symbols-outlined text-2xl text-slate-300 block">folder_open</span>
                <p className="font-semibold text-slate-600">Chưa có tài liệu đính kèm cho bài này.</p>
                <p className="text-[11px] text-slate-400">Tải lên slide bài giảng, file lab thực hành hoặc sơ đồ kiến trúc.</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="text-[11px] font-bold text-[#667085] uppercase tracking-wider px-0.5">
                  Danh sách tài liệu ({activeLesson.attachments.length}):
                </div>
                {activeLesson.attachments.map((att) => {
                  const attId = att.attachmentId || att.id;
                  const attName = att.name || att.fileName || 'Tài liệu';
                  const iconName = getAttachmentIcon(attName);
                  return (
                    <div
                      key={attId}
                      className="p-3.5 rounded-xl border border-[#EAECF0] bg-slate-50/70 hover:bg-slate-50 transition-colors flex items-center justify-between gap-3 text-xs shadow-2xs group"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="material-symbols-outlined text-2xl text-[#D92D20] shrink-0">
                          {iconName}
                        </span>
                        <div className="min-w-0">
                          <div className="font-bold text-[#101828] truncate" title={attName}>{attName}</div>
                          <div className="text-[11px] text-[#667085] flex items-center gap-1.5 mt-0.5">
                            <span>{att.size || (att.fileSizeBytes ? `${Math.round(att.fileSizeBytes / 1024)} KB` : 'FILE')}</span>
                            <span>•</span>
                            <span className="uppercase font-mono text-[10px] text-slate-500 font-semibold">{att.ext || att.type || 'FILE'}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {/* Nút Xem trước tệp đính kèm */}
                        <button
                          type="button"
                          onClick={() => setPreviewAttachment(att)}
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-[#EAECF0] hover:border-[#D92D20] hover:text-[#D92D20] text-[#344054] text-xs font-bold flex items-center gap-1 shadow-2xs cursor-pointer transition-colors"
                          title="Xem trước tài liệu"
                        >
                          <span className="material-symbols-outlined text-sm">visibility</span>
                          <span>Xem</span>
                        </button>
                        {/* Nút Xóa hình sọt rác (DELETE API) */}
                        <button
                          type="button"
                          onClick={() => handleDeleteAttachment(attId, attName)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 cursor-pointer transition-all flex items-center justify-center"
                          title="Xóa tài liệu đính kèm"
                        >
                          <span className="material-symbols-outlined text-base">delete</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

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

      {/* Modal Xem Trước Tệp Đính Kèm (PDF, Image, Document) */}
      <AttachmentPreviewModal
        isOpen={Boolean(previewAttachment)}
        attachment={previewAttachment}
        onClose={() => setPreviewAttachment(null)}
      />
    </section>
  );
}
