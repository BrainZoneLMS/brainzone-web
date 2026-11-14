import React from 'react';

export default function CreateUserModal({
  isOpen,
  onClose,
  createUserForm,
  setCreateUserForm,
  createUserError,
  createUserSubmitting,
  usersLoading,
  handleConfirmCreateUser
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <form onSubmit={handleConfirmCreateUser} className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xl w-full max-w-md p-6 space-y-4 animate-pop-in">
        <div className="flex items-center gap-2 text-[#101828]">
          <span className="material-symbols-outlined text-2xl text-[#D92D20]">person_add</span>
          <h3 className="font-bold text-base">Thêm Mới Tài Khoản Người Dùng</h3>
        </div>
        {createUserError && (
          <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
            {createUserError}
          </div>
        )}
        <div className="space-y-3">
          <div>
            <label htmlFor="createUserName" className="block font-bold text-xs text-[#101828] mb-1">Họ và tên</label>
            <input
              type="text"
              id="createUserName"
              placeholder="Ví dụ: Nguyễn Văn An"
              value={createUserForm.fullName}
              onChange={(e) => setCreateUserForm((prev) => ({ ...prev, fullName: e.target.value }))}
              disabled={usersLoading || createUserSubmitting}
              className="w-full px-3 py-2 rounded-lg border border-[#EAECF0] text-xs bg-[#F8F9FC] focus:bg-white focus:outline-none focus:border-[#D92D20]"
            />
          </div>
          <div>
            <label htmlFor="createUserEmail" className="block font-bold text-xs text-[#101828] mb-1">Địa chỉ Email</label>
            <input
              type="email"
              id="createUserEmail"
              placeholder="nguyenvanan@techcorp.vn"
              value={createUserForm.email}
              onChange={(e) => setCreateUserForm((prev) => ({ ...prev, email: e.target.value }))}
              disabled={usersLoading || createUserSubmitting}
              className="w-full px-3 py-2 rounded-lg border border-[#EAECF0] text-xs bg-[#F8F9FC] focus:bg-white focus:outline-none focus:border-[#D92D20] font-mono"
            />
          </div>
          <div>
            <label htmlFor="createUserPassword" className="block font-bold text-xs text-[#101828] mb-1">Mật khẩu khởi tạo</label>
            <input
              type="password"
              id="createUserPassword"
              value={createUserForm.password}
              onChange={(e) => setCreateUserForm((prev) => ({ ...prev, password: e.target.value }))}
              disabled={usersLoading || createUserSubmitting}
              className="w-full px-3 py-2 rounded-lg border border-[#EAECF0] text-xs bg-[#F8F9FC] focus:bg-white focus:outline-none focus:border-[#D92D20] font-mono"
            />
            <p className="text-xs text-[#475467] mt-1">Người dùng sẽ được yêu cầu đổi mật khẩu ở lần đăng nhập đầu tiên.</p>
          </div>
          <div>
            <label htmlFor="createUserRole" className="block font-bold text-xs text-[#101828] mb-1">Vai trò hệ thống</label>
            <select
              id="createUserRole"
              value={createUserForm.role}
              onChange={(e) => setCreateUserForm((prev) => ({ ...prev, role: e.target.value }))}
              disabled={usersLoading || createUserSubmitting}
              className="w-full px-3 py-2 rounded-lg border border-[#EAECF0] text-xs bg-[#F8F9FC] focus:bg-white focus:outline-none focus:border-[#D92D20] cursor-pointer"
            >
              <option value="ROLE_STUDENT">Học viên (STUDENT)</option>
              <option value="ROLE_INSTRUCTOR">Giảng viên (INSTRUCTOR)</option>
              <option value="ROLE_ADMIN">Quản trị viên (ADMIN)</option>
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={usersLoading || createUserSubmitting}
            className="px-3.5 py-2 rounded-lg border border-[#EAECF0] text-xs font-semibold text-[#475467] hover:bg-slate-50 cursor-pointer disabled:opacity-50"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={usersLoading || createUserSubmitting}
            className="px-4 py-2 rounded-lg bg-[#D92D20] hover:bg-[#b92418] text-white font-bold text-xs shadow-xs cursor-pointer disabled:opacity-50"
          >
            {usersLoading || createUserSubmitting ? 'Đang tạo...' : 'Tạo Tài Khoản'}
          </button>
        </div>
      </form>
    </div>
  );
}
