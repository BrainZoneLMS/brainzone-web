import React, { useState, useEffect } from 'react';
import courseService from '../../../api/course-service';

export default function DiffModal({
  isOpen,
  onClose,
  onApprove,
  onMerge,
  onReject,
  courseId,
  courseTitle = 'Khóa học'
}) {
  const [loading, setLoading] = useState(false);
  const [diffData, setDiffData] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);

  useEffect(() => {
    if (!isOpen) {
      setDiffData(null);
      setLoading(false);
      setErrorMessage(null);
      return;
    }

    if (courseId && courseId !== 'diff') {
      setLoading(true);
      setErrorMessage(null);
      courseService.getShadowDraftDiff(courseId)
        .then((res) => {
          const data = res?.data || res;
          setDiffData(data);
        })
        .catch((err) => {
          console.warn('[DiffModal] getShadowDraftDiff error:', err.message);
          setErrorMessage(err?.response?.data?.message || err.message || 'Không thể tải dữ liệu so sánh từ backend.');
        })
        .finally(() => setLoading(false));
    }
  }, [isOpen, courseId]);

  if (!isOpen) return null;

  const handleMergeAction = () => {
    if (onMerge) onMerge(courseTitle);
    else if (onApprove) onApprove(courseTitle);
    onClose();
  };

  const diffSummary = diffData?.diffSummary;
  const metadataChanges = diffData?.metadataChanges || [];
  const addedLessons = diffData?.addedLessons || [];
  const updatedLessons = diffData?.updatedLessons || [];
  const removedLessons = diffData?.removedLessons || [];
  const liveChapters = diffData?.liveSnapshot?.chapters || [];
  const draftChapters = diffData?.draftSnapshot?.chapters || [];

  const addedLessonIds = new Set(addedLessons.map((l) => l.lessonId || l.id));
  const updatedLessonIds = new Set(updatedLessons.map((l) => l.lessonId || l.id));
  const removedLessonIds = new Set(removedLessons.map((l) => l.lessonId || l.id));

  return (
    <div className="lms-modal fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-pop-in">
        
        {/* Header */}
        <div className="p-4 border-b border-[#EAECF0] flex items-center justify-between bg-[#F8F9FC]">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-red-50 text-[#D92D20] flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-lg">compare</span>
            </span>
            <div>
              <h3 className="font-bold text-sm text-[#101828]">
                So Sánh Khác Biệt: Bản Live ↔ Bản Nháp Cập Nhật
              </h3>
              <p className="text-[11px] text-[#667085] truncate max-w-md">
                Khóa học: <span className="font-semibold text-[#101828]">{diffData?.courseTitle || courseTitle}</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-[#667085] hover:text-[#101828] p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        {/* Body Content */}
        <div className="p-6 overflow-y-auto space-y-5 text-xs">
          
          {/* Loading State */}
          {loading && (
            <div className="py-16 flex flex-col items-center justify-center gap-3">
              <div className="w-8 h-8 rounded-full border-2 border-[#D92D20] border-t-transparent animate-spin"></div>
              <span className="text-xs text-[#667085]">Đang phân tích dữ liệu sai khác trực tiếp từ Database Course Service...</span>
            </div>
          )}

          {/* Error State */}
          {!loading && errorMessage && (
            <div className="p-4 rounded-xl border border-rose-200 bg-rose-50 text-rose-800 space-y-1">
              <div className="flex items-center gap-2 font-semibold">
                <span className="material-symbols-outlined text-sm">error</span>
                <span>Thông báo từ hệ thống</span>
              </div>
              <p className="text-xs text-rose-700">{errorMessage}</p>
            </div>
          )}

          {!loading && !errorMessage && (
            <>
              {/* Instructor Change Note */}
              {diffData?.changeSummary && (
                <div className="p-3.5 rounded-xl border border-blue-200 bg-blue-50/60 flex items-start gap-2.5">
                  <span className="material-symbols-outlined text-blue-600 text-base shrink-0 mt-0.5">chat</span>
                  <div>
                    <span className="font-semibold text-[11px] text-blue-900 block">Tóm tắt thay đổi từ giảng viên:</span>
                    <p className="text-xs text-blue-800 mt-0.5">{diffData.changeSummary}</p>
                  </div>
                </div>
              )}

              {/* Summary Stats Badges */}
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 text-[#344054] border border-[#EAECF0]">
                  Trạng thái: {diffData?.draftStatus || 'PENDING_UPDATE'}
                </span>
                {addedLessons.length > 0 && (
                  <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                    +{addedLessons.length} bài học mới
                  </span>
                )}
                {updatedLessons.length > 0 && (
                  <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                    {updatedLessons.length} bài học sửa đổi
                  </span>
                )}
                {removedLessons.length > 0 && (
                  <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-200">
                    -{removedLessons.length} bài học đã xóa
                  </span>
                )}
                {metadataChanges.length > 0 && (
                  <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-blue-50 text-blue-800 border border-blue-200">
                    {metadataChanges.length} thay đổi thông tin chung
                  </span>
                )}
              </div>

              {/* Metadata Changes Table (nếu có) */}
              {metadataChanges.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-bold text-xs text-[#101828]">Thay đổi thông tin cơ bản:</h4>
                  <div className="border border-[#EAECF0] rounded-xl overflow-hidden divide-y divide-[#EAECF0]">
                    {metadataChanges.map((meta, idx) => (
                      <div key={idx} className="p-3 bg-white grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                        <span className="font-semibold text-[#344054]">{meta.field}:</span>
                        <div className="text-rose-700 bg-rose-50 px-2 py-1 rounded border border-rose-200 line-through">
                          {meta.oldValue || 'Trống'}
                        </div>
                        <div className="text-emerald-700 bg-emerald-50 px-2 py-1 rounded border border-emerald-200 font-medium">
                          {meta.newValue || 'Trống'}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Side-by-Side Curriculum View */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Cột trái: Live Version */}
                <div className="p-4 rounded-xl border border-[#D0D5DD] bg-slate-50 space-y-3">
                  <div className="flex items-center justify-between border-b border-[#EAECF0] pb-2">
                    <span className="font-semibold text-[11px] text-[#667085] uppercase tracking-wider">
                      Bản Đang Phát Hành (Live)
                    </span>
                    <span className="badge badge-navy text-[10px]">
                      {liveChapters.reduce((sum, ch) => sum + (ch.lessons?.length || 0), 0)} bài học
                    </span>
                  </div>

                  {liveChapters.length === 0 ? (
                    <div className="py-8 text-center text-[#98A2B3] text-xs">
                      Không có đề cương trong bản live hoặc chưa đồng bộ.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {liveChapters.map((chap, cIdx) => (
                        <div key={cIdx} className="space-y-1.5">
                          <div className="font-semibold text-xs text-[#101828] flex items-center gap-1.5">
                            <span className="material-symbols-outlined text-sm text-[#667085]">folder</span>
                            <span>{chap.title}</span>
                          </div>
                          <ul className="pl-4 space-y-1 text-[#475467] text-[11px]">
                            {(chap.lessons || []).map((les, lIdx) => {
                              const isRemoved = removedLessonIds.has(les.lessonId);
                              return (
                                <li
                                  key={lIdx}
                                  className={`p-1.5 rounded flex items-center justify-between gap-2 ${
                                    isRemoved ? 'bg-rose-100 text-rose-800 line-through font-medium' : 'hover:bg-white'
                                  }`}
                                >
                                  <span className="truncate">{les.title}</span>
                                  <span className="text-[10px] text-[#98A2B3] shrink-0 font-mono">
                                    {les.videoDurationSeconds ? `${Math.floor(les.videoDurationSeconds / 60)}p` : (les.lessonType || 'video')}
                                  </span>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Cột phải: Shadow Draft Version */}
                <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/40 space-y-3">
                  <div className="flex items-center justify-between border-b border-emerald-200 pb-2">
                    <span className="font-semibold text-[11px] text-emerald-800 uppercase tracking-wider">
                      Bản Nháp Mới Đề Xuất (Shadow Draft)
                    </span>
                    <span className="badge badge-green text-[10px]">
                      {draftChapters.reduce((sum, ch) => sum + (ch.lessons?.length || 0), 0)} bài học
                    </span>
                  </div>

                  {draftChapters.length === 0 ? (
                    <div className="py-8 text-center text-[#98A2B3] text-xs">
                      Bản nháp chưa có chương mục nào được nộp.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {draftChapters.map((chap, cIdx) => (
                        <div key={cIdx} className="space-y-1.5">
                          <div className="font-semibold text-xs text-emerald-900 flex items-center gap-1.5">
                            <span className="material-symbols-outlined text-sm text-emerald-700">folder_open</span>
                            <span>{chap.title}</span>
                          </div>
                          <ul className="pl-4 space-y-1 text-[#475467] text-[11px]">
                            {(chap.lessons || []).map((les, lIdx) => {
                              const isNew = addedLessonIds.has(les.lessonId) || !les.lessonId;
                              const isUpdated = updatedLessonIds.has(les.lessonId);
                              return (
                                <li
                                  key={lIdx}
                                  className={`p-1.5 rounded flex items-center justify-between gap-2 ${
                                    isNew
                                      ? 'bg-emerald-100 text-emerald-900 font-semibold border border-emerald-300'
                                      : isUpdated
                                        ? 'bg-amber-100 text-amber-900 font-semibold border border-amber-300'
                                        : 'hover:bg-white text-emerald-950'
                                  }`}
                                >
                                  <span className="truncate">
                                    {isNew && <span className="text-emerald-700 font-bold mr-1">[MỚI]</span>}
                                    {isUpdated && <span className="text-amber-700 font-bold mr-1">[SỬA]</span>}
                                    {les.title}
                                  </span>
                                  <span className="text-[10px] text-[#667085] shrink-0 font-mono">
                                    {les.videoDurationSeconds ? `${Math.floor(les.videoDurationSeconds / 60)}p` : (les.lessonType || 'video')}
                                  </span>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

              </div>
            </>
          )}

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[#EAECF0] bg-[#F8F9FC] flex items-center justify-between">
          <span className="text-xs text-[#667085]">
            Kiểm tra kỹ lưỡng trước khi hợp nhất bản nháp vào hệ thống Live.
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-[#D0D5DD] bg-white font-medium text-xs text-[#344054] hover:bg-slate-50 cursor-pointer transition-colors"
            >
              Đóng
            </button>
            {onReject && (
              <button
                onClick={() => {
                  onReject();
                  onClose();
                }}
                className="px-3.5 py-2 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 font-medium text-xs hover:bg-rose-100 cursor-pointer transition-colors"
              >
                Từ Chối Cập Nhật
              </button>
            )}
            <button
              onClick={handleMergeAction}
              className="tactile-btn px-4 py-2 rounded-lg bg-[#D92D20] hover:bg-[#B42318] text-white font-medium text-xs shadow-xs flex items-center gap-1.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-sm">verified</span>
              <span>Duyệt &amp; Hợp Nhất Bản Live</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
