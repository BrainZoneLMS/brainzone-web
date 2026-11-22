import React from 'react';
import VideoPlayerEmbed from '../../common/VideoPlayerEmbed';

export default function AddLessonModal({
  isOpen,
  onClose,
  setIsAddLessonModalOpen = onClose,
  editingLessonIndex,
  lessonForm,
  setLessonForm,
  handleSaveLesson
}) {
  if (!isOpen) return null;
  return (
        <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-pop-in">
          <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xl w-full max-w-lg p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#EAECF0] pb-3">
              <h3 className="text-base font-bold text-[#101828]">
                {editingLessonIndex !== null ? 'Chỉnh Sửa Bài Học' : 'Thêm Bài Học Mới'}
              </h3>
              <button
                type="button"
                onClick={() => setIsAddLessonModalOpen(false)}
                className="p-1 rounded text-[#98A2B3] hover:text-[#101828] cursor-pointer"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>

            <form onSubmit={handleSaveLesson} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#344054]">Tiêu đề bài học *</label>
                <input
                  type="text"
                  required
                  value={lessonForm.title}
                  onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })}
                  placeholder="Ví dụ: 3.4 Idempotency Key & Safe Retries"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828] focus:outline-none focus:border-[#D92D20]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#344054]">Loại bài giảng</label>
                  <select
                    value={lessonForm.type}
                    onChange={(e) => setLessonForm({ ...lessonForm, type: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#344054]"
                  >
                    <option value="video">Video bài giảng</option>
                    <option value="reading">Bài đọc / Giáo trình</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#344054]">Thời lượng dự kiến</label>
                  <input
                    type="text"
                    value={lessonForm.duration}
                    onChange={(e) => setLessonForm({ ...lessonForm, duration: e.target.value })}
                    placeholder="15:00"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828]"
                  />
                </div>
              </div>

              {lessonForm.type === 'video' && (
                <div className="space-y-2">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-[#344054]">Đường dẫn Video (YouTube URL hoặc Link Video)</label>
                    <input
                      type="url"
                      value={lessonForm.videoUrl || ''}
                      onChange={(e) => setLessonForm({ ...lessonForm, videoUrl: e.target.value })}
                      placeholder="https://www.youtube.com/watch?v=... hoặc link video MP4"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828] focus:outline-none focus:border-[#D92D20]"
                    />
                    <p className="text-[11px] text-[#667085]">
                      Hỗ trợ link video YouTube (Unlisted/Public) hoặc link video trực tiếp (.mp4, MinIO S3).
                    </p>
                  </div>

                  {/* Live Video Preview in Modal */}
                  {lessonForm.videoUrl?.trim() && (
                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center justify-between text-[11px] font-bold text-[#344054]">
                        <span className="flex items-center gap-1 text-[#D92D20]">
                          <span className="material-symbols-outlined text-sm">visibility</span>
                          <span>Xem trước video:</span>
                        </span>
                        <span className="text-[10px] font-mono text-slate-500">
                          {lessonForm.videoUrl.includes('youtube') || lessonForm.videoUrl.includes('youtu.be')
                            ? 'YouTube Iframe Embed'
                            : 'Direct HTML5 Video'}
                        </span>
                      </div>
                      <div className="rounded-xl overflow-hidden border border-[#EAECF0] bg-black shadow-xs">
                        <VideoPlayerEmbed
                          url={lessonForm.videoUrl.trim()}
                          title={lessonForm.title || 'Xem trước bài học'}
                          aspectRatio="aspect-video"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              <label className="flex items-center gap-2 text-xs font-semibold text-[#344054] cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={lessonForm.freePreview}
                  onChange={(e) => setLessonForm({ ...lessonForm, freePreview: e.target.checked })}
                  className="rounded text-[#D92D20] focus:ring-[#D92D20]"
                />
                <span>Cho phép học thử miễn phí (Free Preview)</span>
              </label>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddLessonModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#EAECF0] text-xs font-bold text-[#344054] hover:bg-slate-50 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  Lưu Bài Học
                </button>
              </div>
            </form>
          </div>
        </div>
  );
}
