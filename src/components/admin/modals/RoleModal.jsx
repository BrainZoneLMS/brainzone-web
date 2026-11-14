import React from 'react';
import { ROLE_META, getPrimaryRole } from '../adminMockData';

export default function RoleModal({
  isOpen,
  onClose,
  roleTargetUser,
  selectedRole,
  setSelectedRole,
  roleModalError,
  usersLoading,
  handleConfirmRoleChange
}) {
  if (!isOpen || !roleTargetUser) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <form onSubmit={handleConfirmRoleChange} className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xl w-full max-w-md p-6 space-y-4 animate-pop-in">
        <div className="flex items-center gap-2 text-[#101828]">
          <span className="material-symbols-outlined text-2xl text-blue-600">manage_accounts</span>
          <h3 className="font-bold text-base">Phân Quyền Vai Trò Người Dùng</h3>
        </div>
        <p className="text-xs text-[#475467]">
          Điều chỉnh vai trò cho <strong className="text-[#101828]">{roleTargetUser.fullName || roleTargetUser.email}</strong> ({roleTargetUser.email}) — hiện tại:{' '}
          <span className="font-semibold text-[#101828]">
            {(ROLE_META[getPrimaryRole(roleTargetUser)] || ROLE_META.ROLE_STUDENT).label}
          </span>. Quyền hạn mới sẽ có hiệu lực ngay trong phiên làm việc tiếp theo.
        </p>
        {roleModalError && (
          <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
            {roleModalError}
          </div>
        )}
        <div>
          <label htmlFor="userRoleSelect" className="block font-bold text-xs text-[#101828] mb-1">Chọn vai trò mới</label>
          <select
            id="userRoleSelect"
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value)}
            disabled={usersLoading}
            className="w-full px-3 py-2 rounded-lg border border-[#EAECF0] text-xs bg-[#F8F9FC] focus:bg-white focus:outline-none focus:border-[#D92D20] cursor-pointer"
          >
            <option value="ROLE_STUDENT">Học viên (Quyền truy cập học liệu và thi quiz)</option>
            <option value="ROLE_INSTRUCTOR">Giảng viên (Quyền tạo khóa học, soạn đề thi và trả lời Q&amp;A)</option>
            <option value="ROLE_ADMIN">Quản trị viên (Quyền quản trị toàn sàn và giám sát hệ thống)</option>
          </select>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={usersLoading}
            className="px-3.5 py-2 rounded-lg border border-[#EAECF0] text-xs font-semibold text-[#475467] hover:bg-slate-50 cursor-pointer disabled:opacity-50"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={usersLoading}
            className="px-4 py-2 rounded-lg bg-[#D92D20] hover:bg-[#b92418] text-white font-bold text-xs shadow-xs cursor-pointer disabled:opacity-50"
          >
            {usersLoading ? 'Đang lưu...' : 'Lưu Thay Đổi'}
          </button>
        </div>
      </form>
    </div>
  );
}
