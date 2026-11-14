import React from 'react';
import { ROLE_META, getUserId, getPrimaryRole, formatDateVN } from '../adminMockData';

export default function AdminUsersTab({
  isDemo,
  userSearch,
  setUserSearch,
  setDebouncedUserSearch,
  userRoleFilter,
  setUserRoleFilter,
  userStatusFilter,
  setUserStatusFilter,
  userPage,
  setUserPage,
  userPageSize,
  setUserPageSize,
  busyUserId,
  handleOpenCreateUserModal,
  handleOpenRoleModal,
  handleToggleUserStatus,
  handleRequestDeleteUser,
  handleRefreshUsers,
  handleViewUserDetail,
  totalUserPages,
  safeUserPage,
  displayedUserRows,
  userPageNumbers,
  totalAccounts,
  activeAccounts,
  lockedAccounts,
  usersLoading,
  usersError
}) {
  return (
<section id="paneUsers" className="space-y-6">
          {/* Header */}
          <div className="space-y-1">
          
            <h1 className="text-2xl font-bold text-[#101828] tracking-tight">
              Người dùng &amp; phân quyền
            </h1>
            <p className="text-sm text-[#475467] mt-1">
              Quản lý tài khoản, phân quyền và kiểm soát truy cập toàn sàn.
            </p>
          </div>

          {/* 3 Metric Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-5">
            {/* Card 1: Tổng tài khoản */}
            <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 flex items-center gap-4 shadow-xs">
              <div className="w-12 h-12 rounded-xl bg-[#F4F5F7] flex items-center justify-center text-[#475467] shrink-0">
                <span className="material-symbols-outlined text-2xl">group</span>
              </div>
              <div>
                <div className="text-xs font-medium text-[#475467]">Tổng tài khoản</div>
                <div className="text-2xl lg:text-3xl font-bold text-[#101828] mt-0.5 leading-none">
                  {totalAccounts}
                </div>
                <div className="text-xs text-[#475467] mt-1.5">Thành viên trên toàn sàn</div>
              </div>
            </div>

            {/* Card 2: Đang hoạt động */}
            <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 flex items-center gap-4 shadow-xs">
              <div className="w-12 h-12 rounded-xl bg-[#ECFDF3] flex items-center justify-center text-[#12B76A] shrink-0">
                <span className="material-symbols-outlined text-2xl font-bold">check</span>
              </div>
              <div>
                <div className="text-xs font-medium text-[#475467]">Đang hoạt động</div>
                <div className="text-2xl lg:text-3xl font-bold text-[#101828] mt-0.5 leading-none">
                  {activeAccounts}
                </div>
                <div className="text-xs text-[#475467] mt-1.5">Tài khoản đang được truy cập</div>
              </div>
            </div>

            {/* Card 3: Đã bị khóa */}
            <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 flex items-center gap-4 shadow-xs">
              <div className="w-12 h-12 rounded-xl bg-[#FEF3F2] flex items-center justify-center text-[#F04438] shrink-0">
                <span className="material-symbols-outlined text-2xl">lock</span>
              </div>
              <div>
                <div className="text-xs font-medium text-[#475467]">Đã bị khóa</div>
                <div className="text-2xl lg:text-3xl font-bold text-[#101828] mt-0.5 leading-none">
                  {lockedAccounts}
                </div>
                <div className="text-xs text-[#475467] mt-1.5">Tài khoản bị hạn chế truy cập</div>
              </div>
            </div>
          </div>

          {/* Main Card Container */}
          <div className="bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-xs space-y-6">
            {/* Header: Danh sách tài khoản & Thêm mới */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-base lg:text-lg font-bold text-[#101828]">Danh sách tài khoản</h2>
                <p className="text-xs text-[#475467] mt-0.5">
                  {totalAccounts} thành viên • {activeAccounts} tài khoản đang hoạt động
                </p>
              </div>
              <button
                type="button"
                onClick={handleOpenCreateUserModal}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#D92D20] hover:bg-red-700 text-white font-semibold text-sm transition-all shadow-xs cursor-pointer w-fit"
              >
                <span className="material-symbols-outlined text-lg leading-none">add</span>
                <span>Thêm mới</span>
              </button>
            </div>

            {/* Filter toolbar */}
            <div className="flex flex-col md:flex-row items-center gap-3">
              {/* Search input */}
              <div className="relative flex-1 w-full">
                <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[#475467] text-lg pointer-events-none">
                  search
                </span>
                <input
                  type="text"
                  id="userSearchInput"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      setDebouncedUserSearch(userSearch);
                      setUserPage(0);
                    }
                  }}
                  placeholder="Tìm theo họ tên hoặc email..."
                  className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-[#EAECF0] text-sm bg-white placeholder-[#8C8C9A] focus:outline-none focus:border-[#D92D20] shadow-2xs"
                />
                {userSearch && (
                  <button
                    type="button"
                    onClick={() => {
                      setUserSearch('');
                      setDebouncedUserSearch('');
                      setUserPage(0);
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#475467] hover:text-[#17171C] text-sm cursor-pointer"
                    title="Xóa từ khóa tìm kiếm"
                  >
                    <span className="material-symbols-outlined text-base">close</span>
                  </button>
                )}
              </div>

              {/* Dropdown 1: Vai trò */}
              <div className="w-full md:w-52">
                <select
                  id="userRoleFilter"
                  value={userRoleFilter}
                  onChange={(e) => {
                    setUserRoleFilter(e.target.value);
                    setUserPage(0);
                  }}
                  className="w-full pl-4 pr-10 py-2.5 rounded-xl border border-[#EAECF0] text-sm bg-white text-[#101828] focus:outline-none focus:border-[#D92D20] shadow-2xs cursor-pointer font-normal"
                >
                  <option value="ALL">Tất cả vai trò</option>
                  <option value="ROLE_STUDENT">Học viên</option>
                  <option value="ROLE_INSTRUCTOR">Giảng viên</option>
                  <option value="ROLE_ADMIN">Quản trị viên</option>
                </select>
              </div>

              {/* Dropdown 2: Trạng thái */}
              <div className="w-full md:w-56">
                <select
                  id="userStatusFilter"
                  value={userStatusFilter}
                  onChange={(e) => {
                    setUserStatusFilter(e.target.value);
                    setUserPage(0);
                  }}
                  className="w-full pl-4 pr-10 py-2.5 rounded-xl border border-[#EAECF0] text-sm bg-white text-[#101828] focus:outline-none focus:border-[#D92D20] shadow-2xs cursor-pointer font-normal"
                >
                  <option value="ALL">Tất cả trạng thái</option>
                  <option value="ACTIVE">Đang hoạt động</option>
                  <option value="LOCKED">Đã bị khóa</option>
                  <option value="PENDING_VERIFICATION">Chờ xác minh</option>
                </select>
              </div>

              {/* Refresh button */}
              <button
                type="button"
                onClick={handleRefreshUsers}
                disabled={usersLoading}
                className="p-2.5 rounded-xl border border-[#EAECF0] bg-white text-[#475467] hover:text-[#17171C] hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer shrink-0"
                title="Làm mới danh sách"
              >
                <span className={`material-symbols-outlined text-lg ${usersLoading ? 'animate-spin' : ''}`}>sync</span>
              </button>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm" id="userTable">
                <thead className="border-b border-[#F2F4F7] text-[#475467] text-xs font-medium">
                  <tr>
                    <th className="pb-3.5 px-4 font-medium">Họ tên &amp; email</th>
                    <th className="pb-3.5 px-4 font-medium">Vai trò hệ thống</th>
                    <th className="pb-3.5 px-4 font-medium">Trạng thái</th>
                    <th className="pb-3.5 px-4 font-medium">Đăng nhập gần nhất</th>
                    <th className="pb-3.5 px-4 font-medium">Ngày đăng ký</th>
                    <th className="pb-3.5 px-4 font-medium">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2F4F7] text-[#17171C]" id="userTableBody">
                  {!isDemo && usersError && (
                    <tr className="bg-rose-50/80 border-b border-rose-200">
                      <td colSpan={6} className="py-2.5 px-4 text-center text-xs text-rose-700">
                        <div className="flex items-center justify-center gap-2">
                          <span className="material-symbols-outlined text-base text-rose-600">error</span>
                          <span className="font-semibold">Lỗi tải dữ liệu: {usersError}</span>
                          <button
                            type="button"
                            onClick={handleRefreshUsers}
                            className="ml-2 px-2.5 py-1 rounded-md bg-[#FDECEB] text-[#D92D20] font-bold hover:bg-rose-100 cursor-pointer"
                          >
                            Thử lại
                          </button>
                        </div>
                      </td>
                    </tr>
                  )}

                  {!isDemo && usersLoading && (
                    <tr className="bg-amber-50/80 border-b border-amber-200">
                      <td colSpan={6} className="py-2.5 px-4 text-center text-xs text-amber-800">
                        <div className="inline-flex items-center justify-center gap-2 font-medium">
                          <span className="material-symbols-outlined animate-spin text-base text-[#D92D20]">sync</span>
                          <span>Đang tải dữ liệu người dùng từ máy chủ...</span>
                        </div>
                      </td>
                    </tr>
                  )}

                  {displayedUserRows.length === 0 && !usersLoading ? (
                    <tr>
                      <td colSpan={6} className="py-12 px-4 text-center text-xs text-[#475467] space-y-2">
                        <div>Không tìm thấy người dùng phù hợp với bộ lọc hiện tại.</div>
                        {(userSearch || userRoleFilter !== 'ALL' || userStatusFilter !== 'ALL') && (
                          <button
                            type="button"
                            onClick={() => {
                              setUserSearch('');
                              setDebouncedUserSearch('');
                              setUserRoleFilter('ALL');
                              setUserStatusFilter('ALL');
                              setUserPage(0);
                            }}
                            className="px-3.5 py-1.5 rounded-lg border border-[#EAECF0] bg-[#F8FAFC] text-[#17171C] font-semibold text-xs hover:bg-slate-100 cursor-pointer"
                          >
                            Đặt lại bộ lọc
                          </button>
                        )}
                      </td>
                    </tr>
                  ) : (
                    displayedUserRows.map((u) => {
                      const uId = getUserId(u);
                      const uName = u.fullName || u.name || 'Người dùng';
                      const uEmail = u.email || '—';
                      const primaryRole = getPrimaryRole(u);
                      const uStatus = String(u.status || 'ACTIVE').toUpperCase();
                      const isLocked = ['LOCKED', 'BANNED', 'SUSPENDED'].includes(uStatus);
                      const isRowBusy = busyUserId === uId;

                      return (
                        <tr
                          key={uId}
                          id={`userRow-${uId}`}
                          className={`user-row transition-all hover:bg-slate-50/50 ${
                            usersLoading ? 'opacity-50 pointer-events-none' : ''
                          }`}
                          data-name={uName}
                          data-email={uEmail}
                          data-role={primaryRole}
                          data-status={uStatus}
                        >
                          {/* 1. Họ tên & email */}
                          <td className="py-4 px-4">
                            <button
                              type="button"
                              onClick={() => handleViewUserDetail && handleViewUserDetail(uId, u)}
                              className="text-left group cursor-pointer block"
                              title="Nhấn để xem chi tiết hồ sơ người dùng theo User ID"
                            >
                              <div className="font-bold text-sm text-[#101828] group-hover:text-[#D92D20] transition-colors flex items-center gap-1.5 user-name">
                                <span>{uName}</span>
                                <span className="material-symbols-outlined text-xs text-[#98A2B3] group-hover:text-[#D92D20] opacity-0 group-hover:opacity-100 transition-opacity">
                                  visibility
                                </span>
                              </div>
                              <div className="text-xs text-[#475467] mt-0.5 font-normal user-email">{uEmail}</div>
                            </button>
                          </td>

                          {/* 2. Vai trò hệ thống */}
                          <td className="py-4 px-4 user-role-col">
                            {primaryRole === 'ROLE_INSTRUCTOR' ? (
                              <span className="px-3 py-1 rounded-lg text-xs font-semibold bg-[#FFF4ED] text-[#B54708] inline-block">
                                Giảng viên
                              </span>
                            ) : primaryRole === 'ROLE_ADMIN' ? (
                              <span className="px-3 py-1 rounded-lg text-xs font-semibold bg-[#FEF6EE] text-[#B54708] inline-block">
                                Quản trị viên
                              </span>
                            ) : (
                              <span className="px-3 py-1 rounded-lg text-xs font-semibold bg-[#F2F4F7] text-[#344054] inline-block">
                                Học viên
                              </span>
                            )}
                          </td>

                          {/* 3. Trạng thái */}
                          <td className="py-4 px-4 user-status-col">
                            {isLocked ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#FEF3F2] text-[#B42318]">
                                <span className="material-symbols-outlined text-sm">lock</span>
                                <span>Đã bị khóa</span>
                              </span>
                            ) : uStatus === 'PENDING_VERIFICATION' ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#FFF8E6] text-[#B54708]">
                                <span className="material-symbols-outlined text-sm">schedule</span>
                                <span>Chờ xác minh</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#ECFDF3] text-[#027A48]">
                                <span className="material-symbols-outlined text-sm font-bold">check</span>
                                <span>Hoạt động</span>
                              </span>
                            )}
                          </td>

                          {/* 4. Đăng nhập gần nhất */}
                          <td className="py-4 px-4 text-sm text-[#475467] font-normal">
                            {formatDateVN(u.lastLoginAt || u.updatedAt || u.createdAt)}
                          </td>

                          {/* 5. Ngày đăng ký */}
                          <td className="py-4 px-4 text-sm text-[#475467] font-normal">
                            {formatDateVN(u.createdAt)}
                          </td>

                          {/* 6. Thao tác */}
                          <td className="py-4 px-4">
                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                disabled={isRowBusy}
                                onClick={() => handleOpenRoleModal(u)}
                                className="px-3 py-1.5 rounded-lg border border-[#D0D5DD] bg-white hover:bg-slate-50 text-xs font-semibold text-[#344054] shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
                              >
                                Phân quyền
                              </button>
                              <button
                                type="button"
                                disabled={isRowBusy}
                                onClick={() => handleToggleUserStatus(u)}
                                className={`font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50 ${
                                  isLocked
                                    ? 'text-[#027A48] hover:text-emerald-800'
                                    : 'text-[#D92D20] hover:text-red-800'
                                }`}
                              >
                                {isRowBusy ? 'Đang xử lý...' : isLocked ? 'Mở khóa' : 'Khóa'}
                              </button>
                              <span className="text-[#D0D5DD]">|</span>
                              <button
                                type="button"
                                disabled={isRowBusy}
                                onClick={() => handleRequestDeleteUser(u)}
                                className="text-[#667085] hover:text-[#D92D20] text-xs transition-colors cursor-pointer disabled:opacity-50"
                              >
                                Xóa
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination / Footer */}
            <div id="userPagination" className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-[#F2F4F7] text-xs">
              {/* Left: Số dòng mỗi trang */}
              <div className="flex items-center gap-3 text-[#475467]">
                <span>Số dòng mỗi trang: 20</span>
                {/* <select
                  value={userPageSize}
                  onChange={(e) => {
                    setUserPageSize(Number(e.target.value));
                    setUserPage(0);
                  }}
                  className="w-16 px-2.5 py-1.5 rounded-lg border border-[#EAECF0] text-xs text-[#17171C] font-semibold bg-white text-center shadow-2xs focus:outline-none focus:border-[#D92D20] cursor-pointer"
                >
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select> */}
              </div>

              {/* Right: Controls */}
              <div className="flex items-center gap-1.5" id="userPaginationControls">
                <button
                  type="button"
                  disabled={safeUserPage <= 0 || usersLoading}
                  onClick={() => setUserPage((p) => Math.max(0, p - 1))}
                  className="w-8 h-8 rounded-lg border border-[#EAECF0] flex items-center justify-center text-[#475467] hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  title="Trang trước"
                >
                  <span className="material-symbols-outlined text-base">chevron_left</span>
                </button>
                {userPageNumbers.map((p) => (
                  <button
                    key={p}
                    type="button"
                    disabled={usersLoading}
                    onClick={() => setUserPage(p)}
                    className={`w-8 h-8 rounded-lg text-xs font-semibold flex items-center justify-center transition-all cursor-pointer ${
                      p === safeUserPage
                        ? 'border border-red-200 bg-red-50 text-[#D92D20] shadow-2xs font-bold'
                        : 'border border-[#EAECF0] hover:bg-slate-50 text-[#475467]'
                    }`}
                  >
                    {p + 1}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={safeUserPage >= totalUserPages - 1 || usersLoading}
                  onClick={() => setUserPage((p) => Math.min(totalUserPages - 1, p + 1))}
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
