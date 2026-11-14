import React, { useState, useEffect } from 'react';

export default function AdminProfileModal({ isOpen, user, onClose, onSave, onLogout }) {
  const [name, setName] = useState(user?.fullName || 'Quản Trị Viên Trưởng');
  const [email, setEmail] = useState(user?.email || 'admin@admin.com');
  const [phone, setPhone] = useState(user?.phone || '0909 123 456');
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    if (user) {
      if (user.fullName) setName(user.fullName);
      if (user.email) setEmail(user.email);
      if (user.phone) setPhone(user.phone);
    }
  }, [user]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (onSave) {
      onSave({ fullName: name, phone });
    }
    onClose();
  };

  const handleLogoutClick = async () => {
    const isConfirmed = window.confirm('Bạn có chắc chắn muốn đăng xuất khỏi tài khoản Quản trị viên không?');
    if (!isConfirmed) return;

    setIsLoggingOut(true);
    try {
      if (onLogout) {
        await onLogout();
      }
    } finally {
      setIsLoggingOut(false);
      onClose();
    }
  };

  const initials = (name || user?.fullName || 'AD')
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .slice(-2)
    .join('')
    .toUpperCase() || 'AD';

  return (
    <div className="lms-modal fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xl w-full max-w-lg p-6 space-y-4 animate-pop-in">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[#EAECF0]">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-rose-50 text-[#D92D20] flex items-center justify-center">
              <span className="material-symbols-outlined text-lg">manage_accounts</span>
            </span>
            <div>
              <h3 className="font-bold text-base text-[#101828]">Thông Tin Cá Nhân Quản Trị Viên</h3>
              <p className="text-[11px] text-[#667085]">Xem và cập nhật thông tin tài khoản quản trị hệ thống</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-[#667085] hover:text-[#101828] p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        {/* Profile Card Summary */}
        <div className="flex items-center gap-4 p-4 rounded-xl bg-slate-50 border border-[#EAECF0]">
          <div className="w-13 h-13 rounded-full bg-[#101828] text-white flex items-center justify-center font-bold text-base shadow-xs shrink-0">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-bold text-sm text-[#101828] truncate">{name}</div>
            <div className="text-xs text-[#667085] truncate font-mono">{email}</div>
            <div className="flex items-center gap-2 mt-1.5">
              <span className="badge badge-amber text-[10px] font-mono">ROLE_ADMIN</span>
              <span className="badge badge-green text-[10px]">Super Admin</span>
            </div>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-semibold text-[#101828] mb-1">Họ và tên</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#EAECF0] text-xs bg-white text-[#101828] hover:border-[#D0D5DD] focus:border-[#D92D20] focus:ring-2 focus:ring-[#D92D20]/10 focus:outline-none transition-all placeholder-[#98A2B3]"
              placeholder="Nhập họ và tên..."
              required
            />
          </div>

          <div>
            <label className="block font-semibold text-[#101828] mb-1">Email đăng nhập hệ thống</label>
            <input
              type="email"
              value={email}
              disabled
              className="w-full px-3 py-2 rounded-lg border border-[#EAECF0] text-xs bg-slate-100 text-[#667085] cursor-not-allowed font-mono"
            />
            <p className="text-[10px] text-[#98A2B3] mt-0.5">Email quản trị được bảo vệ và đồng bộ qua Keycloak Auth Service.</p>
          </div>

          <div>
            <label className="block font-semibold text-[#101828] mb-1">Số điện thoại liên hệ</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#EAECF0] text-xs bg-white text-[#101828] hover:border-[#D0D5DD] focus:border-[#D92D20] focus:ring-2 focus:ring-[#D92D20]/10 focus:outline-none transition-all placeholder-[#98A2B3]"
              placeholder="Ví dụ: 0909 123 456"
            />
          </div>

          {/* Modal Footer with Logout Button on the Left */}
          <div className="flex items-center justify-between pt-3 border-t border-[#EAECF0] gap-2">
            <button
              type="button"
              onClick={handleLogoutClick}
              disabled={isLoggingOut}
              className="px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold text-xs flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <span className={`material-symbols-outlined text-base ${isLoggingOut ? 'animate-spin' : ''}`}>
                {isLoggingOut ? 'refresh' : 'logout'}
              </span>
              <span>{isLoggingOut ? 'Đang đăng xuất...' : 'Đăng xuất'}</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-[#D0D5DD] font-semibold text-xs text-[#344054] hover:bg-slate-50 cursor-pointer transition-colors"
              >
                Đóng
              </button>
              <button
                type="submit"
                className="tactile-btn px-4 py-2 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white font-semibold text-xs shadow-xs cursor-pointer transition-colors"
              >
                Lưu Thay Đổi
              </button>
            </div>
          </div>
        </form>

      </div>
    </div>
  );
}
