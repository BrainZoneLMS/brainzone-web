import React, { useState, useEffect, useMemo } from 'react';
import courseService from '../../../api/course-service';
import VideoPlayerEmbed from '../../common/VideoPlayerEmbed';

export default function CurriculumPreviewModal({ isOpen, courseTitle, courseId, instructorId, onClose }) {
  const [activeModule, setActiveModule] = useState(0);
  const [isPlayingDemo, setIsPlayingDemo] = useState(false);
  const [selectedLesson, setSelectedLesson] = useState(null);
  const [backendCurriculum, setBackendCurriculum] = useState(null);
  const [isLoadingCurriculum, setIsLoadingCurriculum] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setBackendCurriculum(null);
      setIsLoadingCurriculum(false);
      setSelectedLesson(null);
      setIsPlayingDemo(false);
      return;
    }

    if (courseId) {
      setIsLoadingCurriculum(true);
      courseService.getCurriculum(courseId, { instructorId })
        .then((res) => {
          const data = res?.data || res;
          const chapters = data?.chapters || data?.modules || (Array.isArray(data) ? data : null);
          if (Array.isArray(chapters) && chapters.length > 0) {
            const mapped = chapters.map((chap, idx) => ({
              id: chap.id || chap.chapterId || `chap-${idx + 1}`,
              chapterId: chap.chapterId || chap.id,
              module: chap.title || `Phần ${idx + 1}: ${chap.name || 'Module'}`,
              description: chap.description || '',
              duration: chap.durationText || `${chap.lessons?.length || 0} bài học`,
              lessons: (chap.lessons || []).map((les, lIdx) => {
                const durSec = les.videoDurationSeconds || les.durationSeconds || 0;
                const durText = durSec > 0
                  ? `${Math.floor(durSec / 60)}:${String(durSec % 60).padStart(2, '0')}`
                  : (les.duration || '15:00');
                const rawType = (les.lessonType || les.type || (les.videoUrl ? 'VIDEO' : 'TEXT')).toLowerCase();
                return {
                  id: les.id || les.lessonId || `${idx + 1}.${lIdx + 1}`,
                  lessonId: les.lessonId || les.id,
                  title: les.title || `Bài ${idx + 1}.${lIdx + 1}`,
                  duration: durText,
                  durationSeconds: durSec,
                  type: rawType,
                  videoUrl: les.videoUrl || null,
                  isPreview: Boolean(les.isFreePreview || les.isPreview),
                  attachments: les.attachments || [],
                  status: 'verified'
                };
              })
            }));
            setBackendCurriculum(mapped);
            if (mapped[0]?.lessons?.[0]) {
              setSelectedLesson(mapped[0].lessons[0]);
            }
          } else {
            setBackendCurriculum([]);
          }
        })
        .catch((err) => {
          console.warn('[CurriculumPreviewModal] getCurriculum error:', err.message);
          setBackendCurriculum([]);
        })
        .finally(() => setIsLoadingCurriculum(false));
    } else {
      setBackendCurriculum([]);
    }
  }, [isOpen, courseId, instructorId]);

  const title = courseTitle || 'Đề cương chi tiết khóa học';
  const modules = backendCurriculum || [];

  const totalLessons = useMemo(() => {
    return modules.reduce((sum, m) => sum + (m.lessons?.length || 0), 0);
  }, [modules]);

  const totalDurationSeconds = useMemo(() => {
    return modules.reduce((sum, m) => {
      return sum + (m.lessons?.reduce((s, l) => s + (l.durationSeconds || 0), 0) || 0);
    }, 0);
  }, [modules]);

  const totalDurationText = useMemo(() => {
    if (totalDurationSeconds > 0) {
      const hours = Math.floor(totalDurationSeconds / 3600);
      const minutes = Math.floor((totalDurationSeconds % 3600) / 60);
      if (hours > 0) {
        return `${hours} giờ ${minutes} phút`;
      }
      return `${minutes} phút`;
    }
    return totalLessons > 0 ? `${totalLessons * 15} phút (ước lượng)` : '0 phút';
  }, [totalDurationSeconds, totalLessons]);

  const videoCount = useMemo(() => {
    return modules.reduce((sum, m) => {
      return sum + (m.lessons?.filter((l) => l.type === 'video' || l.type === 'vod' || l.videoUrl)?.length || 0);
    }, 0);
  }, [modules]);

  const totalAttachments = useMemo(() => {
    return modules.reduce((sum, m) => {
      return sum + (m.lessons?.reduce((a, l) => a + (l.attachments?.length || 0), 0) || 0);
    }, 0);
  }, [modules]);

  if (!isOpen) return null;

  return (
    <div className="lms-modal fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden animate-pop-in">
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-[#EAECF0] flex items-center justify-between bg-[#F8F9FC]">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-xl">menu_book</span>
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="badge badge-navy text-[10px]">ĐỀ CƯƠNG CHI TIẾT</span>
                <span className="badge badge-green text-[10px]">Dữ liệu từ Database</span>
              </div>
              <h3 className="font-bold text-base text-[#101828] truncate mt-0.5">{title}</h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-[#667085] hover:text-[#101828] p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-xl">close</span>
          </button>
        </div>

        {/* Body Content */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 text-xs">
          
          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-slate-50 border border-[#EAECF0]">
              <span className="text-[11px] text-[#667085] block">Thời lượng khóa</span>
              <strong className="text-sm font-bold text-[#101828] mt-0.5 block">{totalDurationText}</strong>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-[#EAECF0]">
              <span className="text-[11px] text-[#667085] block">Số Module &amp; Bài</span>
              <strong className="text-sm font-bold text-[#101828] mt-0.5 block">{modules.length} Phần • {totalLessons} Bài</strong>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-[#EAECF0]">
              <span className="text-[11px] text-[#667085] block">Video bài giảng</span>
              <strong className="text-sm font-bold text-emerald-700 mt-0.5 block">{videoCount} Video VOD</strong>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-[#EAECF0]">
              <span className="text-[11px] text-[#667085] block">Tài liệu &amp; Lab</span>
              <strong className="text-sm font-bold text-blue-700 mt-0.5 block">{totalAttachments} File đính kèm</strong>
            </div>
          </div>

          {/* Interactive Video Preview Player */}
          <div className="rounded-xl border border-[#EAECF0] overflow-hidden bg-slate-900 text-white p-4 space-y-3 shadow-inner">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                <span className="font-semibold text-slate-200">Trình Xem Thử Bài Giảng (Player Preview)</span>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-800 text-slate-300 border border-slate-700">
                {selectedLesson?.videoUrl ? 'Direct Video Source' : 'LMS Player Engine'}
              </span>
            </div>

            <div className="aspect-video w-full rounded-lg bg-slate-950 flex flex-col items-center justify-center relative overflow-hidden border border-slate-800 group">
              {isPlayingDemo && selectedLesson?.videoUrl ? (
                <VideoPlayerEmbed
                  url={selectedLesson.videoUrl}
                  title={selectedLesson.title}
                  autoPlay={true}
                  className="w-full h-full"
                />
              ) : isPlayingDemo ? (
                <div className="w-full h-full flex flex-col justify-between p-4 bg-gradient-to-t from-black/80 via-transparent to-black/40">
                  <div className="flex items-center justify-between text-xs text-white/90">
                    <span className="font-semibold">Đang phát bài: {selectedLesson?.title || 'Bài học'}</span>
                    <span className="bg-red-600 text-[10px] px-2 py-0.5 rounded font-mono font-bold">1080p HD</span>
                  </div>
                  <div className="text-center space-y-2">
                    <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur text-white flex items-center justify-center mx-auto animate-pulse">
                      <span className="material-symbols-outlined text-2xl">graphic_eq</span>
                    </div>
                    <div className="text-sm font-medium text-slate-200">
                      {selectedLesson?.type === 'video' || selectedLesson?.type === 'vod'
                        ? 'Video bài giảng đã đồng bộ từ MinIO/Cloud Storage'
                        : 'Nội dung bài học dạng tài liệu/lý thuyết'}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="w-full bg-slate-700 h-1.5 rounded-full overflow-hidden">
                      <div className="bg-[#D92D20] h-full w-2/5 animate-pulse"></div>
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                      <span>00:00</span>
                      <span>{selectedLesson?.duration || '15:00'}</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center p-6 space-y-3">
                  <div
                    className="w-14 h-14 rounded-full bg-[#D92D20] text-white flex items-center justify-center mx-auto shadow-lg hover:scale-105 transition-transform cursor-pointer"
                    onClick={() => setIsPlayingDemo(true)}
                  >
                    <span className="material-symbols-outlined text-3xl ml-0.5">play_arrow</span>
                  </div>
                  <div>
                    <h5 className="font-semibold text-sm text-white">
                      {selectedLesson?.title ? `Xem bài giảng: ${selectedLesson.title}` : 'Xem Thử Video Bài Giảng'}
                    </h5>
                    <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                      Kiểm tra chất lượng bài giảng, độ trễ và hình ảnh thực tế từ giảng viên đã nộp.
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
              <span>Đang chọn: <strong className="text-slate-200">{selectedLesson?.title || 'Chưa chọn bài'}</strong></span>
              <button
                onClick={() => setIsPlayingDemo(!isPlayingDemo)}
                className="text-xs text-[#EE7A73] hover:underline font-medium cursor-pointer"
              >
                {isPlayingDemo ? 'Dừng xem thử' : 'Bật phát bài này'}
              </button>
            </div>
          </div>

          {/* Syllabus Modules List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm text-[#101828]">Chi Tiết Từng Phần Giảng Dạy</h4>
              {isLoadingCurriculum && (
                <span className="text-[11px] text-[#667085] flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full border border-[#D92D20] border-t-transparent animate-spin"></span>
                  Đang đồng bộ đề cương từ backend...
                </span>
              )}
            </div>

            {isLoadingCurriculum ? (
              <div className="py-12 text-center text-[#667085] space-y-3 bg-white rounded-xl border border-[#EAECF0]">
                <div className="w-8 h-8 border-2 border-[#D92D20] border-t-transparent rounded-full animate-spin mx-auto"></div>
                <p className="text-xs font-medium">Đang tải đề cương chi tiết từ máy chủ...</p>
              </div>
            ) : modules.length === 0 ? (
              <div className="py-12 text-center text-[#667085] space-y-2 bg-slate-50/60 rounded-xl border border-dashed border-[#D0D5DD] p-6">
                <span className="material-symbols-outlined text-3xl text-slate-400">folder_off</span>
                <p className="text-sm font-semibold text-[#101828]">Chưa có đề cương bài giảng</p>
                <p className="text-xs text-[#667085] max-w-sm mx-auto">
                  Khóa học này hiện chưa được giảng viên thiết lập chương mục hoặc bài học trong cơ sở dữ liệu.
                </p>
              </div>
            ) : (
              modules.map((sec, idx) => (
                <div
                  key={sec.id || idx}
                  className="border border-[#EAECF0] rounded-xl overflow-hidden bg-white shadow-xs transition-all"
                >
                  <div
                    onClick={() => setActiveModule(activeModule === idx ? -1 : idx)}
                    className="p-3.5 bg-slate-50/70 hover:bg-slate-100/70 transition-colors flex items-center justify-between cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="material-symbols-outlined text-base text-[#D92D20]">
                        {activeModule === idx ? 'folder_open' : 'folder'}
                      </span>
                      <span className="font-semibold text-xs text-[#101828] truncate">{sec.module}</span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-[11px] text-[#667085] hidden sm:inline">{sec.duration}</span>
                      <span className="material-symbols-outlined text-base text-[#667085]">
                        {activeModule === idx ? 'expand_less' : 'expand_more'}
                      </span>
                    </div>
                  </div>

                  {activeModule === idx && (
                    <div className="divide-y divide-[#F2F4F7] p-2 bg-white">
                      {(sec.lessons || []).length === 0 ? (
                        <div className="py-3 px-4 text-center text-[#98A2B3] text-xs">
                          Chương này chưa có bài học nào.
                        </div>
                      ) : (
                        sec.lessons.map((les) => (
                          <div
                            key={les.id}
                            onClick={() => {
                              setSelectedLesson(les);
                              setIsPlayingDemo(true);
                            }}
                            className={`p-2.5 rounded-lg flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors cursor-pointer ${
                              selectedLesson?.id === les.id ? 'bg-red-50/60 text-[#D92D20]' : 'text-[#344054]'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className={`material-symbols-outlined text-base ${
                                les.type === 'video' || les.type === 'vod' ? 'text-blue-600' : les.type === 'lab' ? 'text-amber-600' : 'text-emerald-600'
                              }`}>
                                {les.type === 'video' || les.type === 'vod' ? 'smart_display' : les.type === 'lab' ? 'terminal' : 'description'}
                              </span>
                              <span className="text-xs font-medium truncate">{les.title}</span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="text-[11px] text-[#667085] font-mono">{les.duration}</span>
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                                Đã nộp
                              </span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[#EAECF0] bg-[#F8F9FC] flex items-center justify-between">
          <span className="text-xs text-[#667085]">
            Đề cương thẩm định chuẩn chất lượng giảng dạy BrainZone LMS.
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[#D0D5DD] bg-white font-medium text-xs text-[#344054] hover:bg-slate-50 cursor-pointer transition-colors"
          >
            Đóng Đề Cương
          </button>
        </div>

      </div>
    </div>
  );
}
