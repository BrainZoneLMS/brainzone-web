import React, { useState } from 'react';
import {
  ROLE_META,
  STATUS_META,
  getPrimaryRole,
  getUserRolesList,
  formatDateVN,
  getUserId
} from '../adminMockData';
import { resolveAvatarUrl } from '../../../api/auth-service';

export default function UserDetailModal({
  isOpen,
  onClose,
  user,
  loading = false,
  error = '',
  onRefresh,
  onOpenRoleModal,
  onToggleStatus
}) {
  const [copiedId, setCopiedId] = useState(false);

  if (!isOpen) return null;

  const uId = getUserId(user) || '—';
  const fullName = user?.fullName || user?.name || user?.userName || 'Người dùng';
  const email = user?.email || '—';
  const phone = user?.phoneNumber || user?.phone || '';
  const bio = user?.bio || '';
  const roles = getUserRolesList(user);
  const primaryRole = getPrimaryRole(user);
  const statusKey = String(user?.status || 'ACTIVE').toUpperCase();
  const statusMeta = STATUS_META[statusKey] || STATUS_META.ACTIVE;
  const isLocked = ['LOCKED', 'BANNED', 'SUSPENDED'].includes(statusKey);

  const initials = (fullName || 'ND')
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .slice(-2)
    .join('')
    .toUpperCase() || 'ND';

  const handleCopyId = () => {
    if (!uId || uId === '—') return;
    navigator.clipboard.writeText(String(uId));
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
    if (window.showToast) {
      window.showToast('Sao chép thành công', `Đã sao chép User ID (${uId}) vào clipboard.`, 'info');
    }
  };

  return (
    <div className="lms-modal fixed inset-0 z-[110] modal-backdrop flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden animate-pop-in">
        
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-[#EAECF0] flex items-center justify-between bg-[#F8F9FC] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-rose-50 text-[#D92D20] flex items-center justify-center shrink-0 shadow-2xs">
              <span className="material-symbols-outlined text-xl">account_circle</span>
            </span>
            <div className="min-w-0">
              <h3 className="font-bold text-base text-[#101828] truncate">Hồ Sơ Chi Tiết Người Dùng</h3>
              <p className="text-xs text-[#667085] truncate">
                Dữ liệu tài khoản truy xuất trực tiếp từ Auth Service theo User ID
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                disabled={loading}
                className="text-[#667085] hover:text-[#101828] p-2 rounded-lg hover:bg-slate-200/60 transition-colors cursor-pointer"
                title="Làm mới thông tin từ API"
              >
                <span className={`material-symbols-outlined text-lg ${loading ? 'animate-spin' : ''}`}>sync</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="text-[#667085] hover:text-[#101828] p-2 rounded-lg hover:bg-slate-200/60 transition-colors cursor-pointer"
              title="Đóng"
            >
              <span className="material-symbols-outlined text-lg">close</span>
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto custom-scrollbar flex-1 space-y-4 text-xs">
          {/* Loading Alert */}
          {loading && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 flex items-center gap-2">
              <span className="material-symbols-outlined animate-spin text-base text-[#D92D20]">sync</span>
              <span className="font-medium">Đang gọi API Backend lấy thông tin chi tiết người dùng...</span>
            </div>
          )}

          {/* Error Alert */}
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-base">error</span>
                <span>{error}</span>
              </div>
              {onRefresh && (
                <button
                  type="button"
                  onClick={onRefresh}
                  className="px-2.5 py-1 rounded-md bg-white border border-rose-300 text-rose-800 font-bold hover:bg-rose-100 cursor-pointer text-[11px]"
                >
                  Thử lại
                </button>
              )}
            </div>
          )}

          {/* User Hero Banner */}
          <div className="p-4 rounded-xl bg-slate-50 border border-[#EAECF0] flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="relative w-16 h-16 rounded-2xl bg-[#101828] text-white flex items-center justify-center font-bold text-lg overflow-hidden border border-[#EAECF0] shrink-0 shadow-2xs">
              {user?.avatarUrl ? (
                <img
                  src={resolveAvatarUrl(user.avatarUrl)}
                  alt={fullName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>{initials}</span>
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-base text-[#101828]">{fullName}</span>
                <span className={`badge ${statusMeta.badgeClass} text-[10px] font-semibold`}>
                  {statusMeta.label}
                </span>
              </div>

              <div className="text-xs text-[#475467] font-mono flex items-center gap-1.5">
                <span className="material-symbols-outlined text-sm text-[#98A2B3]">mail</span>
                <span className="select-all">{email}</span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {roles.map((r) => {
                  const rMeta = ROLE_META[r] || ROLE_META.ROLE_STUDENT;
                  return (
                    <span
                      key={r}
                      className={`badge ${rMeta.badgeClass} text-[10px] font-mono font-semibold tracking-wide`}
                    >
                      {rMeta.label}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Detailed Info Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* User ID */}
            <div className="p-3 rounded-xl bg-white border border-[#EAECF0] space-y-1">
              <div className="text-[11px] font-medium text-[#667085] flex items-center gap-1">
                <span className="material-symbols-outlined text-xs">fingerprint</span>
                <span>User ID (UUID)</span>
              </div>
              <div className="flex items-center justify-between gap-2 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-[#F2F4F7]">
                <span className="font-mono text-[11px] text-[#101828] truncate select-all">{uId}</span>
                <button
                  type="button"
                  onClick={handleCopyId}
                  className="text-[#667085] hover:text-[#D92D20] p-0.5 rounded hover:bg-white transition-colors cursor-pointer shrink-0"
                  title="Sao chép User ID"
                >
                  <span className="material-symbols-outlined text-sm">
                    {copiedId ? 'check' : 'content_copy'}
                  </span>
                </button>
              </div>
            </div>

            {/* Số điện thoại */}
            <div className="p-3 rounded-xl bg-white border border-[#EAECF0] space-y-1">
              <div className="text-[11px] font-medium text-[#667085] flex items-center gap-1">
                <span className="material-symbols-outlined text-xs">call</span>
                <span>Số điện thoại</span>
              </div>
              <div className="text-xs font-semibold text-[#101828] py-1">
                {phone ? (
                  <span className="font-mono">{phone}</span>
                ) : (
                  <span className="text-[#98A2B3] italic font-normal">Chưa cập nhật</span>
                )}
              </div>
            </div>

            {/* Ngày đăng ký tài khoản */}
            <div className="p-3 rounded-xl bg-white border border-[#EAECF0] space-y-1">
              <div className="text-[11px] font-medium text-[#667085] flex items-center gap-1">
                <span className="material-symbols-outlined text-xs">calendar_today</span>
                <span>Ngày tạo tài khoản</span>
              </div>
              <div className="text-xs font-semibold text-[#101828] py-1">
                {formatDateVN(user?.createdAt)}
              </div>
            </div>

            {/* Lần đăng nhập gần nhất */}
            <div className="p-3 rounded-xl bg-white border border-[#EAECF0] space-y-1">
              <div className="text-[11px] font-medium text-[#667085] flex items-center gap-1">
                <span className="material-symbols-outlined text-xs">history</span>
                <span>Đăng nhập gần nhất</span>
              </div>
              <div className="text-xs font-semibold text-[#101828] py-1">
                {user?.lastLoginAt ? formatDateVN(user.lastLoginAt) : 'Chưa có lượt đăng nhập'}
              </div>
            </div>
          </div>

          {/* Bio / Giới thiệu bản thân */}
          <div className="p-3.5 rounded-xl bg-white border border-[#EAECF0] space-y-1.5">
            <div className="text-[11px] font-medium text-[#667085] flex items-center gap-1">
              <span className="material-symbols-outlined text-xs">description</span>
              <span>Tiểu sử &amp; giới thiệu cá nhân</span>
            </div>
            <div className="text-xs text-[#344054] leading-relaxed bg-slate-50 p-2.5 rounded-lg border border-[#F2F4F7]">
              {bio ? bio : <span className="text-[#98A2B3] italic">Chưa có thông tin tiểu sử được thiết lập.</span>}
            </div>
          </div>

          {/* Metadata đồng bộ */}
          <div className="text-[10px] text-[#98A2B3] flex items-center justify-between px-1">
            <span>Dữ liệu đồng bộ trực tiếp từ bảng <code>user_profiles</code></span>
            {user?.updatedAt && <span>Cập nhật lần cuối: {formatDateVN(user.updatedAt)}</span>}
          </div>
        </div>

        {/* Modal Footer with Actions */}
        <div className="p-4 border-t border-[#EAECF0] bg-[#F8F9FC] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-2">
            {onOpenRoleModal && (
              <button
                type="button"
                onClick={() => onOpenRoleModal(user)}
                className="tactile-btn inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[#D0D5DD] bg-white hover:bg-slate-50 text-xs font-semibold text-[#344054] shadow-2xs transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-sm text-blue-600">manage_accounts</span>
                <span>Phân quyền vai trò</span>
              </button>
            )}

            {onToggleStatus && (
              <button
                type="button"
                onClick={() => onToggleStatus(user)}
                className={`tactile-btn inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold shadow-2xs transition-colors cursor-pointer ${
                  isLocked
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                    : 'border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100'
                }`}
              >
                <span className="material-symbols-outlined text-sm">
                  {isLocked ? 'lock_open' : 'lock'}
                </span>
                <span>{isLocked ? 'Mở khóa tài khoản' : 'Khóa tài khoản'}</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-[#101828] hover:bg-slate-800 text-white font-semibold text-xs shadow-xs transition-colors cursor-pointer"
          >
            Đóng
          </button>
        </div>

      </div>
    </div>
  );
}
