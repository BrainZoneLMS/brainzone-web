import React, { useMemo } from 'react';

export default function AdminApprovalsNewTab({
  approvalNewCourses = [],
  approvalNewFiltered = [],
  approvalNewCategory,
  setApprovalNewCategory,
  approvalNewSearch,
  setApprovalNewSearch,
  setRejectModalData,
  setCurriculumPreviewTitle,
  handleApproveNew
}) {
  const categoryFilters = useMemo(() => {
    const cats = new Set();
    approvalNewCourses.forEach((c) => {
      if (c && c.category) {
        const catName = typeof c.category === 'object' ? (c.category?.name || 'Chung') : String(c.category);
        if (catName) cats.add(catName);
      }
    });
    return [
      { id: 'ALL', label: 'Tất cả' },
      ...Array.from(cats).map((cat) => ({ id: cat, label: cat }))
    ];
  }, [approvalNewCourses]);

  return (
    <section id="paneApprovalNew" className="space-y-6">
      {/* Heading */}
      <div>
        <h1 className="text-2xl font-bold text-[#101828] tracking-tight">Phê duyệt khóa học mới</h1>
        <p className="text-sm text-[#475467] mt-1">
          Thẩm định giáo trình, bài giảng VOD và cấu trúc chương mục các khóa học mới do giảng viên tải lên trước khi xuất bản.
        </p>
      </div>

      {/* Filter Toolbar & Search */}
      <div className="bg-white rounded-2xl border border-[#EAECF0] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-1.5 flex-wrap">
          {categoryFilters.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setApprovalNewCategory(cat.id)}
              className={`px-3 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                approvalNewCategory === cat.id
                  ? 'bg-[#D92D20] text-white font-semibold'
                  : 'bg-white text-[#475467] hover:bg-slate-50 border border-[#EAECF0]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-72">
          <span className="material-symbols-outlined absolute left-3 top-2.5 text-[#667085] text-sm pointer-events-none">search</span>
          <input
            type="text"
            value={approvalNewSearch}
            onChange={(e) => setApprovalNewSearch(e.target.value)}
            placeholder="Tìm theo tên khóa hoặc giảng viên..."
            className="w-full pl-9 pr-8 py-2 rounded-lg border border-[#EAECF0] text-xs bg-white hover:border-[#D0D5DD] focus:border-[#D92D20] focus:ring-2 focus:ring-[#D92D20]/10 focus:outline-none transition-all placeholder-[#98A2B3]"
          />
          {approvalNewSearch && (
            <button
              onClick={() => setApprovalNewSearch('')}
              className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
            >
              <span className="material-symbols-outlined text-xs">close</span>
            </button>
          )}
        </div>
      </div>

      {/* Pending New Course Items Container */}
      <div className="space-y-4">
        {approvalNewFiltered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#EAECF0] p-12 text-center shadow-xs">
            <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3">
              <span className="material-symbols-outlined text-2xl">task_alt</span>
            </div>
            <h4 className="font-bold text-sm text-[#101828]">Không có khóa học nào</h4>
            <p className="text-xs text-[#667085] mt-1 max-w-sm mx-auto">
              {approvalNewSearch || approvalNewCategory !== 'ALL'
                ? 'Không tìm thấy khóa học nào phù hợp với bộ lọc hiện tại.'
                : 'Tất cả các khóa học mới nộp đã được thẩm định xong.'}
            </p>
          </div>
        ) : (
          approvalNewFiltered.map((c) => {
            const instructorName = typeof c.instructor === 'object' ? (c.instructor?.fullName || c.instructor?.name || 'Giảng viên') : (c.instructor || 'Giảng viên');
            const categoryName = typeof c.category === 'object' ? (c.category?.name || 'Công nghệ') : (c.category || 'Công nghệ');
            return (
            <div
              key={c.id}
              data-testid="admin-approval-new-card"
              className="bg-white rounded-2xl border border-[#EAECF0] shadow-xs p-6 hover:border-[#D0D5DD] hover:shadow-sm transition-all"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-2 flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="badge badge-green font-medium">
                      <span className="material-symbols-outlined text-xs">add_circle</span>
                      KHÓA HỌC MỚI NỘP
                    </span>
                    <span className="badge badge-navy">Chờ thẩm định xuất bản</span>
                    <span className="text-xs text-[#667085] font-mono">Gửi lúc: {c.submittedAt}</span>
                  </div>
                  <h3
                    onClick={() => setCurriculumPreviewTitle(c)}
                    className="text-base font-semibold text-[#101828] hover:text-[#D92D20] transition-colors cursor-pointer"
                  >
                    {c.title}
                  </h3>
                  <p className="text-sm text-[#475467] line-clamp-2 leading-relaxed">
                    {c.description}
                  </p>
                  <div className="flex items-center gap-3 text-xs text-[#475467] pt-1">
                    <div className="flex items-center gap-1.5">
                      <div className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px] font-bold">
                        {instructorName.charAt(0)}
                      </div>
                      <span className="font-semibold text-[#101828]">{instructorName}</span>
                    </div>
                    <span>•</span>
                    <span className="text-[#667085]">{c.duration} • Danh mục: {categoryName}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-[#F2F4F7]">
                  <button
                    onClick={() => setCurriculumPreviewTitle(c)}
                    className="tactile-btn px-3 py-2 rounded-lg border border-[#D0D5DD] bg-white hover:bg-slate-50 text-[#344054] font-medium text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-sm text-blue-600">menu_book</span>
                    <span>Xem Thử Đề Cương</span>
                  </button>
                  <button
                    data-testid="btn-reject-new-course"
                    onClick={() => setRejectModalData({ id: c.id, target: c.title, isUpdate: false })}
                    className="tactile-btn px-3 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-medium text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-sm">cancel</span>
                    <span>Từ Chối</span>
                  </button>
                  <button
                    data-testid="btn-approve-new-course"
                    onClick={() => handleApproveNew(c.id, c.title)}
                    className="tactile-btn px-4 py-2 rounded-lg bg-[#D92D20] hover:bg-[#B42318] text-white font-medium text-xs shadow-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-sm">verified</span>
                    <span>Phê Duyệt Xuất Bản</span>
                  </button>
                </div>
              </div>
            </div>
            );
          })
        )}
      </div>

      {/* Pagination Bar for Pane 1 */}
      <div className="flex items-center justify-between text-xs text-[#475467] pt-2">
        <div>Hiển thị <strong>{approvalNewFiltered.length}</strong> / {approvalNewCourses.length} khóa học</div>
        <div className="flex items-center gap-1">
          <button disabled className="px-2.5 py-1.5 rounded-lg border border-[#EAECF0] bg-white text-[#98A2B3] cursor-not-allowed">Trước</button>
          <button className="px-3 py-1.5 rounded-lg bg-[#D92D20] text-white font-bold">1</button>
          <button disabled className="px-2.5 py-1.5 rounded-lg border border-[#EAECF0] bg-white text-[#98A2B3] cursor-not-allowed">Sau</button>
        </div>
      </div>
    </section>
  );
}
