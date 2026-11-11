import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { tokenStorage } from '../../api/axiosClientApi';
import { useAuth } from '../../hooks';
import {
  extractRolesFromToken,
  getRoleShortLabel,
  hasRequiredRole,
  PORTAL_ROUTE_CONFIG,
} from '../../utils/roleRouting';

/**
 * Dropdown chuyển đổi vai trò / không gian làm việc dựa STRICT theo role trong JWT Token.
 * Chỉ hiển thị và cho phép chuyển sang những trang tương ứng với role có trong token.
 */
export default function RoleSwitcher({
  currentRole,
  buttonLabel,
  onLogout,
  logoutLabel = 'Đăng xuất',
  buttonClassName = 'tactile-btn flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold rounded-xl border border-[#ECECF1] bg-white hover:bg-slate-50 text-[#17171C] transition-colors cursor-pointer shadow-2xs',
}) {
  const navigate = useNavigate();
  const { accessToken, user, roles: contextRoles } = useAuth();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  const storedToken = accessToken || tokenStorage.getAccessToken();
  const storedUser = user || tokenStorage.getCurrentUser();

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
    document.addEventListener('click', handleOutsideClick, true);
    return () => document.removeEventListener('click', handleOutsideClick, true);
  }, []);

  const handlePortalSwitch = (item) => {
    setOpen(false);
    if (!hasRequiredRole(effectiveRoles, [item.role])) {
      if (window.showToast) {
        window.showToast(
          'Từ chối quyền hạn',
          `Token hiện tại không có vai trò ${item.shortLabel} (${item.role}).`,
          'warning'
        );
      }
      return;
    }
    navigate(item.path);
  };

  const resolvedButtonLabel = buttonLabel || getRoleShortLabel(currentRole) || 'Đổi vai trò';
  const roleLabels =
    effectiveRoles.map(getRoleShortLabel).join(', ') || getRoleShortLabel(currentRole);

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
      >
        <span className="material-symbols-outlined text-base text-[#E5382E]">
          manage_accounts
        </span>
        <span className="hidden sm:inline">{resolvedButtonLabel}</span>
        <span className="material-symbols-outlined text-xs text-[#6E6E7A]">expand_more</span>
      </button>

      <div
        id="roleSwitcherMenu"
        className={`${
          open ? '' : 'hidden '
        }absolute right-0 mt-2 w-64 bg-white border border-[#ECECF1] rounded-2xl shadow-xl p-2 z-50 text-xs text-[#17171C]`}
      >
        <div className="px-2.5 py-1 text-[11px] text-[#6E6E7A] uppercase tracking-wider border-b border-slate-100 mb-1 font-bold">
          Chuyển đổi phân hệ làm việc
        </div>

        <Link
          to="/"
          onClick={() => setOpen(false)}
          className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-slate-50 text-[#17171C] transition-colors mb-1 font-medium"
        >
          <span className="material-symbols-outlined text-sm text-[#6E6E7A]">person_outline</span>
          <span>Khách vãng lai &amp; Khám phá</span>
        </Link>

        {allowedTargets.map((item) => (
          <button
            key={item.role}
            type="button"
            onClick={() => handlePortalSwitch(item)}
            className="w-full text-left flex items-center gap-2.5 p-2 rounded-xl hover:bg-slate-50 text-[#17171C] transition-colors mb-1 last:mb-0 font-medium cursor-pointer"
          >
            <span className={`material-symbols-outlined text-sm ${item.iconColor}`}>
              {item.icon}
            </span>
            <span>{item.label}</span>
          </button>
        ))}

        {allowedTargets.length === 0 && (
          <div className="mt-1 px-2.5 py-1.5 rounded-xl bg-slate-50 text-[11px] text-[#6E6E7A]">
            Quyền từ token: <strong className="text-[#17171C]">{roleLabels}</strong>
          </div>
        )}

        {onLogout && (
          <div className="border-t border-slate-100 mt-1 pt-1">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onLogout();
              }}
              className="w-full flex items-center gap-2.5 p-2 rounded-xl text-rose-600 hover:bg-rose-50 font-bold transition-colors cursor-pointer text-xs"
            >
              <span className="material-symbols-outlined text-sm">logout</span>
              <span>{logoutLabel}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
