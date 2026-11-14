import React, { useState, useEffect } from 'react';
import { userController, resolveAvatarUrl } from '../../../api/auth-service';

export default function AdminProfileModal({ isOpen, user, onClose, onSave, onLogout }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [avatarPreview, setAvatarPreview] = useState('');
  const [avatarFile, setAvatarFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!isOpen) return;

    if (user) {
      setName(user.fullName || '');
      setEmail(user.email || '');
      setPhone(user.phoneNumber || user.phone || '');
      setAvatarPreview(user.avatarUrl ? resolveAvatarUrl(user.avatarUrl) : '');
    }
    setAvatarFile(null);
    setErrorMessage('');

    // Luôn gọi API GET /api/v1/user/me để tải hồ sơ mới nhất từ cơ sở dữ liệu Auth Service
    setLoading(true);
    userController
      .getMe()
      .then((res) => {
        const data = res?.data || res;
        if (data) {
          if (data.fullName !== undefined) setName(data.fullName || '');
          if (data.email !== undefined) setEmail(data.email || '');
          if (data.phoneNumber !== undefined || data.phone !== undefined) {
            setPhone(data.phoneNumber || data.phone || '');
          }
          if (data.avatarUrl) {
            setAvatarPreview(resolveAvatarUrl(data.avatarUrl));
          }
        }
      })
      .catch((err) => {
        console.warn('Không thể đồng bộ hồ sơ admin từ GET /api/v1/user/me:', err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [isOpen, user]);

  if (!isOpen) return null;

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Giới hạn 5MB và định dạng theo AvatarStorageService
    const maxBytes = 5 * 1024 * 1024;
    if (file.size > maxBytes) {
      setErrorMessage('Kích thước ảnh đại diện không được vượt quá 5MB.');
      return;
    }

    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.type.toLowerCase())) {
      setErrorMessage('Định dạng ảnh không hợp lệ. Chỉ chấp nhận JPG, PNG, GIF, WEBP.');
      return;
    }

    setErrorMessage('');
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));

    if (window.showToast) {
      window.showToast('Ảnh đại diện', `Đã chọn "${file.name}". Nhấn "Lưu Thay Đổi" để tải lên máy chủ.`, 'info');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!name.trim() || name.trim().length < 2) {
      setErrorMessage('Họ và tên không được để trống và phải có ít nhất 2 ký tự.');
      return;
    }

    const cleanPhone = phone.trim();
    if (cleanPhone && cleanPhone.length > 20) {
      setErrorMessage('Số điện thoại không được vượt quá 20 ký tự.');
      return;
    }

    setIsSaving(true);
    try {
      if (onSave) {
        await onSave({
          fullName: name.trim(),
          phone: cleanPhone,
          phoneNumber: cleanPhone,
          avatarFile: avatarFile || null
        });
      }
      onClose();
    } catch (err) {
      setErrorMessage(err?.response?.data?.message || err?.message || 'Có lỗi xảy ra khi lưu thông tin quản trị viên.');
    } finally {
      setIsSaving(false);
    }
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

        {loading && (
          <div className="flex items-center justify-center gap-2 py-2 text-[#667085] text-xs">
            <span className="material-symbols-outlined animate-spin text-base text-[#D92D20]">sync</span>
            <span>Đang đồng bộ dữ liệu hồ sơ từ GET /api/v1/user/me...</span>
          </div>
        )}

        {errorMessage && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
            <span className="material-symbols-outlined text-base">error</span>
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Profile Card Summary & Avatar Upload */}
        <div className="flex items-center gap-4 p-4 rounded-xl bg-slate-50 border border-[#EAECF0]">
          <div className="relative w-14 h-14 rounded-full bg-[#101828] text-white flex items-center justify-center font-bold text-base shadow-xs shrink-0 overflow-hidden border border-[#EAECF0]">
            {avatarPreview ? (
              <img src={avatarPreview} alt="Admin Avatar" className="w-full h-full object-cover" />
            ) : (
              <span>{initials}</span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-bold text-sm text-[#101828] truncate">{name || 'Quản Trị Viên'}</div>
            <div className="text-xs text-[#667085] truncate font-mono">{email}</div>
            <div className="flex items-center gap-2 mt-2">
              <label className="tactile-btn inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#D0D5DD] bg-white hover:bg-slate-50 text-[11px] font-semibold text-[#344054] cursor-pointer transition-colors shadow-2xs">
                <span className="material-symbols-outlined text-sm text-[#D92D20]">photo_camera</span>
                <span>Đổi ảnh đại diện</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/gif,image/webp"
                  onChange={handleAvatarChange}
                  className="hidden"
                />
              </label>
              <span className="badge badge-amber text-[10px] font-mono">ROLE_ADMIN</span>
            </div>
            <p className="text-[10px] text-[#98A2B3] mt-1">Hỗ trợ JPG, PNG, GIF, WEBP (tối đa 5MB)</p>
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
                disabled={isSaving}
                className="tactile-btn px-4 py-2 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white font-semibold text-xs shadow-xs cursor-pointer transition-colors flex items-center gap-1.5 disabled:opacity-50"
              >
                {isSaving && <span className="material-symbols-outlined animate-spin text-sm">sync</span>}
                <span>{isSaving ? 'Đang lưu...' : 'Lưu Thay Đổi'}</span>
              </button>
            </div>
          </div>
        </form>

      </div>
    </div>
  );
}
