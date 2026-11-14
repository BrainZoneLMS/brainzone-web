import React from 'react';
import { getUserId } from '../adminMockData';

export default function DeleteUserModal({
  isOpen,
  onClose,
  userToDelete,
  usersLoading,
  busyUserId,
  handleConfirmDeleteUser
}) {
  if (!isOpen || !userToDelete) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xl w-full max-w-md p-6 space-y-4 animate-pop-in">
        <div className="flex items-center gap-2 text-red-600">
          <span className="material-symbols-outlined text-2xl">delete_forever</span>
          <h3 className="font-bold text-base text-[#101828]">Xác Nhận Xóa Người Dùng</h3>
        </div>
        <p className="text-xs text-[#475467] leading-relaxed">
          Bạn có chắc chắn muốn xóa tài khoản{' '}
          <strong className="text-[#101828]">{userToDelete.fullName || userToDelete.email}</strong>{' '}
          (<span className="font-mono">{userToDelete.email}</span>)? Thao tác này không thể hoàn tác.
        </p>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={usersLoading || busyUserId === getUserId(userToDelete)}
            className="px-3.5 py-2 rounded-lg border border-[#EAECF0] text-xs font-semibold text-[#475467] hover:bg-slate-50 cursor-pointer disabled:opacity-50"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={handleConfirmDeleteUser}
            disabled={usersLoading || busyUserId === getUserId(userToDelete)}
            className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-xs cursor-pointer disabled:opacity-50"
          >
            {usersLoading || busyUserId === getUserId(userToDelete) ? 'Đang xóa...' : 'Xác Nhận Xóa'}
          </button>
        </div>
      </div>
    </div>
  );
}
