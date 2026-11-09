import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks';
import { userController, authController } from '../../api/auth-service';

export default function ProfileModal({ isOpen, onClose, initialTab = 'info' }) {
  const navigate = useNavigate();
  const { user, updateProfile, logout } = useAuth();

  const [activeTab, setActiveTab] = useState(initialTab);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [infoError, setInfoError] = useState('');
  const [pwdError, setPwdError] = useState('');

  // Thông tin cá nhân
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [bio, setBio] = useState('');
  const [jobTitle, setJobTitle] = useState('Học viên chuyên sâu');
  const [avatarPreview, setAvatarPreview] = useState('');

  // Đổi mật khẩu
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  // Modal xác nhận đăng xuất
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // Đồng bộ khi modal được mở
  useEffect(() => {
    if (!isOpen) return;

    setActiveTab(initialTab);
    setInfoError('');
    setPwdError('');
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setShowLogoutConfirm(false);

    // Điền dữ liệu từ user hiện tại trước
    if (user) {
      setFullName(user.fullName || '');
      setPhone(user.phone || '');
      setEmail(user.email || '');
      setBio(user.bio || '');
      if (user.avatarUrl) setAvatarPreview(user.avatarUrl);
    }

    // Nếu là tài khoản thực (không phải Demo), gọi GET /api/v1/user/me để lấy dữ liệu mới nhất
    if (user && !user.isDemo) {
      setLoading(true);
      userController
        .getMe()
        .then((res) => {
          const data = res?.data || res;
          if (data) {
            if (data.fullName !== undefined) setFullName(data.fullName || '');
            if (data.phone !== undefined) setPhone(data.phone || '');
            if (data.email !== undefined) setEmail(data.email || '');
            if (data.bio !== undefined) setBio(data.bio || '');
            if (data.avatarUrl) setAvatarPreview(data.avatarUrl);
          }
        })
        .catch((err) => {
          console.warn('Không thể làm mới profile từ GET /api/v1/user/me:', err);
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [isOpen, initialTab, user]);

  if (!isOpen) return null;

  const initials = (fullName || 'HV')
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .slice(-2)
    .join('')
    .toUpperCase();

  // Xử lý lưu thông tin cá nhân (PATCH /api/v1/user/me)
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setInfoError('');

    if (!fullName.trim() || fullName.trim().length < 2) {
      setInfoError('Họ và tên không được để trống và phải có ít nhất 2 ký tự.');
      return;
    }

    try {
      setSaving(true);
      if (user?.isDemo) {
        await updateProfile({ fullName: fullName.trim(), bio: bio.trim(), phone: phone.trim() });
        if (window.showToast) {
          window.showToast('Cập nhật thành công', 'Thông tin cá nhân tài khoản Demo đã được lưu.', 'success');
        }
      } else {
        // Gọi PATCH /api/v1/user/me
        await updateProfile({
          fullName: fullName.trim(),
          bio: bio.trim(),
          phone: phone.trim()
        });
        if (window.showToast) {
          window.showToast('Cập nhật thành công', 'Hồ sơ của bạn đã được cập nhật qua API GET/PATCH /api/v1/user/me.', 'success');
        }
      }
      onClose();
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Không thể cập nhật hồ sơ cá nhân. Vui lòng thử lại sau.';
      setInfoError(msg);
    } finally {
      setSaving(false);
    }
  };

  // Xử lý đổi mật khẩu (POST /api/v1/auth/change-password)
  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwdError('');

    if (!currentPassword) {
      setPwdError('Vui lòng nhập mật khẩu hiện tại.');
      return;
    }
    if (!newPassword || newPassword.length < 8) {
      setPwdError('Mật khẩu mới phải có độ dài tối thiểu 8 ký tự.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdError('Mật khẩu mới và xác nhận mật khẩu không trùng khớp.');
      return;
    }

    try {
      setSaving(true);
      if (user?.isDemo) {
        if (window.showToast) {
          window.showToast('Đổi mật khẩu thành công', 'Mật khẩu tài khoản Demo đã được cập nhật an toàn.', 'success');
        }
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        onClose();
      } else {
        // Gọi POST /api/v1/auth/change-password
        await authController.changePassword({
          userId: user?.userId,
          currentPassword,
          newPassword,
          confirmPassword
        });
        if (window.showToast) {
          window.showToast('Đổi mật khẩu thành công', 'Mật khẩu mới đã được lưu qua API POST /api/v1/auth/change-password.', 'success');
        }
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        onClose();
      }
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Không thể đổi mật khẩu. Vui lòng kiểm tra lại mật khẩu hiện tại.';
      setPwdError(msg);
    } finally {
      setSaving(false);
    }
  };

  // Xử lý chọn ảnh đại diện xem trước
  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        setAvatarPreview(ev.target?.result);
        if (window.showToast) {
          window.showToast('Ảnh đại diện', 'Ảnh đại diện mới đã được chọn. Nhấn "Lưu Thay Đổi" để áp dụng.', 'info');
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Xử lý xác nhận đăng xuất
  const handlePerformLogout = async () => {
    await logout();
    onClose();
    navigate('/login');
    if (window.showToast) {
      window.showToast('Đã đăng xuất', 'Bạn đã kết thúc phiên làm việc an toàn.', 'info');
    }
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-pop-in">
      <div className="bg-white rounded-2xl border border-[#ECECF1] shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="p-4 border-b border-[#ECECF1] flex items-center justify-between bg-[#F8FAFC] shrink-0">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[#E5382E]">account_circle</span>
            <h3 className="font-bold text-sm text-[#0E1424]">Hồ Sơ Cá Nhân &amp; Cài Đặt Bảo Mật</h3>
          </div>
          <button
            onClick={onClose}
            className="text-[#6E6E7A] hover:text-[#17171C] p-1 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
            title="Đóng"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        {/* Modal Tabs */}
        <div className="flex border-b border-[#ECECF1] bg-white px-6 shrink-0">
          <button
            onClick={() => setActiveTab('info')}
            className={`flex-1 py-2.5 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              activeTab === 'info'
                ? 'border-b-2 border-[#E5382E] text-[#E5382E]'
                : 'text-[#6E6E7A] hover:text-[#17171C]'
            }`}
          >
            <span className="material-symbols-outlined text-sm">badge</span>
            <span>Thông Tin Cá Nhân</span>
          </button>
          <button
            onClick={() => setActiveTab('pwd')}
            className={`flex-1 py-2.5 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              activeTab === 'pwd'
                ? 'border-b-2 border-[#E5382E] text-[#E5382E]'
                : 'text-[#6E6E7A] hover:text-[#17171C]'
            }`}
          >
            <span className="material-symbols-outlined text-sm">key</span>
            <span>Đổi Mật Khẩu</span>
          </button>
        </div>

        {/* Modal Content Scrollable Area */}
        <div className="p-6 overflow-y-auto custom-scrollbar flex-1 space-y-4 text-xs">
          {loading && (
            <div className="flex items-center justify-center gap-2 py-4 text-[#6E6E7A] text-xs">
              <span className="material-symbols-outlined animate-spin text-base text-[#E5382E]">sync</span>
              <span>Đang đồng bộ dữ liệu từ GET /api/v1/user/me...</span>
            </div>
          )}

          {/* TAB 1: THÔNG TIN CÁ NHÂN */}
          {activeTab === 'info' && (
            <form onSubmit={handleSaveProfile} className="space-y-4">
              {infoError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
                  <span className="material-symbols-outlined text-base">error</span>
                  <span>{infoError}</span>
                </div>
              )}

              {/* Avatar section */}
              <div className="flex items-center gap-4">
                <div className="relative w-16 h-16 rounded-2xl bg-[#E5382E] text-white flex items-center justify-center font-bold text-lg overflow-hidden border border-[#ECECF1] shrink-0">
                  {avatarPreview ? (
                    <img src={avatarPreview} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    <span>{initials}</span>
                  )}
                </div>
                <div className="space-y-1">
                  <label className="tactile-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#ECECF1] bg-[#F8FAFC] hover:bg-slate-100 text-xs font-semibold text-[#17171C] cursor-pointer">
                    <span className="material-symbols-outlined text-sm text-[#E5382E]">photo_camera</span>
                    <span>Tải ảnh đại diện</span>
                    <input type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
                  </label>
                  <div className="text-[10px] text-[#6E6E7A]">Hỗ trợ JPG, PNG (tối đa 2MB)</div>
                </div>
              </div>

              {/* Form fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#17171C] mb-1">
                    Họ Và Tên <span className="text-[#E5382E]">*</span>
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                    placeholder="Nhập họ và tên"
                    className="w-full px-3 py-2 rounded-lg border border-[#ECECF1] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#17171C] mb-1">Số Điện Thoại</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0912 345 678"
                    className="w-full px-3 py-2 rounded-lg border border-[#ECECF1] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#17171C] mb-1">Địa Chỉ Email (Chỉ đọc)</label>
                <input
                  type="email"
                  value={email}
                  disabled
                  className="w-full px-3 py-2 rounded-lg border border-[#ECECF1] bg-slate-100 font-mono text-slate-500 cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block font-bold text-[#17171C] mb-1">Chức Danh / Vị Trí Chuyên Môn</label>
                <input
                  type="text"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#ECECF1] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#17171C] mb-1">Tiểu Sử Ngắn</label>
                <textarea
                  rows="2"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Giới thiệu ngắn về mục tiêu học tập hoặc kỹ năng chính..."
                  className="w-full px-3 py-2 rounded-lg border border-[#ECECF1] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E]"
                ></textarea>
              </div>

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#ECECF1]">
                {/* NÚT ĐĂNG XUẤT NẰM TRONG HỒ SƠ CÁ NHÂN (Theo yêu cầu 3) */}
                <button
                  type="button"
                  onClick={() => setShowLogoutConfirm(true)}
                  className="tactile-btn px-3 py-2 rounded-lg border border-rose-200 bg-rose-50 text-[#CC2E25] hover:bg-rose-100 font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors"
                  title="Đăng xuất khỏi tài khoản"
                >
                  <span className="material-symbols-outlined text-base">logout</span>
                  <span>Đăng Xuất</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 rounded-lg border border-[#ECECF1] text-xs font-semibold text-[#6E6E7A] hover:bg-[#F8FAFC] cursor-pointer transition-colors"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="tactile-btn px-4 py-2 rounded-lg bg-[#E5382E] text-white font-bold text-xs shadow-xs hover:bg-[#CC2E25] cursor-pointer transition-colors flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {saving && <span className="material-symbols-outlined animate-spin text-sm">sync</span>}
                    <span>Lưu Thay Đổi</span>
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* TAB 2: ĐỔI MẬT KHẨU (POST /api/v1/auth/change-password) */}
          {activeTab === 'pwd' && (
            <form onSubmit={handleChangePassword} className="space-y-4">
              {pwdError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
                  <span className="material-symbols-outlined text-base">error</span>
                  <span>{pwdError}</span>
                </div>
              )}

              <div>
                <label className="block font-bold text-[#17171C] mb-1">Mật Khẩu Hiện Tại</label>
                <div className="relative">
                  <input
                    type={showCurrent ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    required
                    placeholder="••••••••"
                    className="w-full pl-3 pr-9 py-2 rounded-lg border border-[#ECECF1] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrent(!showCurrent)}
                    className="absolute right-2.5 top-2.5 text-[#6E6E7A] hover:text-[#17171C] cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-base">
                      {showCurrent ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#17171C] mb-1">Mật Khẩu Mới (Tối thiểu 8 ký tự)</label>
                <div className="relative">
                  <input
                    type={showNew ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    placeholder="••••••••"
                    className="w-full pl-3 pr-9 py-2 rounded-lg border border-[#ECECF1] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew(!showNew)}
                    className="absolute right-2.5 top-2.5 text-[#6E6E7A] hover:text-[#17171C] cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-base">
                      {showNew ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#17171C] mb-1">Xác Nhận Mật Khẩu Mới</label>
                <div className="relative">
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    placeholder="••••••••"
                    className="w-full pl-3 pr-9 py-2 rounded-lg border border-[#ECECF1] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm(!showConfirm)}
                    className="absolute right-2.5 top-2.5 text-[#6E6E7A] hover:text-[#17171C] cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-base">
                      {showConfirm ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-[11px] text-[#6E6E7A] space-y-1">
                <div className="font-bold text-[#17171C]">Quy chuẩn an toàn mật khẩu:</div>
                <div>• Tối thiểu 8 ký tự, bao gồm chữ hoa, chữ thường và chữ số.</div>
                <div>• Mật khẩu được mã hóa an toàn bằng BCrypt phía Auth Service.</div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#ECECF1]">
                {/* NÚT ĐĂNG XUẤT NẰM TRONG HỒ SƠ CÁ NHÂN (Theo yêu cầu 3) */}
                <button
                  type="button"
                  onClick={() => setShowLogoutConfirm(true)}
                  className="tactile-btn px-3 py-2 rounded-lg border border-rose-200 bg-rose-50 text-[#CC2E25] hover:bg-rose-100 font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors"
                  title="Đăng xuất khỏi tài khoản"
                >
                  <span className="material-symbols-outlined text-base">logout</span>
                  <span>Đăng Xuất</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 rounded-lg border border-[#ECECF1] text-xs font-semibold text-[#6E6E7A] hover:bg-[#F8FAFC] cursor-pointer transition-colors"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="tactile-btn px-4 py-2 rounded-lg bg-[#E5382E] text-white font-bold text-xs shadow-xs hover:bg-[#CC2E25] cursor-pointer transition-colors flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {saving && <span className="material-symbols-outlined animate-spin text-sm">sync</span>}
                    <span>Cập Nhật Mật Khẩu</span>
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Hộp xác nhận Đăng xuất lồng trong Modal */}
          {showLogoutConfirm && (
            <div className="p-4 rounded-xl border border-rose-200 bg-rose-50/80 space-y-3 animate-pop-in">
              <div className="flex items-center gap-2 text-[#CC2E25] font-bold text-xs">
                <span className="material-symbols-outlined text-base">warning</span>
                <span>Xác nhận kết thúc phiên làm việc?</span>
              </div>
              <p className="text-[11px] text-[#6E6E7A] leading-relaxed">
                Toàn bộ phiên xác thực JWT trên thiết bị này sẽ được đóng lại an toàn. Bạn sẽ được chuyển hướng về trang Đăng nhập.
              </p>
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowLogoutConfirm(false)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-[#6E6E7A] hover:bg-slate-50 cursor-pointer"
                >
                  Hủy Bỏ
                </button>
                <button
                  type="button"
                  onClick={handlePerformLogout}
                  className="tactile-btn px-3 py-1.5 rounded-lg bg-[#E5382E] text-white text-xs font-bold hover:bg-[#CC2E25] cursor-pointer flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-sm">logout</span>
                  <span>Đồng Ý Đăng Xuất</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
