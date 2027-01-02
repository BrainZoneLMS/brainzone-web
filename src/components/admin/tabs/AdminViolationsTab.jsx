import React from 'react';

export default function AdminViolationsTab({
  violationsList = [],
  violationsFiltered = [],
  violationSearch,
  setViolationSearch,
  violationStatusFilter,
  setViolationStatusFilter,
  setViolationModalData,
  handleRestoreViolation
}) {
  return (
    <section id="paneViolations" className="space-y-6">
      {/* Heading */}
      <div>
        <h1 className="text-2xl font-bold text-[#101828] tracking-tight">Giám sát &amp; Khiếu nại nội dung</h1>
        <p className="text-sm text-[#475467] mt-1">
          Theo dõi báo cáo vi phạm tiêu chuẩn cộng đồng, khiếu nại bản quyền và xử lý tạm ẩn khóa học.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-[#EAECF0] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3 w-full md:w-auto">
          <select
            value={violationStatusFilter}
            onChange={(e) => setViolationStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-[#EAECF0] text-xs bg-white font-medium focus:outline-none focus:border-[#D92D20]"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="REPORTED">Có báo cáo vi phạm (REPORTED)</option>
            <option value="PUBLISHED">Đang phát hành (PUBLISHED)</option>
            <option value="HIDDEN">Đã tạm ẩn (HIDDEN)</option>
          </select>
          <span className="text-xs text-[#475467]">
            {violationsFiltered.length} khóa học
          </span>
        </div>

        <div className="relative w-full md:w-72">
          <span className="material-symbols-outlined absolute left-3 top-2.5 text-[#667085] text-sm pointer-events-none">search</span>
          <input
            type="text"
            value={violationSearch}
            onChange={(e) => setViolationSearch(e.target.value)}
            placeholder="Tìm theo tên khóa học hoặc giảng viên..."
            className="w-full pl-9 pr-8 py-2 rounded-lg border border-[#EAECF0] text-xs bg-white hover:border-[#D0D5DD] focus:border-[#D92D20] focus:ring-2 focus:ring-[#D92D20]/10 focus:outline-none transition-all placeholder-[#98A2B3]"
          />
          {violationSearch && (
            <button
              onClick={() => setViolationSearch('')}
              className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
            >
              <span className="material-symbols-outlined text-xs">close</span>
            </button>
          )}
        </div>
      </div>

      {/* Table Container */}
      <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8F9FC] text-[#475467] font-semibold border-b border-[#EAECF0]">
              <tr>
                <th className="py-3 px-4">KHÓA HỌC &amp; GIẢNG VIÊN</th>
                <th className="py-3 px-4">TRẠNG THÁI</th>
                <th className="py-3 px-4">BÁO CÁO VI PHẠM</th>
                <th className="py-3 px-4">HỌC VIÊN</th>
                <th className="py-3 px-4">NGÀY ĐĂNG</th>
                <th className="py-3 px-4 text-right">THAO TÁC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2F4F7]">
              {violationsFiltered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#667085]">
                    Không có khóa học nào khớp với bộ lọc vi phạm hiện tại.
                  </td>
                </tr>
              ) : (
                violationsFiltered.map((v) => {
                  const isHidden = v.status === 'HIDDEN';
                  const title = v.title || 'Khóa học';
                  const instructor = typeof v.instructor === 'object' ? (v.instructor?.fullName || v.instructor?.name || 'Giảng viên') : (v.instructor || 'Giảng viên');
                  const category = typeof v.category === 'object' ? (v.category?.name || 'Chung') : (v.category || 'Chung');
                  const reportsCount = Number(v.reports) || 0;
                  const studentsCount = Number(v.students) || 0;
                  const displayDate = v.publishDate || v.createdAt || 'Mới cập nhật';

                  return (
                    <tr
                      key={v.id}
                      data-testid="admin-violation-row"
                      className={`transition-colors ${
                        isHidden
                          ? 'bg-slate-50/50 hover:bg-slate-100/60'
                          : reportsCount > 0
                          ? 'bg-rose-50/20 hover:bg-rose-50/40'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-3.5 px-4">
                        <div className={`font-semibold ${isHidden ? 'text-[#667085]' : 'text-[#101828]'}`}>
                          {title}
                        </div>
                        <div className="text-xs text-[#667085] mt-0.5">
                          Giảng viên: {instructor} • {category}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        {isHidden ? (
                          <span className="badge badge-amber font-medium">ĐÃ TẠM ẨN</span>
                        ) : (
                          <span className="badge badge-green font-medium">ĐANG PHÁT HÀNH</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        {reportsCount > 0 ? (
                          <span className="badge badge-red font-medium">
                            <span className="material-symbols-outlined text-xs">report</span>
                            {v.reportsText || `${reportsCount} báo cáo`}
                          </span>
                        ) : (
                          <span className="text-[#98A2B3] text-xs">Không có</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-medium text-xs text-[#344054]">
                        {studentsCount.toLocaleString('vi-VN')} học viên
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-[#667085]">
                        {displayDate}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {isHidden ? (
                            <>
                              <button
                                data-testid="btn-unsuspend-course"
                                onClick={() => handleRestoreViolation(v.id, title)}
                                className="text-emerald-700 hover:text-emerald-900 font-medium text-xs cursor-pointer"
                              >
                                Mở lại
                              </button>
                              <span className="text-slate-300">|</span>
                              <button
                                onClick={() => setViolationModalData({ id: v.id, target: title })}
                                className="text-[#667085] hover:text-[#D92D20] font-medium text-xs cursor-pointer"
                              >
                                Cập nhật lý do
                              </button>
                            </>
                          ) : (
                            <button
                              data-testid="btn-suspend-course"
                              onClick={() => setViolationModalData({ id: v.id, target: title })}
                              className="tactile-btn px-2.5 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-medium text-xs hover:bg-rose-100 flex items-center gap-1 cursor-pointer"
                            >
                              <span className="material-symbols-outlined text-sm">block</span>
                              <span>Tạm Ẩn Khóa</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination Bar for Pane 3 */}
      <div className="flex items-center justify-between text-xs text-[#475467] pt-2">
        <div>Hiển thị <strong>{violationsFiltered.length}</strong> / {violationsList.length} khóa học</div>
        <div className="flex items-center gap-1">
          <button disabled className="px-2.5 py-1.5 rounded-lg border border-[#EAECF0] bg-white text-[#98A2B3] cursor-not-allowed">Trước</button>
          <button className="px-3 py-1.5 rounded-lg bg-[#D92D20] text-white font-bold">1</button>
          <button disabled className="px-2.5 py-1.5 rounded-lg border border-[#EAECF0] bg-white text-[#98A2B3] cursor-not-allowed">Sau</button>
        </div>
      </div>
    </section>
  );
}
