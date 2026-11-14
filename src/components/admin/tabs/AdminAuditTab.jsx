import React from 'react';
import DateRangePicker from '../DateRangePicker';
import {
  BACKEND_AUDIT_ACTION_OPTIONS,
  buildAuditSummary,
  formatAuditDateTime,
  getAuditActionMeta,
  resolveAuditActorDisplay,
  resolveAuditTargetDisplay,
} from '../../../utils/auditFormatters';

export default function AdminAuditTab({
  isDemo,
  auditSearch,
  setAuditSearch,
  auditActionFilter,
  setAuditActionFilter,
  auditResourceFilter,
  setAuditResourceFilter,
  auditFromDate,
  setAuditFromDate,
  auditToDate,
  setAuditToDate,
  auditPage,
  setAuditPage,
  userByIdMap,
  totalAuditCount,
  totalAuditPages,
  safeAuditPage,
  displayedAuditRows,
  auditStartIdx,
  auditEndIdx,
  auditPageNumbers,
  handleExportAuditCsv,
  handleRefreshAudit,
  handleViewAuditDetail,
  auditLoading,
  auditLogsCount,
  auditError
}) {
  return (
      <section id="paneAudit" className="space-y-6">

        {/* Heading */}
        <div>
          <h1 className="text-2xl font-bold text-[#101828] tracking-tight">Nhật ký kiểm toán</h1>
          <p className="text-sm text-[#475467] mt-1">Truy vết thao tác quản trị để đối soát và bảo vệ hệ thống.</p>
        </div>

        {/* Info Banner matching image */}
        <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 flex items-center justify-between gap-4 shadow-xs">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#ECFDF3] flex items-center justify-center shrink-0">
              <svg className="w-5 h-5 text-[#12B76A]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
            </div>
            <div>
              <div className="font-bold text-sm text-[#101828]">Lịch sử được bảo vệ, không thể chỉnh sửa</div>
              <p className="text-xs text-[#667085] mt-0.5">Lưu trữ thao tác quản trị quan trọng để phục vụ đối soát bảo mật hệ thống.</p>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#ECFDF3] text-[#027A48] text-xs font-semibold shrink-0">
            <span className="material-symbols-outlined text-sm">lock</span>
            <span className="tracking-wide">NHẬT KÝ BẤT BIẾN</span>
          </div>
        </div>

        {/* Main Activity Card */}
        <div className="bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-xs space-y-5">
          {/* Header Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-[#101828]">Lịch sử hoạt động</h2>
              <p className="text-xs text-[#667085] mt-0.5">Theo dõi tác nhân, hành động và kết quả thực thi</p>
            </div>
            <button
              type="button"
              onClick={handleExportAuditCsv}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#EAECF0] bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold text-[#344054] shadow-2xs transition-colors cursor-pointer self-start sm:self-auto"
            >
              <span className="material-symbols-outlined text-base text-[#D92D20]">download</span>
              <span>Xuất CSV</span>
            </button>
          </div>

          {/* Filter Bar Row matching image */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
            {/* Search Input */}
            <div className="relative flex-1 min-w-[200px]">
              <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[#667085] text-lg pointer-events-none">
                search
              </span>
              <input
                type="text"
                id="auditSearchInput"
                value={auditSearch}
                onChange={(e) => {
                  setAuditSearch(e.target.value);
                  setAuditPage(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    setAuditPage(0);
                  }
                }}
                placeholder="Tìm tác nhân, email, IP hoặc UUID..."
                className="w-full h-11 pl-10 pr-9 rounded-xl border border-[#EAECF0] text-sm bg-white placeholder-[#98A2B3] text-[#101828] focus:outline-none focus:border-[#D92D20] shadow-2xs"
              />
              {auditSearch && (
                <button
                  type="button"
                  onClick={() => {
                    setAuditSearch('');
                    setAuditPage(0);
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#667085] hover:text-[#101828] text-sm cursor-pointer"
                  title="Xóa từ khóa tìm kiếm"
                >
                  <span className="material-symbols-outlined text-base">close</span>
                </button>
              )}
            </div>

            {/* Dropdown 1: Tất cả hành động */}
            <div className="relative w-full md:w-52 shrink-0">
              <select
                id="auditActionFilter"
                value={auditActionFilter}
                onChange={(e) => {
                  setAuditActionFilter(e.target.value);
                  setAuditPage(0);
                }}
                className="w-full h-11 appearance-none pl-4 pr-10 rounded-xl border border-[#EAECF0] text-sm bg-white text-[#344054] focus:outline-none focus:border-[#D92D20] shadow-2xs cursor-pointer font-normal"
              >
                <option value="ALL">Tất cả hành động</option>
                {BACKEND_AUDIT_ACTION_OPTIONS.filter((opt) => opt.value !== 'ALL').map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-[#667085] text-lg pointer-events-none">
                expand_more
              </span>
            </div>

            {/* Dropdown 2: Tất cả tài nguyên */}
            <div className="relative w-full md:w-52 shrink-0">
              <select
                id="auditResourceFilter"
                value={auditResourceFilter}
                onChange={(e) => {
                  setAuditResourceFilter(e.target.value);
                  setAuditPage(0);
                }}
                className="w-full h-11 appearance-none pl-4 pr-10 rounded-xl border border-[#EAECF0] text-sm bg-white text-[#344054] focus:outline-none focus:border-[#D92D20] shadow-2xs cursor-pointer font-normal"
              >
                <option value="ALL">Tất cả tài nguyên</option>
                <option value="USER">Người dùng (USER)</option>
                <option value="AUTH">Xác thực (AUTH)</option>
                <option value="COURSE">Khóa học (COURSE)</option>
                <option value="QUIZ">Kiểm tra (QUIZ)</option>
                <option value="ENROLLMENT">Ghi danh (ENROLLMENT)</option>
                <option value="SYSTEM">Hệ thống (SYSTEM)</option>
              </select>
              <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-[#667085] text-lg pointer-events-none">
                expand_more
              </span>
            </div>

            {/* Date Range Picker */}
            <DateRangePicker
              fromDate={auditFromDate}
              toDate={auditToDate}
              onChange={(from, to) => {
                setAuditFromDate(from);
                setAuditToDate(to);
                setAuditPage(0);
              }}
            />

            {/* Refresh Button */}
            <button
              type="button"
              onClick={handleRefreshAudit}
              className="w-11 h-11 rounded-xl border border-[#EAECF0] bg-white hover:bg-slate-50 flex items-center justify-center text-[#667085] hover:text-[#101828] shadow-2xs transition-colors cursor-pointer shrink-0"
              title="Làm mới dữ liệu kiểm toán"
            >
              <span className={`material-symbols-outlined text-xl ${auditLoading ? 'animate-spin text-[#D92D20]' : ''}`}>
                sync
              </span>
            </button>
          </div>

          {/* Audit Logs Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm" id="auditTable">
              <thead className="border-b border-[#F2F4F7] text-[#667085] text-xs font-medium">
                <tr>
                  <th className="pb-3.5 px-4 font-medium cursor-pointer hover:text-[#101828]">
                    <div className="inline-flex items-center gap-1">
                      <span>Thời gian</span>
                      <span className="material-symbols-outlined text-sm">arrow_downward</span>
                    </div>
                  </th>
                  <th className="pb-3.5 px-4 font-medium">Tác nhân thực hiện</th>
                  <th className="pb-3.5 px-4 font-medium">Loại hành động</th>
                  <th className="pb-3.5 px-4 font-medium">Nội dung chi tiết</th>
                  <th className="pb-3.5 px-4 font-medium">Địa chỉ IP</th>
                  <th className="pb-3.5 px-4 font-medium">Kết quả</th>
                  <th className="pb-3.5 px-4 font-medium text-right">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F4F7]" id="auditTableBody">
                {!isDemo && auditLoading && displayedAuditRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 px-4 text-center text-xs text-[#475467]">
                      <div className="inline-flex items-center gap-2">
                        <span className="material-symbols-outlined animate-spin text-base text-[#D92D20]">sync</span>
                        <span>Đang tải nhật ký kiểm toán từ API...</span>
                      </div>
                    </td>
                  </tr>
                ) : !isDemo && auditError && displayedAuditRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 px-4 text-center text-xs text-red-600 bg-red-50/50">
                      <div>Lỗi tải nhật ký kiểm toán: {auditError}</div>
                      <button
                        onClick={handleRefreshAudit}
                        className="mt-2 text-xs font-semibold text-[#D92D20] underline cursor-pointer"
                      >
                        Thử lại
                      </button>
                    </td>
                  </tr>
                ) : displayedAuditRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 px-4 text-center text-xs text-[#667085]">
                      Không có bản ghi nhật ký nào khớp với bộ lọc tìm kiếm.
                    </td>
                  </tr>
                ) : (
                  displayedAuditRows.map((item, idx) => {
                    const actionMeta = getAuditActionMeta(item);
                    const formattedDateTime = formatAuditDateTime(item.createdAt);
                    const isSuccess =
                      !item.isError &&
                      item.statusText !== 'Thất bại' &&
                      item.statusText !== 'Đã thu hồi' &&
                      String(item.status || '').toUpperCase() !== 'FAILED' &&
                      String(item.status || '').toUpperCase() !== 'ERROR';
                    const actorDisplay = resolveAuditActorDisplay(item, userByIdMap);
                    const targetDisplay = resolveAuditTargetDisplay(item, userByIdMap);
                    const summary = buildAuditSummary(item, userByIdMap);

                    return (
                      <tr
                        key={item.auditLogId || item.id || idx}
                        className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                        onClick={() => handleViewAuditDetail(item)}
                      >
                        <td className="py-4 px-4 font-mono text-xs text-[#475467] whitespace-nowrap">
                          {formattedDateTime}
                        </td>
                        <td className="py-4 px-4">
                          <div className="font-semibold text-xs text-[#101828] group-hover:text-[#D92D20] transition-colors">
                            {actorDisplay.label}
                          </div>
                          {actorDisplay.subLabel && actorDisplay.subLabel !== actorDisplay.label && (
                            <div className="text-xs text-[#667085] font-mono mt-0.5">
                              {actorDisplay.subLabel}
                            </div>
                          )}
                        </td>
                        <td className="py-4 px-4 whitespace-nowrap">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${actionMeta.badgeClass}`}>
                            {actionMeta.label}
                          </span>
                        </td>
                        <td className="py-4 px-4 max-w-xs xl:max-w-md">
                          <div className="text-xs text-[#344054] line-clamp-2 leading-relaxed">
                            {summary}
                          </div>
                          {targetDisplay.label && targetDisplay.label !== '—' && (
                            <div className="text-xs text-[#667085] mt-0.5 font-mono">
                              Đối tượng: {targetDisplay.label}
                            </div>
                          )}
                        </td>
                        <td className="py-4 px-4 font-mono text-xs text-[#475467] whitespace-nowrap">
                          {item.ipAddress || '—'}
                        </td>
                        <td className="py-4 px-4 whitespace-nowrap">
                          {isSuccess ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                              Thành công
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700">
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                              {item.statusText || 'Thất bại'}
                            </span>
                          )}
                        </td>
                        <td className="py-4 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleViewAuditDetail(item);
                            }}
                            className="px-3 py-1.5 rounded-lg border border-[#EAECF0] bg-white hover:bg-slate-50 text-xs font-semibold text-[#344054] shadow-2xs transition-colors cursor-pointer"
                          >
                            Chi tiết
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="pt-4 border-t border-[#F2F4F7] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#667085]">
            <div>
              Hiển thị{' '}
              <strong>
                {auditStartIdx} - {auditEndIdx}
              </strong>{' '}
              trong số <strong>{totalAuditCount}</strong> bản ghi
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={safeAuditPage <= 0 || auditLoading}
                onClick={() => setAuditPage((p) => Math.max(0, p - 1))}
                className="w-8 h-8 rounded-lg border border-[#EAECF0] flex items-center justify-center text-[#475467] hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                title="Trang trước"
              >
                <span className="material-symbols-outlined text-base">chevron_left</span>
              </button>
              {auditPageNumbers.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setAuditPage(p)}
                  className={`w-8 h-8 rounded-lg text-xs font-semibold flex items-center justify-center transition-all cursor-pointer ${
                    p === safeAuditPage
                      ? 'border border-red-200 bg-red-50 text-[#D92D20] shadow-2xs font-bold'
                      : 'border border-[#EAECF0] hover:bg-slate-50 text-[#475467]'
                  }`}
                >
                  {p + 1}
                </button>
              ))}
              <button
                type="button"
                disabled={safeAuditPage >= totalAuditPages - 1 || auditLoading}
                onClick={() => setAuditPage((p) => Math.min(totalAuditPages - 1, p + 1))}
                className="w-8 h-8 rounded-lg border border-[#EAECF0] flex items-center justify-center text-[#475467] hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                title="Trang kế tiếp"
              >
                <span className="material-symbols-outlined text-base">chevron_right</span>
              </button>
            </div>
          </div>
        </div>
      </section>
  );
}
