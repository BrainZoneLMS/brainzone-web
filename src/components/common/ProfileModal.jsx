import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks';
import { userController, resolveAvatarUrl } from '../../api/auth-service';
import { tokenStorage } from '../../api/axiosClientApi';

/**
 * Component Modal Hồ Sơ Cá Nhân & Cài Đặt Bảo Mật dùng chung cho tất cả vai trò:
 * Admin, Instructor, Student (không phân biệt trường dữ liệu).
 *
 * Quy chuẩn API:
 * - Lấy profile: GET /api/v1/user/me qua userController.getMe()
 * - Cập nhật profile (bao gồm ảnh đại diện): PATCH /api/v1/user/me qua userController.updateMe()
 * - Đổi mật khẩu: POST /api/v1/user/me/change-password qua userController.changePassword()
 */
export default function ProfileModal({
  isOpen,
  onClose,
  initialTab = 'info',
  user: initialUserProp,
  onSave,
  onLogout
}) {
  const navigate = useNavigate();
  const { user: authUser, updateProfile, logout } = useAuth();
  const currentUser = initialUserProp || authUser;

  // Tabs: 'info' (Hồ sơ cá nhân) | 'security' (Bảo mật & Đổi mật khẩu)
  const [activeTab, setActiveTab] = useState(initialTab);

  // Thông tin hồ sơ (GET /api/v1/user/me & PATCH /api/v1/user/me)
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [avatarObjectKey, setAvatarObjectKey] = useState('');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const fileInputRef = useRef(null);
  const previewUrlRef = useRef('');
  const currentUserRef = useRef(currentUser);
  currentUserRef.current = currentUser;

  // Metadata hệ thống
  const [userId, setUserId] = useState('');
  const [roles, setRoles] = useState([]);
  const [status, setStatus] = useState('ACTIVE');
  const [createdAt, setCreatedAt] = useState(null);
  const [lastLoginAt, setLastLoginAt] = useState(null);
  const [copiedId, setCopiedId] = useState(false);

  // Form Đổi mật khẩu (POST /api/v1/user/me/change-password)
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Trạng thái thao tác
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [infoError, setInfoError] = useState('');
  const [pwdError, setPwdError] = useState('');
  const [pwdSuccess, setPwdSuccess] = useState('');
  const [avatarLoadError, setAvatarLoadError] = useState(false);

  // Đồng bộ và tải dữ liệu từ GET /api/v1/user/me mỗi khi modal được mở
  useEffect(() => {
    if (!isOpen) return;

    setActiveTab(initialTab);
    setInfoError('');
    setPwdError('');
    setPwdSuccess('');
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setUploadingAvatar(false);
    setAvatarLoadError(false);

    // 1. Khởi tạo dữ liệu từ currentUser có sẵn trong context/prop
    const snapshotUser = currentUserRef.current;
    if (snapshotUser) {
      setFullName(snapshotUser.fullName || '');
      setEmail(snapshotUser.email || '');
      setPhone(snapshotUser.phoneNumber || snapshotUser.phone || '');
      setBio(snapshotUser.bio || '');
      setUserId(snapshotUser.userId || snapshotUser.id || '');
      setRoles(
        Array.isArray(snapshotUser.roles)
          ? snapshotUser.roles
          : snapshotUser.roles
          ? Array.from(snapshotUser.roles)
          : ['ROLE_STUDENT']
      );
      setStatus(snapshotUser.status || 'ACTIVE');
      setCreatedAt(snapshotUser.createdAt || null);
      setLastLoginAt(snapshotUser.lastLoginAt || null);
      setAvatarUrl(snapshotUser.avatarUrl || '');
      setAvatarObjectKey(snapshotUser.avatarObjectKey || '');
    }

    // 2. Luôn gọi API GET /api/v1/user/me để tải hồ sơ mới nhất từ CSDL Auth Service
    setLoading(true);
    userController
      .getMe()
      .then((res) => {
        const data = res?.data || res;
        if (data) {
          if (data.fullName !== undefined) setFullName(data.fullName || '');
          if (data.email !== undefined) setEmail(data.email || '');
          if (data.phoneNumber !== undefined || data.phone !== undefined) {
            setPhone(data.phoneNumber || data.phone || '');
          }
          if (data.bio !== undefined) setBio(data.bio || '');
          if (data.avatarUrl !== undefined) {
            setAvatarUrl(data.avatarUrl || '');
          }
          if (data.avatarObjectKey !== undefined) {
            setAvatarObjectKey(data.avatarObjectKey || '');
          }
          if (data.userId || data.id) setUserId(data.userId || data.id);
          if (data.roles) {
            setRoles(Array.isArray(data.roles) ? data.roles : Array.from(data.roles));
          }
          if (data.status) setStatus(data.status);
          if (data.createdAt) setCreatedAt(data.createdAt);
          if (data.lastLoginAt) setLastLoginAt(data.lastLoginAt);
        }
      })
      .catch((err) => {
        console.warn('Không thể làm mới hồ sơ từ GET /api/v1/user/me:', err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  // Xác định thông tin vai trò người dùng
  const isAdmin = roles.some((r) => String(r).toUpperCase().includes('ADMIN'));
  const isInstructor = roles.some((r) => String(r).toUpperCase().includes('INSTRUCTOR'));
  const roleTitle = isAdmin ? 'Quản Trị Viên' : isInstructor ? 'Giảng Viên' : 'Học Viên';
  const roleBadgeClass = isAdmin
    ? 'bg-amber-50 text-amber-800 border-amber-200'
    : isInstructor
    ? 'bg-indigo-50 text-indigo-800 border-indigo-200'
    : 'bg-emerald-50 text-emerald-800 border-emerald-200';

  const displayName = fullName || currentUser?.fullName || (email ? email.split('@')[0] : 'BZ');
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .slice(-2)
    .join('')
    .toUpperCase() || 'BZ';

  // Sao chép UUID người dùng
  const handleCopyUserId = () => {
    if (!userId) return;
    navigator.clipboard?.writeText(String(userId));
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
    if (window.showToast) {
      window.showToast('Đã sao chép', 'Mã định danh tài khoản (UUID) đã được lưu vào bộ nhớ tạm.', 'info');
    }
  };

  // Xử lý chọn file ảnh từ thư mục máy tính và tải trực tiếp lên MinIO S3 bằng Pre-signed URL
  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Reset input để cho phép người dùng chọn lại cùng 1 file nếu cần
    e.target.value = '';

    // 1. Kiểm tra định dạng đuôi file hợp lệ (.jpg, .jpeg, .png, .webp, .gif)
    const allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
    const fileName = file.name.toLowerCase();
    const hasValidExt = allowedExtensions.some((ext) => fileName.endsWith(ext));
    const hasValidMime = file.type ? file.type.startsWith('image/') : true;

    if (!hasValidExt || !hasValidMime) {
      setInfoError('Định dạng file không hợp lệ. Vui lòng chọn ảnh JPG, PNG, WEBP hoặc GIF.');
      return;
    }

    // 2. Kiểm tra giới hạn dung lượng file (tối đa 5MB)
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      setInfoError('Dung lượng ảnh vượt quá 5MB. Vui lòng chọn ảnh có kích thước nhỏ hơn.');
      return;
    }

    setInfoError('');
    setAvatarLoadError(false);
    setUploadingAvatar(true);

    // Hiển thị ngay ảnh preview tạm thời qua ObjectURL
    const previewUrl = URL.createObjectURL(file);
    previewUrlRef.current = previewUrl;
    setAvatarUrl(previewUrl);

    try {
      // Gọi API: Xin Pre-signed URL từ Backend và PUT trực tiếp file lên MinIO S3
      const result = await userController.uploadAvatarViaPresignedUrl(file);
      const publicAvatarUrl = result?.avatarUrl || '';
      const key = result?.objectKey || '';

      if (publicAvatarUrl) {
        setAvatarUrl(publicAvatarUrl);
      }
      if (key) {
        setAvatarObjectKey(key);
      }

      if (window.showToast) {
        window.showToast(
          'Tải ảnh lên MinIO thành công',
          'Ảnh đại diện đã được lưu vào kho MinIO S3. Nhấn "Lưu Thay Đổi" để cập nhật hồ sơ.',
          'success'
        );
      }
    } catch (err) {
      console.error('Lỗi upload avatar lên MinIO:', err);
      const serverMessage =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        'Có lỗi xảy ra khi tải ảnh lên kho lưu trữ MinIO S3.';

      setInfoError(
        `Không thể tải ảnh (${serverMessage}). Vui lòng đảm bảo container MinIO S3 (port 9000, bucket lms-docs) và Auth Service đang hoạt động.`
      );
      // Khôi phục avatar cũ nếu upload thất bại
      setAvatarUrl(currentUser?.avatarUrl || '');
      setAvatarObjectKey(currentUser?.avatarObjectKey || '');
    } finally {
      setUploadingAvatar(false);
    }
  };

  // Xóa ảnh đại diện
  const handleRemoveAvatar = () => {
    previewUrlRef.current = '';
    setAvatarUrl('');
    setAvatarObjectKey('');
  };

  // Xử lý lưu thông tin cá nhân (chỉ dùng PATCH /api/v1/user/me)
  const handleSubmitProfile = async (e) => {
    e.preventDefault();
    setInfoError('');

    const cleanName = fullName.trim();
    if (!cleanName || cleanName.length < 2) {
      setInfoError('Họ và tên không được để trống và phải có ít nhất 2 ký tự.');
      return;
    }

    const cleanPhone = phone.trim();
    if (cleanPhone && cleanPhone.length > 20) {
      setInfoError('Số điện thoại không được vượt quá 20 ký tự.');
      return;
    }

    setSaving(true);
    try {
      // 1. Gọi trực tiếp API PATCH /api/v1/user/me (không qua API avatar riêng)
      const cleanAvatarUrl =
        avatarUrl && !avatarUrl.startsWith('blob:') && !avatarUrl.startsWith('data:')
          ? avatarUrl.trim()
          : null;
      const cleanObjectKey =
        avatarObjectKey && !avatarObjectKey.startsWith('blob:') && !avatarObjectKey.startsWith('data:')
          ? avatarObjectKey.trim()
          : null;
      const finalAvatarUrl = cleanAvatarUrl || (cleanObjectKey ? resolveAvatarUrl(cleanObjectKey) : null);
      const patchData = {
        fullName: cleanName,
        phoneNumber: cleanPhone,
        bio: bio.trim(),
        avatarObjectKey: cleanObjectKey || cleanAvatarUrl,
        avatarUrl: finalAvatarUrl
      };

      // 1. Cập nhật hồ sơ thông qua updateProfile của AuthContext
      // Hàm này gọi userController.updateMe(patchData), đồng bộ Auth state,
      // cập nhật tokenStorage và phát sự kiện toàn cục 'auth:profile-updated'.
      let updatedUser = null;
      if (updateProfile) {
        updatedUser = await updateProfile({
          fullName: cleanName,
          phoneNumber: cleanPhone,
          phone: cleanPhone,
          bio: bio.trim(),
          avatarObjectKey: cleanObjectKey || cleanAvatarUrl,
          avatarUrl: finalAvatarUrl
        });
      } else {
        const res = await userController.updateMe(patchData);
        updatedUser = res?.data || res;
      }

      // 2. Thông báo cho component cha (nếu có callback onSave) để cập nhật UI cục bộ
      if (onSave) {
        await onSave({
          fullName: cleanName,
          phoneNumber: cleanPhone,
          phone: cleanPhone,
          bio: bio.trim(),
          avatarObjectKey: cleanObjectKey || cleanAvatarUrl,
          avatarUrl: finalAvatarUrl,
          user: updatedUser
        });
      }

      if (window.showToast) {
        window.showToast(
          'Cập nhật thành công',
          'Hồ sơ cá nhân và ảnh đại diện đã được lưu vào hệ thống qua PATCH /user/me.',
          'success'
        );
      }

      onClose();
    } catch (err) {
      console.error('Lỗi cập nhật hồ sơ:', err);
      setInfoError(
        err?.response?.data?.message || err?.message || 'Có lỗi xảy ra khi cập nhật hồ sơ cá nhân.'
      );
    } finally {
      setSaving(false);
    }
  };

  // Xử lý đổi mật khẩu (POST /api/v1/user/me/change-password)
  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwdError('');
    setPwdSuccess('');

    if (!currentPassword) {
      setPwdError('Vui lòng nhập mật khẩu hiện tại.');
      return;
    }
    if (!newPassword || newPassword.length < 8) {
      setPwdError('Mật khẩu mới phải có độ dài tối thiểu từ 8 đến 100 ký tự.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdError('Xác nhận mật khẩu mới không khớp. Vui lòng kiểm tra lại.');
      return;
    }

    setChangingPassword(true);
    try {
      // Gọi API UserController: POST /api/v1/user/me/change-password
      await userController.changePassword({
        currentPassword,
        newPassword,
        confirmPassword
      });

      setPwdSuccess('Đổi mật khẩu thành công! Mật khẩu mới đã được cập nhật an toàn.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');

      if (window.showToast) {
        window.showToast(
          'Đổi mật khẩu thành công',
          'Mật khẩu tài khoản đã được cập nhật an toàn qua POST /user/me/change-password.',
          'success'
        );
      }
    } catch (err) {
      console.error('Lỗi đổi mật khẩu:', err);
      setPwdError(
        err?.response?.data?.message ||
        err?.message ||
        'Không thể đổi mật khẩu. Vui lòng kiểm tra lại mật khẩu hiện tại.'
      );
    } finally {
      setChangingPassword(false);
    }
  };

  // Xử lý đăng xuất
  const handleLogoutClick = async () => {
    const isConfirmed = window.confirm(`Bạn có chắc chắn muốn đăng xuất khỏi tài khoản ${roleTitle} không?`);
    if (!isConfirmed) return;

    setIsLoggingOut(true);
    try {
      if (onLogout) {
        await onLogout();
      } else if (logout) {
        await logout();
        navigate('/login');
      }
      onClose();
    } catch (err) {
      console.error('Lỗi khi đăng xuất:', err);
      onClose();
      navigate('/login');
    } finally {
      setIsLoggingOut(false);
    }
  };

  const formatDateTime = (dateStr) => {
    if (!dateStr) return 'Chưa ghi nhận';
    try {
      const d = new Date(dateStr);
      return d.toLocaleString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });
    } catch {
      return String(dateStr);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-pop-in">
      <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xl w-full max-w-xl p-6 space-y-4 max-h-[92vh] flex flex-col overflow-hidden">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[#EAECF0] shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-rose-50 text-[#D92D20] flex items-center justify-center border border-rose-100 shadow-2xs">
              <span className="material-symbols-outlined text-xl">manage_accounts</span>
            </span>
            <div>
              <h3 className="font-bold text-base text-[#101828]">
                {isAdmin ? 'Thông Tin Cá Nhân Quản Trị Viên' : 'Hồ Sơ Cá Nhân & Cài Đặt Bảo Mật'}
              </h3>
              <p className="text-[11px] text-[#667085]">
                Quản lý thông tin tài khoản ({roleTitle}), cập nhật profile & bảo mật đăng nhập
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-[#667085] hover:text-[#101828] p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
            title="Đóng"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1 p-1 bg-slate-100/80 rounded-xl border border-[#EAECF0] shrink-0">
          <button
            type="button"
            onClick={() => {
              setActiveTab('info');
              setInfoError('');
            }}
            className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
              activeTab === 'info'
                ? 'bg-white text-[#101828] shadow-2xs border border-[#EAECF0]'
                : 'text-[#667085] hover:text-[#101828]'
            }`}
          >
            <span className="material-symbols-outlined text-base text-[#D92D20]">badge</span>
            <span>Thông Tin Cá Nhân</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('security');
              setPwdError('');
              setPwdSuccess('');
            }}
            className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
              activeTab === 'security'
                ? 'bg-white text-[#101828] shadow-2xs border border-[#EAECF0]'
                : 'text-[#667085] hover:text-[#101828]'
            }`}
          >
            <span className="material-symbols-outlined text-base text-amber-600">lock_reset</span>
            <span>Bảo Mật & Đổi Mật Khẩu</span>
          </button>
        </div>

        {/* Status Indicators: Sync Loading & Errors */}
        {loading && (
          <div className="flex items-center justify-center gap-2 py-1.5 px-3 bg-slate-50 border border-slate-200 rounded-lg text-[#667085] text-xs shrink-0">
            <span className="material-symbols-outlined animate-spin text-base text-[#D92D20]">sync</span>
            <span>Đang đồng bộ hồ sơ từ GET /api/v1/user/me...</span>
          </div>
        )}

        {infoError && activeTab === 'info' && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2 shrink-0">
            <span className="material-symbols-outlined text-base text-[#D92D20]">error</span>
            <span>{infoError}</span>
          </div>
        )}

        {pwdError && activeTab === 'security' && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2 shrink-0">
            <span className="material-symbols-outlined text-base text-[#D92D20]">error</span>
            <span>{pwdError}</span>
          </div>
        )}

        {pwdSuccess && activeTab === 'security' && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 flex items-center gap-2 shrink-0">
            <span className="material-symbols-outlined text-base text-emerald-600">check_circle</span>
            <span>{pwdSuccess}</span>
          </div>
        )}

        {/* Scrollable Content Body */}
        <div className="overflow-y-auto pr-1 space-y-4 flex-1">
          
          {/* TAB 1: THÔNG TIN HỒ SƠ */}
          {activeTab === 'info' && (
            <form id="shared-profile-form" onSubmit={handleSubmitProfile} className="space-y-4 text-xs">
              
              {/* Profile Card Summary & Avatar Upload via MinIO Pre-signed URL */}
              <div className="p-4 rounded-xl bg-slate-50 border border-[#EAECF0] space-y-3">
                <div className="flex items-start sm:items-center gap-4">
                  {/* Avatar Container: hỗ trợ click trực tiếp để chọn ảnh từ máy */}
                  <div
                    onClick={() => !uploadingAvatar && fileInputRef.current?.click()}
                    className="relative group w-20 h-20 min-w-20 min-h-20 max-w-20 max-h-20 rounded-2xl bg-[#101828] text-white flex items-center justify-center font-bold text-xl shadow-xs shrink-0 overflow-hidden border-2 border-white ring-1 ring-[#EAECF0] cursor-pointer aspect-square"
                    style={{
                      width: '80px',
                      height: '80px',
                      minWidth: '80px',
                      maxWidth: '80px',
                      minHeight: '80px',
                      maxHeight: '80px'
                    }}
                    title="Nhấn để chọn ảnh mới từ thư mục máy tính"
                  >
                    {avatarUrl && !avatarLoadError ? (
                      <img
                        src={resolveAvatarUrl(avatarUrl)}
                        alt="Avatar Preview"
                        className="w-full h-full object-cover rounded-2xl block"
                        style={{
                          width: '100%',
                          height: '100%',
                          maxWidth: '100%',
                          maxHeight: '100%',
                          objectFit: 'cover'
                        }}
                        onError={() => {
                          if (previewUrlRef.current && avatarUrl !== previewUrlRef.current) {
                            setAvatarUrl(previewUrlRef.current);
                          } else {
                            setAvatarLoadError(true);
                          }
                        }}
                      />
                    ) : (
                      <span>{initials}</span>
                    )}

                    {/* Overlay hiển thị khi rê chuột hoặc đang upload */}
                    <div
                      className={`absolute inset-0 bg-black/55 backdrop-blur-[1px] flex flex-col items-center justify-center text-white transition-opacity ${
                        uploadingAvatar ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      {uploadingAvatar ? (
                        <span className="material-symbols-outlined animate-spin text-xl text-white">sync</span>
                      ) : (
                        <>
                          <span className="material-symbols-outlined text-lg">photo_camera</span>
                          <span className="text-[9px] font-medium mt-0.5">Đổi ảnh</span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Input File Ẩn (kích hoạt qua ref) */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".png,.jpg,.jpeg,.webp,.gif,image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleFileChange}
                    className="hidden"
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm text-[#101828] truncate">{fullName || 'Người dùng'}</span>
                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${roleBadgeClass}`}>
                        {roles.includes('ROLE_ADMIN')
                          ? 'ROLE_ADMIN'
                          : roles.includes('ROLE_INSTRUCTOR')
                          ? 'ROLE_INSTRUCTOR'
                          : 'ROLE_STUDENT'}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                        <span>{status}</span>
                      </span>
                    </div>

                    <div className="text-xs text-[#667085] truncate font-mono mt-0.5">{email}</div>

                    {/* Hàng nút thao tác tải ảnh */}
                    <div className="flex items-center gap-2 mt-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploadingAvatar}
                        className="tactile-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D0D5DD] bg-white hover:bg-slate-50 text-[11px] font-semibold text-[#344054] cursor-pointer transition-colors shadow-2xs disabled:opacity-60"
                      >
                        <span
                          className={`material-symbols-outlined text-sm text-[#D92D20] ${
                            uploadingAvatar ? 'animate-spin' : ''
                          }`}
                        >
                          {uploadingAvatar ? 'sync' : 'upload_file'}
                        </span>
                        <span>{uploadingAvatar ? 'Đang tải lên MinIO...' : 'Tải ảnh từ thư mục'}</span>
                      </button>

                      {avatarUrl && (
                        <button
                          type="button"
                          onClick={handleRemoveAvatar}
                          disabled={uploadingAvatar}
                          className="text-[11px] text-[#667085] hover:text-rose-600 cursor-pointer border-0 bg-transparent py-1 px-1.5 transition-colors disabled:opacity-50"
                        >
                          Xóa ảnh
                        </button>
                      )}

                      {userId && (
                        <button
                          type="button"
                          onClick={handleCopyUserId}
                          className="inline-flex items-center gap-1 text-[11px] text-[#667085] hover:text-[#101828] bg-white border border-[#D0D5DD] px-2 py-1 rounded-lg cursor-pointer transition-colors"
                          title="Sao chép UUID tài khoản"
                        >
                          <span className="material-symbols-outlined text-xs">
                            {copiedId ? 'check' : 'content_copy'}
                          </span>
                          <span className="font-mono text-[10px]">{copiedId ? 'Đã chép UUID' : 'Copy ID'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Trạng thái tải lên hoặc ghi chú định dạng */}
                {uploadingAvatar ? (
                  <div className="flex items-center gap-2 px-3 py-2 bg-indigo-50 border border-indigo-200 rounded-lg text-indigo-700 text-[11px] animate-fade-in">
                    <span className="material-symbols-outlined animate-spin text-sm text-indigo-600">sync</span>
                    <span>Đang sinh Pre-signed URL và đẩy trực tiếp ảnh đại diện lên MinIO S3...</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 text-[10px] text-[#667085] pt-0.5">
                    <span className="material-symbols-outlined text-xs text-[#98A2B3]">cloud_sync</span>
                    <span>
                      Hỗ trợ JPG, PNG, WEBP, GIF (tối đa 5MB). Tải trực tiếp lên MinIO S3 qua Pre-signed PUT URL bảo mật.
                    </span>
                  </div>
                )}
              </div>

              {/* Form Input Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-semibold text-[#101828] mb-1">
                    Họ và tên <span className="text-[#D92D20]">*</span>
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#EAECF0] text-xs bg-white text-[#101828] hover:border-[#D0D5DD] focus:border-[#D92D20] focus:ring-2 focus:ring-[#D92D20]/10 focus:outline-none transition-all placeholder-[#98A2B3]"
                    placeholder="Nhập họ và tên..."
                    required
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#101828] mb-1">Số điện thoại liên hệ</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#EAECF0] text-xs bg-white text-[#101828] hover:border-[#D0D5DD] focus:border-[#D92D20] focus:ring-2 focus:ring-[#D92D20]/10 focus:outline-none transition-all placeholder-[#98A2B3]"
                    placeholder="Ví dụ: 0912 345 678"
                  />
                </div>

                <div className="md:col-span-2">
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-semibold text-[#101828]">Email đăng nhập</label>
                    <span className="text-[10px] text-[#667085] bg-slate-100 px-2 py-0.5 rounded font-normal">
                      Cố định / Không thể thay đổi
                    </span>
                  </div>
                  <input
                    type="email"
                    value={email}
                    disabled
                    className="w-full px-3 py-2 rounded-lg border border-[#EAECF0] text-xs bg-slate-100 text-[#667085] cursor-not-allowed font-mono"
                  />
                </div>
              </div>

              {/* Tiểu sử & Giới thiệu */}
              <div>
                <label className="block font-semibold text-[#101828] mb-1">
                  Tiểu sử &amp; Giới thiệu bản thân (Bio)
                </label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={2}
                  maxLength={500}
                  className="w-full px-3 py-2 rounded-lg border border-[#EAECF0] text-xs bg-white text-[#101828] hover:border-[#D0D5DD] focus:border-[#D92D20] focus:ring-2 focus:ring-[#D92D20]/10 focus:outline-none transition-all placeholder-[#98A2B3] resize-none"
                  placeholder="Chia sẻ đôi nét về kinh nghiệm, vị trí hoặc sở thích học tập..."
                />
                <div className="flex justify-between items-center text-[10px] text-[#98A2B3] mt-0.5">
                  <span>Cập nhật trực tiếp qua API PATCH /api/v1/user/me</span>
                  <span>{bio.length}/500</span>
                </div>
              </div>

              {/* Siêu dữ liệu hệ thống */}
              <div className="p-3 bg-slate-50/80 rounded-xl border border-[#EAECF0] grid grid-cols-2 gap-2 text-[11px] text-[#667085]">
                <div>
                  <span className="text-[#98A2B3] block text-[10px]">Đăng nhập lần cuối:</span>
                  <span className="font-semibold text-[#344054] font-mono">{formatDateTime(lastLoginAt)}</span>
                </div>
                <div>
                  <span className="text-[#98A2B3] block text-[10px]">Ngày tạo tài khoản:</span>
                  <span className="font-semibold text-[#344054] font-mono">{formatDateTime(createdAt)}</span>
                </div>
              </div>
            </form>
          )}

          {/* TAB 2: BẢO MẬT & ĐỔI MẬT KHẨU */}
          {activeTab === 'security' && (
            <form id="shared-password-form" onSubmit={handleChangePassword} className="space-y-4 text-xs">
              <div className="p-3.5 bg-amber-50/70 border border-amber-200 rounded-xl text-amber-800 text-xs flex items-start gap-2.5">
                <span className="material-symbols-outlined text-amber-600 text-lg shrink-0 mt-0.5">shield</span>
                <div className="leading-relaxed">
                  <strong className="block font-semibold mb-0.5">Bảo vệ tài khoản {roleTitle}</strong>
                  <span>
                    Mật khẩu cần tối thiểu 8 ký tự, bao gồm chữ cái và số. Cập nhật trực tiếp qua API{' '}
                    <code>POST /api/v1/user/me/change-password</code>.
                  </span>
                </div>
              </div>

              {/* Mật khẩu hiện tại */}
              <div>
                <label className="block font-semibold text-[#101828] mb-1">
                  Mật khẩu hiện tại <span className="text-[#D92D20]">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showCurrentPassword ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    required
                    placeholder="Nhập mật khẩu hiện tại"
                    className="w-full pl-3 pr-10 py-2 rounded-lg border border-[#EAECF0] text-xs bg-white text-[#101828] hover:border-[#D0D5DD] focus:border-[#D92D20] focus:ring-2 focus:ring-[#D92D20]/10 focus:outline-none transition-all placeholder-[#98A2B3]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#98A2B3] hover:text-[#344054] p-1 border-0 bg-transparent cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-base">
                      {showCurrentPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Mật khẩu mới */}
              <div>
                <label className="block font-semibold text-[#101828] mb-1">
                  Mật khẩu mới (tối thiểu 8 ký tự) <span className="text-[#D92D20]">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    placeholder="Nhập mật khẩu mới"
                    className="w-full pl-3 pr-10 py-2 rounded-lg border border-[#EAECF0] text-xs bg-white text-[#101828] hover:border-[#D0D5DD] focus:border-[#D92D20] focus:ring-2 focus:ring-[#D92D20]/10 focus:outline-none transition-all placeholder-[#98A2B3]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#98A2B3] hover:text-[#344054] p-1 border-0 bg-transparent cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-base">
                      {showNewPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Xác nhận mật khẩu mới */}
              <div>
                <label className="block font-semibold text-[#101828] mb-1">
                  Xác nhận lại mật khẩu mới <span className="text-[#D92D20]">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    placeholder="Nhập lại chính xác mật khẩu mới"
                    className="w-full pl-3 pr-10 py-2 rounded-lg border border-[#EAECF0] text-xs bg-white text-[#101828] hover:border-[#D0D5DD] focus:border-[#D92D20] focus:ring-2 focus:ring-[#D92D20]/10 focus:outline-none transition-all placeholder-[#98A2B3]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#98A2B3] hover:text-[#344054] p-1 border-0 bg-transparent cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-base">
                      {showConfirmPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Nút gửi form đổi mật khẩu */}
              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={changingPassword || !currentPassword || !newPassword || !confirmPassword}
                  className="tactile-btn px-4 py-2 rounded-xl bg-[#101828] hover:bg-slate-800 text-white font-semibold text-xs shadow-xs cursor-pointer transition-colors flex items-center gap-1.5 disabled:opacity-50"
                >
                  {changingPassword ? (
                    <>
                      <span className="material-symbols-outlined animate-spin text-sm">sync</span>
                      <span>Đang cập nhật mật khẩu...</span>
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-sm text-emerald-400">lock</span>
                      <span>Cập Nhật Mật Khẩu</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between pt-3 border-t border-[#EAECF0] gap-2 shrink-0">
          <button
            type="button"
            onClick={handleLogoutClick}
            disabled={isLoggingOut}
            className="px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold text-xs flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <span className={`material-symbols-outlined text-base ${isLoggingOut ? 'animate-spin' : ''}`}>
              {isLoggingOut ? 'sync' : 'logout'}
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

            {activeTab === 'info' && (
              <button
                type="submit"
                form="shared-profile-form"
                disabled={saving}
                className="tactile-btn px-4 py-2 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white font-semibold text-xs shadow-xs cursor-pointer transition-colors flex items-center gap-1.5 disabled:opacity-50"
              >
                {saving && <span className="material-symbols-outlined animate-spin text-sm">sync</span>}
                <span>{saving ? 'Đang lưu...' : 'Lưu Thay Đổi'}</span>
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
