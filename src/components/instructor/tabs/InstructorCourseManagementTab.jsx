import React, { useState, useMemo } from 'react';

export default function InstructorCourseManagementTab({
  instructorCourses,
  currentSelectedCourseId,
  handleSelectCourse,
  handleOpenCreateCourse,
  handleOpenEditCourse,
  handleDeleteDraftCourse,
  handleOpenSubmitReview,
  setActiveTab,
  addToast
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'live' | 'draft' | 'pending_review' | 'review'

  // Bộ lọc danh sách khóa học
  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return instructorCourses.filter((course) => {
      const st = (course.status || '').toLowerCase();
      const matchStatus =
        statusFilter === 'all' ||
        (statusFilter === 'live' && (st === 'live' || st === 'published')) ||
        (statusFilter === 'draft' && st === 'draft') ||
        (statusFilter === 'pending_review' && (st === 'pending_review' || st === 'review'));
      
      const matchQuery =
        !q ||
        course.id?.toLowerCase().includes(q) ||
        course.title?.toLowerCase().includes(q) ||
        course.category?.toLowerCase().includes(q);

      return matchStatus && matchQuery;
    });
  }, [instructorCourses, statusFilter, searchQuery]);

  // Thống kê nhanh theo trạng thái
  const metrics = useMemo(() => {
    const total = instructorCourses.length;
    const live = instructorCourses.filter((c) => c.status === 'live' || c.status === 'published').length;
    const draft = instructorCourses.filter((c) => c.status === 'draft').length;
    const review = instructorCourses.filter((c) => c.status === 'pending_review' || c.status === 'review').length;
    return { total, live, draft, review };
  }, [instructorCourses]);

  return (
    <section className="space-y-6 animate-pop-in">
      {/* 1. Header & Quick Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-[#EAECF0] shadow-xs">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
              PHÂN HỆ GIẢNG VIÊN
            </span>
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-red-50 text-[#D92D20] border border-red-200">
              QUẢN LÝ KHÓA HỌC
            </span>
          </div>
          <h2 className="text-xl font-bold text-[#101828] tracking-tight mt-1">
            Không Gian Quản Lý Khóa Học
          </h2>
          <p className="text-xs sm:text-sm text-[#475467] mt-0.5">
            Khởi tạo khóa học, tra cứu, hiệu đính metadata, xóa bản nháp và nộp duyệt xuất bản
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleOpenCreateCourse}
            className="px-4 py-2.5 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white font-bold text-xs shadow-xs flex items-center gap-1.5 cursor-pointer transition-all"
          >
            <span className="material-symbols-outlined text-base">add_circle</span>
            <span>Tạo Mới Khóa Học</span>
          </button>
        </div>
      </div>

      {/* 2. Thống kê nhanh các nhóm trạng thái */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => setStatusFilter('all')}
          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
            statusFilter === 'all'
              ? 'bg-[#101828] text-white border-[#101828] shadow-xs'
              : 'bg-white text-[#101828] border-[#EAECF0] hover:border-slate-300'
          }`}
        >
          <div className="text-[11px] font-bold uppercase tracking-wider opacity-80">Tổng Khóa Học</div>
          <div className="text-2xl font-bold font-mono mt-1">{metrics.total}</div>
          <div className="text-[11px] opacity-70 mt-0.5">Tất cả giáo trình</div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('live')}
          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
            statusFilter === 'live'
              ? 'bg-emerald-700 text-white border-emerald-700 shadow-xs'
              : 'bg-white text-[#101828] border-[#EAECF0] hover:border-slate-300'
          }`}
        >
          <div className="text-[11px] font-bold uppercase tracking-wider opacity-80">Đã Xuất Bản (Live)</div>
          <div className="text-2xl font-bold font-mono mt-1 text-emerald-600 group-hover:text-emerald-700">
            {metrics.live}
          </div>
          <div className="text-[11px] text-emerald-700 font-medium mt-0.5">Đang phục vụ học viên</div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('draft')}
          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
            statusFilter === 'draft'
              ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
              : 'bg-white text-[#101828] border-[#EAECF0] hover:border-slate-300'
          }`}
        >
          <div className="text-[11px] font-bold uppercase tracking-wider opacity-80">Bản Nháp (Draft)</div>
          <div className="text-2xl font-bold font-mono mt-1 text-amber-600">
            {metrics.draft}
          </div>
          <div className="text-[11px] text-amber-700 font-medium mt-0.5">Đang soạn thảo đề cương</div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('pending_review')}
          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
            statusFilter === 'pending_review'
              ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
              : 'bg-white text-[#101828] border-[#EAECF0] hover:border-slate-300'
          }`}
        >
          <div className="text-[11px] font-bold uppercase tracking-wider opacity-80">Chờ Kiểm Duyệt</div>
          <div className="text-2xl font-bold font-mono mt-1 text-blue-600">
            {metrics.review}
          </div>
          <div className="text-[11px] text-blue-700 font-medium mt-0.5">Admin đang thẩm định</div>
        </button>
      </div>

      {/* 3. Thanh Tìm Kiếm & Lọc Khóa Học (UML: Tìm kiếm khóa học) */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-[#EAECF0] shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[#98A2B3] text-base">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm kiếm khóa học theo tiêu đề, mã #CRS-..., hoặc danh mục..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828] focus:outline-none focus:border-[#D92D20] shadow-2xs font-medium"
            />
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {[
              { id: 'all', label: 'Tất cả' },
              { id: 'live', label: 'Đã xuất bản' },
              { id: 'draft', label: 'Bản nháp' },
              { id: 'pending_review', label: 'Chờ duyệt' }
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  statusFilter === f.id
                    ? 'bg-[#101828] text-white shadow-2xs'
                    : 'bg-white border border-[#EAECF0] text-[#475467] hover:bg-slate-50'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 4. Danh Sách Các Khóa Học (Grid View) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {filteredCourses.length === 0 ? (
          <div className="col-span-full bg-white rounded-2xl border border-dashed border-[#EAECF0] p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
              <span className="material-symbols-outlined text-2xl">search_off</span>
            </div>
            <div className="font-bold text-sm text-[#101828]">Không tìm thấy khóa học nào phù hợp</div>
            <p className="text-xs text-[#667085] max-w-md mx-auto">
              Thử thay đổi từ khóa tìm kiếm hoặc bấm nút "Tạo Mới Khóa Học" để thêm giáo trình mới.
            </p>
            <button
              type="button"
              onClick={handleOpenCreateCourse}
              className="px-4 py-2 rounded-xl bg-[#D92D20] text-white text-xs font-bold shadow-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-base">add</span>
              <span>Tạo Mới Khóa Học</span>
            </button>
          </div>
        ) : (
          filteredCourses.map((c) => {
            const isCurrentlySelected = c.id === currentSelectedCourseId;
            const isDraft = c.status === 'draft';
            const isReview = c.status === 'pending_review' || c.status === 'review';
            const isLive = c.status === 'live' || c.status === 'published';

            return (
              <div
                key={c.id}
                className={`bg-white rounded-3xl border transition-all p-5 sm:p-6 flex flex-col justify-between gap-5 relative overflow-hidden ${
                  isCurrentlySelected
                    ? 'border-[#D92D20] ring-2 ring-red-500/10 shadow-md'
                    : 'border-[#EAECF0] hover:border-slate-300 shadow-xs'
                }`}
              >
                {/* Status Bar Top */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="text-xs font-mono font-bold text-[#667085] hover:text-[#101828] cursor-help transition-colors"
                      title={`UUID Khóa học: ${c.id}`}
                    >
                      #{String(c.id).length > 12 ? String(c.id).slice(0, 8).toUpperCase() : c.id}
                    </span>
                    <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${c.badgeClass || 'bg-slate-100 text-slate-700'}`}>
                      {c.statusText || (isLive ? 'ĐÃ XUẤT BẢN' : isDraft ? 'BẢN NHÁP' : 'CHỜ DUYỆT')}
                    </span>
                    {isCurrentlySelected && (
                      <span className="text-[10px] font-bold text-[#D92D20] bg-red-50 px-2 py-0.5 rounded-full border border-red-200">
                        Đang chọn quản trị
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-[#98A2B3] font-mono">{c.updatedAt || 'Gần đây'}</span>
                </div>

                {/* Main Content Body */}
                <div className="space-y-3">
                  <div className="flex items-start gap-4">
                    {c.thumbnail && (
                      <img
                        src={c.thumbnail}
                        alt="Course Thumbnail"
                        className="w-20 h-16 sm:w-24 sm:h-18 rounded-xl object-cover shrink-0 border border-[#EAECF0]"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <h3 className="text-base font-bold text-[#101828] leading-snug line-clamp-2">
                        {c.title}
                      </h3>
                      <div className="text-xs text-[#667085] mt-1 flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-[#344054]">{c.category || 'Công nghệ phần mềm'}</span>
                        <span>•</span>
                        <span>{c.level || 'Chuyên sâu'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Badges Metrics Row */}
                  <div className="grid grid-cols-3 gap-2 p-3 rounded-2xl bg-slate-50/70 border border-[#EAECF0] text-center text-xs">
                    <div>
                      <div className="font-mono font-bold text-[#101828]">{c.modules || 0}</div>
                      <div className="text-[10px] text-[#667085] uppercase">Chương mục</div>
                    </div>
                    <div>
                      <div className="font-mono font-bold text-[#101828]">{c.students || 0}</div>
                      <div className="text-[10px] text-[#667085] uppercase">Học viên</div>
                    </div>
                    <div>
                      <div className="font-mono font-bold text-emerald-700">{c.completion || '0%'}</div>
                      <div className="text-[10px] text-[#667085] uppercase">Hoàn thành</div>
                    </div>
                  </div>
                </div>

                {/* 5 Actions Tương Ứng Với Các Use Case Trong Ảnh */}
                <div className="pt-4 border-t border-[#F2F4F7] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {/* Action 1: Chọn Quản Trị & Soạn Đề Cương (UC-INS-02) */}
                    <button
                      type="button"
                      onClick={() => {
                        handleSelectCourse(c.id);
                        setActiveTab('curriculum');
                      }}
                      className="px-3 py-1.5 rounded-xl bg-[#101828] hover:bg-[#1E293B] text-white text-xs font-bold cursor-pointer transition-colors flex items-center gap-1 shadow-2xs"
                      title="Mở đề cương bài giảng để thêm bớt bài học (UC-INS-02)"
                    >
                      <span className="material-symbols-outlined text-sm">account_tree</span>
                      <span>Soạn Đề Cương</span>
                    </button>

                    {/* Action 2: Cập Nhật Thông Tin Khóa Học (UML: Cập nhật thông tin khóa học) */}
                    <button
                      type="button"
                      onClick={() => handleOpenEditCourse(c)}
                      className="px-3 py-1.5 rounded-xl bg-white border border-[#EAECF0] hover:bg-slate-50 text-[#344054] text-xs font-bold cursor-pointer transition-colors flex items-center gap-1 shadow-2xs"
                      title="Chỉnh sửa tiêu đề, mô tả và metadata khóa học (UC-INS-01 / UC-INS-11)"
                    >
                      <span className="material-symbols-outlined text-sm text-blue-600">edit</span>
                      <span>Sửa Thông Tin</span>
                    </button>

                    {/* Action 3: Gửi Yêu Cầu Kiểm Duyệt (UML: Gửi yêu cầu kiểm duyệt) */}
                    {(isDraft || c.hasDraftEdits) && (
                      <button
                        type="button"
                        onClick={() => {
                          handleSelectCourse(c.id);
                          handleOpenSubmitReview();
                        }}
                        className="px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-[#D92D20] text-xs font-bold cursor-pointer transition-colors flex items-center gap-1 shadow-2xs"
                        title="Nộp khóa học lên Ban Quản Trị thẩm định xuất bản (UC-INS-07 / UC-INS-11)"
                      >
                        <span className="material-symbols-outlined text-sm">send</span>
                        <span>Gửi Duyệt</span>
                      </button>
                    )}
                  </div>

                  {/* Action 4: Xóa Khóa Học Nháp (UML: Xóa khóa học nháp) */}
                  {isDraft && (
                    <button
                      type="button"
                      onClick={() => handleDeleteDraftCourse(c.id)}
                      className="p-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer shadow-2xs transition-colors"
                      title="Xóa vĩnh viễn khóa học nháp này (Xóa khóa học nháp)"
                    >
                      <span className="material-symbols-outlined text-base">delete</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}