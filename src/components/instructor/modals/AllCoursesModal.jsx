import React from 'react';

export default function AllCoursesModal({
  isOpen,
  onClose,
  setIsAllCoursesModalOpen = onClose,
  instructorCourses,
  currentSelectedCourseId,
  allCoursesFilterStatus,
  setAllCoursesFilterStatus,
  allCoursesSearch,
  setAllCoursesSearch,
  handleSelectCourse,
  setIsNewCourseModalOpen,
  handleDeleteDraftCourse
}) {
  if (!isOpen) return null;
  return (
        <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-pop-in">
          <div className="bg-white rounded-3xl border border-[#EAECF0] shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="p-6 border-b border-[#EAECF0] flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-[#101828]">Danh Sách Khóa Học Của Giảng Viên</h3>
                <p className="text-xs text-[#667085] mt-0.5">Quản lý và chuyển đổi nhanh giữa các giáo trình bạn phụ trách</p>
              </div>
              <button
                type="button"
                onClick={() => setIsAllCoursesModalOpen(false)}
                className="p-1.5 rounded-lg text-[#98A2B3] hover:text-[#101828] cursor-pointer"
              >
                <span className="material-symbols-outlined text-xl">close</span>
              </button>
            </div>

            <div className="p-4 border-b border-[#F2F4F7] flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={allCoursesSearch}
                onChange={(e) => setAllCoursesSearch(e.target.value)}
                placeholder="Tìm mã hoặc tên khóa học..."
                className="flex-1 px-3.5 py-2 rounded-xl border border-[#EAECF0] text-xs bg-white focus:outline-none focus:border-[#D92D20]"
              />
              <div className="flex items-center gap-1.5">
                {['all', 'live', 'draft', 'review'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setAllCoursesFilterStatus(st)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      allCoursesFilterStatus === st
                        ? 'bg-[#101828] text-white shadow-2xs'
                        : 'bg-white border border-[#EAECF0] text-[#475467] hover:bg-slate-50'
                    }`}
                  >
                    {st === 'all' ? 'Tất cả' : st === 'live' ? 'Đã xuất bản' : st === 'draft' ? 'Bản nháp' : 'Chờ duyệt'}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-6 overflow-y-auto custom-scrollbar flex-1 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {instructorCourses
                .filter((c) => {
                  const matchSt = allCoursesFilterStatus === 'all' || c.status === allCoursesFilterStatus;
                  const matchQ =
                    !allCoursesSearch ||
                    c.id.toLowerCase().includes(allCoursesSearch.toLowerCase()) ||
                    c.title.toLowerCase().includes(allCoursesSearch.toLowerCase());
                  return matchSt && matchQ;
                })
                .map((c) => {
                  const isActive = c.id === currentSelectedCourseId;
                  return (
                    <div
                      key={c.id}
                      className={`p-4 rounded-2xl border transition-all flex flex-col justify-between gap-3 ${
                        isActive
                          ? 'border-[#D92D20] bg-red-50/30 shadow-xs'
                          : 'border-[#EAECF0] bg-white hover:border-slate-300'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-mono font-bold text-[#667085]">#{c.id}</span>
                          <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${c.badgeClass}`}>
                            {c.statusText}
                          </span>
                        </div>
                        <h4 className="text-sm font-bold text-[#101828] mt-1.5 leading-snug">{c.title}</h4>
                        <div className="text-xs text-[#667085] mt-1">
                          {c.modules} modules • {c.videos} videos • {c.students} học viên
                        </div>
                      </div>
                      <div className="pt-2 border-t border-[#F2F4F7] flex items-center justify-between gap-2">
                        <span className="text-xs font-bold font-mono text-[#D92D20]">{c.revenue}</span>
                        <div className="flex items-center gap-1.5">
                          {c.status === 'draft' && handleDeleteDraftCourse && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteDraftCourse(c.id);
                              }}
                              className="px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer transition-colors shadow-2xs"
                              title="Xóa khóa học nháp (UML: Xóa khóa học nháp)"
                            >
                              Xóa nháp
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={isActive}
                            onClick={() => handleSelectCourse(c.id)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                              isActive
                                ? 'bg-red-100 text-[#D92D20] cursor-default'
                                : 'bg-white border border-[#EAECF0] text-[#344054] hover:bg-slate-50'
                            }`}
                          >
                            {isActive ? 'Đang mở' : 'Chọn quản trị'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
  );
}
