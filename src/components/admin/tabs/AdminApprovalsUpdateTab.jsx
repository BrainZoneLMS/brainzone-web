import React from 'react';

export default function AdminApprovalsUpdateTab({
  approvalUpdateCourses = [],
  approvalUpdateFiltered = [],
  approvalUpdateSearch,
  setApprovalUpdateSearch,
  setDiffModalOpen,
  setRejectModalData,
  handleApproveUpdate
}) {
  return (
      <section id="paneApprovalUpdate" className="space-y-6">
        {/* Heading */}
        <div>
          <h1 className="text-2xl font-bold text-[#101828] tracking-tight">Bản nháp cập nhật (Shadow Draft)</h1>
          <p className="text-sm text-[#475467] mt-1">
            Kiểm duyệt các thay đổi do giảng viên bổ sung cho các khóa học đang phát hành trước khi hợp nhất vào phiên bản chính thức.
          </p>
        </div>

        {/* Info Banner */}
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex items-start gap-3">
          <span className="material-symbols-outlined text-blue-600 text-xl shrink-0 mt-0.5">info</span>
          <div className="text-xs text-blue-900 leading-relaxed">
            <strong className="font-semibold">Cơ chế Shadow Draft:</strong> Giảng viên có thể chỉnh sửa, thêm bài học mới hoặc cập nhật tài liệu mà không làm gián đoạn học viên đang học trên phiên bản phát hành hiện tại. Khi admin nhấn "Duyệt &amp; Hợp Nhất", phiên bản nháp sẽ được kích hoạt tức thì.
          </div>
        </div>

        {/* Search & Filter bar for Shadow Drafts */}
        <div className="bg-white rounded-2xl border border-[#EAECF0] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
          <div className="text-xs text-[#475467]">
            Hiện có <strong>{approvalUpdateFiltered.length}</strong> bản nháp chờ kiểm duyệt hợp nhất
          </div>

          <div className="relative w-full md:w-72">
            <span className="material-symbols-outlined absolute left-3 top-2.5 text-[#667085] text-sm pointer-events-none">search</span>
            <input
              type="text"
              value={approvalUpdateSearch}
              onChange={(e) => setApprovalUpdateSearch(e.target.value)}
              placeholder="Tìm theo tên khóa hoặc giảng viên..."
              className="w-full pl-9 pr-8 py-2 rounded-lg border border-[#EAECF0] text-xs bg-white hover:border-[#D0D5DD] focus:border-[#D92D20] focus:ring-2 focus:ring-[#D92D20]/10 focus:outline-none transition-all placeholder-[#98A2B3]"
            />
            {approvalUpdateSearch && (
              <button
                onClick={() => setApprovalUpdateSearch('')}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
              >
                <span className="material-symbols-outlined text-xs">close</span>
              </button>
            )}
          </div>
        </div>

        {/* Shadow Draft Items Container */}
        <div className="space-y-4">
          {approvalUpdateFiltered.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#EAECF0] p-12 text-center shadow-xs">
              <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3">
                <span className="material-symbols-outlined text-2xl">task_alt</span>
              </div>
              <h4 className="font-bold text-sm text-[#101828]">Không có bản nháp cập nhật nào</h4>
              <p className="text-xs text-[#667085] mt-1 max-w-sm mx-auto">
                {approvalUpdateSearch
                  ? 'Không tìm thấy bản nháp nào khớp với từ khóa tìm kiếm.'
                  : 'Tất cả các bản nháp cập nhật đã được hợp nhất thành công.'}
              </p>
            </div>
          ) : (
            approvalUpdateFiltered.map((c) => (
              <div
                key={c.id}
                data-testid="admin-approval-update-card"
                className="bg-white rounded-2xl border border-[#EAECF0] shadow-xs p-6 hover:border-[#D0D5DD] hover:shadow-sm transition-all"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="badge badge-amber font-medium">
                        <span className="material-symbols-outlined text-xs">difference</span>
                        {c.versionBadge}
                      </span>
                      <span className="badge badge-navy">{c.originalBadge}</span>
                      <span className="text-xs text-[#667085] font-mono">Yêu cầu gửi: {c.submittedAt}</span>
                    </div>
                    <h3
                      onClick={() => setDiffModalOpen(c)}
                      className="text-base font-semibold text-[#101828] hover:text-[#D92D20] transition-colors cursor-pointer"
                    >
                      {c.title}
                    </h3>
                    <p className="text-sm text-[#475467] line-clamp-2 leading-relaxed">
                      {c.description}
                    </p>
                    <div className="flex items-center gap-3 text-xs text-[#475467] pt-1">
                      <div className="flex items-center gap-1.5">
                        <div className="w-5 h-5 rounded-full bg-[#D92D20] text-white flex items-center justify-center text-[10px] font-bold">
                          {(c.instructor || 'G').charAt(0)}
                        </div>
                        <span className="font-semibold text-[#101828]">{c.instructor}</span>
                      </div>
                      <span>•</span>
                      <span className="text-[#667085]">{c.metaText}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-[#F2F4F7]">
                    <button
                      data-testid="btn-open-shadow-diff"
                      onClick={() => setDiffModalOpen(c)}
                      className="tactile-btn px-3 py-2 rounded-lg border border-[#D0D5DD] bg-white hover:bg-slate-50 text-[#344054] font-medium text-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-sm text-blue-600">compare</span>
                      <span>Xem So Sánh (Diff)</span>
                    </button>
                    <button
                      data-testid="btn-reject-shadow-draft"
                      onClick={() => setRejectModalData({ id: c.id, target: c.title, isUpdate: true })}
                      className="tactile-btn px-3 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-medium text-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-sm">cancel</span>
                      <span>Từ Chối Cập Nhật</span>
                    </button>
                    <button
                      data-testid="btn-approve-shadow-draft"
                      onClick={() => handleApproveUpdate(c.id, c.title)}
                      className="tactile-btn px-4 py-2 rounded-lg bg-[#D92D20] hover:bg-[#B42318] text-white font-medium text-xs shadow-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-sm">verified</span>
                      <span>Duyệt &amp; Hợp Nhất</span>
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Pagination Bar for Pane 2 */}
        <div className="flex items-center justify-between text-xs text-[#475467] pt-2">
          <div>Hiển thị <strong>{approvalUpdateFiltered.length}</strong> / {approvalUpdateCourses.length} bản nháp</div>
          <div className="flex items-center gap-1">
            <button disabled className="px-2.5 py-1.5 rounded-lg border border-[#EAECF0] bg-white text-[#98A2B3] cursor-not-allowed">Trước</button>
            <button className="px-3 py-1.5 rounded-lg bg-[#D92D20] text-white font-bold">1</button>
            <button disabled className="px-2.5 py-1.5 rounded-lg border border-[#EAECF0] bg-white text-[#98A2B3] cursor-not-allowed">Sau</button>
          </div>
        </div>
      </section>
  );
}
