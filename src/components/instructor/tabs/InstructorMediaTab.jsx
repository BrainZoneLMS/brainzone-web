import React from 'react';

export default function InstructorMediaTab({
  courseData,
  activeMediaLessonId,
  setActiveMediaLessonId,
  activeVideoTab,
  setActiveVideoTab,
  isUploadingVideo,
  uploadProgress,
  youtubeInputUrl,
  setYoutubeInputUrl,
  readingContentDraft,
  setReadingContentDraft,
  activeLesson,
  handleSimulateVideoUpload,
  handleSaveYoutubeUrl,
  handleSaveReadingContent,
  handleAddAttachmentDemo,
  handleDeleteAttachment
}) {
  return (
              <section className="space-y-6 animate-pop-in">
                {/* Header & Target Lesson Selector */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-[#EAECF0] shadow-xs">
                  <div>
                    <h2 className="text-xl font-bold text-[#101828] tracking-tight">
                      Quản Lý Video - Tài Liệu Đính Kèm
                    </h2>
                    <p className="text-xs sm:text-sm text-[#475467] mt-0.5">
                      Lưu trữ MinIO S3 nội bộ, mã hóa đa phân giải HLS và quản lý học liệu tải về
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
                          <option key={les.id} value={les.id}>
                            {les.title} ({les.type})
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                </div>

                {/* Main Media Workspace */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Left Column: Video Uploader & Source Switcher (8 cols) */}
                  <div className="lg:col-span-8 space-y-6">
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
                                <span className="font-bold text-[#101828]">Video hiện tại: 1080p HLS Adaptive Bitrate</span>
                                <p className="text-xs text-[#667085] mt-0.5">Thời lượng 15:00 • 3 phiên bản mã hóa (1080p, 720p, 480p)</p>
                              </div>
                            </div>
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              SẴN SÀNG
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Video Tab 3: YouTube */}
                      {activeVideoTab === 'youtube' && (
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

                  {/* Right Column: Attachments Management (4 cols) */}
                  <div className="lg:col-span-4 space-y-6">
                    <div className="bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-xs space-y-4">
                      <div className="flex items-center justify-between border-b border-[#F2F4F7] pb-3">
                        <div className="flex items-center gap-2">
                          <span className="material-symbols-outlined text-xl text-[#D92D20]">attachment</span>
                          <h3 className="text-base font-bold text-[#101828]">Tài Liệu Đính Kèm</h3>
                        </div>
                        <button
                          type="button"
                          onClick={handleAddAttachmentDemo}
                          className="px-2.5 py-1 rounded-lg bg-red-50 text-[#D92D20] hover:bg-red-100 text-xs font-bold cursor-pointer"
                        >
                          + Thêm file
                        </button>
                      </div>

                      {activeLesson?.attachments.length === 0 ? (
                        <div className="py-8 text-center text-xs text-[#667085]">
                          Chưa có tài liệu đính kèm cho bài này. Bấm "+ Thêm file" để bổ sung slide, code mẫu hoặc PDF.
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {activeLesson?.attachments.map((att) => (
                            <div
                              key={att.id}
                              className="p-3 rounded-xl border border-[#EAECF0] bg-slate-50/50 flex items-center justify-between gap-3 text-xs shadow-2xs"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className="material-symbols-outlined text-lg text-[#667085] shrink-0">
                                  description
                                </span>
                                <div className="min-w-0">
                                  <div className="font-bold text-[#101828] truncate">{att.name}</div>
                                  <div className="text-xs text-[#667085]">{att.size}</div>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleDeleteAttachment(att.id)}
                                className="p-1 rounded text-[#98A2B3] hover:text-rose-600 cursor-pointer shrink-0"
                                title="Xóa tài liệu"
                              >
                                <span className="material-symbols-outlined text-base">delete</span>
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </section>
  );
}
