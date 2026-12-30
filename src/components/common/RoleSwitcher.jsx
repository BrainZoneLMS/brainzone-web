import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { tokenStorage } from '../../api/axiosClientApi';
import { resolveAvatarUrl } from '../../api/auth-service';
import { useAuth } from '../../hooks';
import {
  extractRolesFromToken,
  getRoleShortLabel,
  hasRequiredRole,
  PORTAL_ROUTE_CONFIG,
} from '../../utils/roleRouting';

/**
 * Menu tài khoản gắn vào Avatar trên Header (chuẩn Coursera / Udemy):
 * Gộp Hồ sơ cá nhân, Bảo mật, Điều hướng học tập, Chuyển không gian (khi có từ 2 vai trò trở lên) và Đăng xuất.
 */
export default function RoleSwitcher({
  currentRole,
  displayName,
  subtitle,
  avatarBgClass = 'bg-[#E5382E]',
  onOpenProfile,
  onOpenSecurity,
  onLogout,
  logoutLabel = 'Đăng xuất',
  buttonClassName = 'tactile-btn flex items-center gap-2 p-1.5 sm:px-3 sm:py-1.5 rounded-xl border border-[#ECECF1] bg-[#F7F7F9] hover:bg-slate-100 text-[#17171C] transition-colors cursor-pointer',
}) {
  const navigate = useNavigate();
  const { isAuthenticated, accessToken, user, roles: contextRoles, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  const storedToken = accessToken || tokenStorage.getAccessToken();
  const storedUser = user || tokenStorage.getCurrentUser();
  const isLoggedIn = Boolean(isAuthenticated || storedToken || storedUser);

  const effectiveRoles = useMemo(() => {
    const tokenRoles = extractRolesFromToken(storedToken, storedUser);
    return tokenRoles.length > 0 ? tokenRoles : contextRoles;
  }, [storedToken, storedUser, contextRoles]);

  const allowedTargets = useMemo(
    () =>
      PORTAL_ROUTE_CONFIG.filter(
        (item) => item.role !== currentRole && effectiveRoles.includes(item.role)
      ),
    [currentRole, effectiveRoles]
  );

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleEsc = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('click', handleOutsideClick, true);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('click', handleOutsideClick, true);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const handlePortalSwitch = (item) => {
    setOpen(false);
    if (!hasRequiredRole(effectiveRoles, [item.role])) {
      if (window.showToast) {
        window.showToast(
          'Không đủ quyền truy cập',
          `Tài khoản của bạn chưa được cấp quyền vào ${item.label}.`,
          'warning'
        );
      }
      return;
    }
    navigate(item.path);
  };

  const handleLogoutClick = async () => {
    setOpen(false);
    if (onLogout) {
      onLogout();
      return;
    }
    try {
      await logout?.();
    } catch {
      // ignore
    }
    navigate('/login');
  };

  const resolvedName =
    displayName || storedUser?.fullName || storedUser?.userName || getRoleShortLabel(currentRole) || 'Tài khoản';
  const resolvedRoleText = subtitle || getRoleShortLabel(currentRole) || 'Thành viên';
  const initials = resolvedName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join('') || 'U';
  const avatarSrc = storedUser?.avatarUrl ? resolveAvatarUrl(storedUser.avatarUrl) : null;

  if (!isLoggedIn) {
    return null;
  }

  return (
    <div className="relative" id="roleSwitcherContainer" ref={containerRef}>
      <button
        type="button"
        id="roleSwitcherBtn"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        className={buttonClassName}
        title="Tài khoản & điều hướng"
      >
        <div className={`w-8 h-8 rounded-full ${avatarBgClass} text-white flex items-center justify-center font-bold text-xs overflow-hidden shrink-0`}>
          {avatarSrc ? (
            <img src={avatarSrc} alt={resolvedName} className="w-full h-full object-cover" />
          ) : (
            initials
          )}
        </div>
        <div className="hidden sm:flex flex-col text-left min-w-0 max-w-[140px]">
          <span className="text-xs sm:text-sm font-bold text-[#17171C] truncate leading-tight">
            {resolvedName}
          </span>
          {subtitle && (
            <span className="text-[10px] text-[#6E6E7A] font-medium truncate leading-none mt-0.5">
              {resolvedRoleText}
            </span>
          )}
        </div>
        <span className="material-symbols-outlined text-base text-[#6E6E7A]">expand_more</span>
      </button>

      <div
        id="roleSwitcherMenu"
        className={`${
          open ? '' : 'hidden '
        }absolute right-0 mt-2 w-64 bg-white border border-[#ECECF1] rounded-2xl shadow-xl p-2 z-50 text-xs text-[#17171C]`}
      >
        <div className="px-3 py-2 border-b border-slate-100 mb-1">
          <div className="font-bold text-sm text-[#0E1424] truncate">{resolvedName}</div>
          <div className="text-[11px] text-[#6E6E7A] truncate">
            {storedUser?.email || resolvedRoleText}
          </div>
        </div>

        {(onOpenProfile || onOpenSecurity) && (
          <div className="space-y-0.5 pb-1 mb-1 border-b border-slate-100">
            {onOpenProfile && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onOpenProfile();
                }}
                className="w-full text-left flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-50 text-[#17171C] font-medium transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-base text-[#6E6E7A]">person</span>
                <span>Hồ sơ cá nhân</span>
              </button>
            )}
            {onOpenSecurity && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onOpenSecurity();
                }}
                className="w-full text-left flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-50 text-[#17171C] font-medium transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-base text-[#6E6E7A]">lock</span>
                <span>Bảo mật &amp; mật khẩu</span>
              </button>
            )}
          </div>
        )}

        <div className="space-y-0.5">
          <Link
            to="/"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-50 text-[#17171C] transition-colors font-medium"
          >
            <span className="material-symbols-outlined text-base text-[#6E6E7A]">home</span>
            <span>Trang chủ</span>
          </Link>
          <Link
            to="/courses"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-50 text-[#17171C] transition-colors font-medium"
          >
            <span className="material-symbols-outlined text-base text-[#6E6E7A]">explore</span>
            <span>Khám phá khóa học</span>
          </Link>
        </div>

        {allowedTargets.length > 0 && (
          <div className="border-t border-slate-100 mt-1 pt-1 space-y-0.5">
            <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#6E6E7A]">
              Chuyển không gian
            </div>
            {allowedTargets.map((item) => (
              <button
                key={item.role}
                type="button"
                onClick={() => handlePortalSwitch(item)}
                className="w-full text-left flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-50 text-[#17171C] transition-colors font-medium cursor-pointer"
              >
                <span className={`material-symbols-outlined text-base ${item.iconColor}`}>
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        )}

        <div className="border-t border-slate-100 mt-1 pt-1">
          <button
            type="button"
            onClick={handleLogoutClick}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-rose-600 hover:bg-rose-50 font-bold transition-colors cursor-pointer text-xs"
          >
            <span className="material-symbols-outlined text-base">logout</span>
            <span>{logoutLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
