import React, { useEffect, useRef } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { tokenStorage } from '../../api/axiosClientApi';
import { useAuth } from '../../hooks';
import {
  extractRolesFromToken,
  getRoleRedirectPath,
  getRoleShortLabel,
  hasRequiredRole,
} from '../../utils/roleRouting';

/**
 * Guard bảo vệ route theo vai trò thực sự bên trong JWT Token.
 * - Chưa có accessToken -> điều hướng về /login (trừ chế độ preview=1 nếu được bật)
 * - Có token nhưng role trong token không khớp allowedRoles -> điều hướng đúng portal của role đó
 */
export default function RequireRoleRoute({
  allowedRoles = [],
  allowPreviewQuery = false,
  children,
}) {
  const location = useLocation();
  const { accessToken, user, roles: contextRoles, loading } = useAuth();
  const notifiedKeyRef = useRef('');

  const storedToken = accessToken || tokenStorage.getAccessToken();
  const storedUser = user || tokenStorage.getCurrentUser();

  const searchParams = new URLSearchParams(location.search);
  const isPreviewMode = allowPreviewQuery && (searchParams.get('preview') === '1' || Boolean(searchParams.get('courseId')));

  const tokenRoles = extractRolesFromToken(storedToken, storedUser);
  const effectiveRoles = tokenRoles.length > 0 ? tokenRoles : contextRoles;
  const isAuthorized = hasRequiredRole(effectiveRoles, allowedRoles);
  const isResolvingRoles = Boolean(storedToken) && effectiveRoles.length === 0 && loading;

  const targetRedirectPath = getRoleRedirectPath(effectiveRoles);
  const safeRedirectPath =
    targetRedirectPath === location.pathname ? '/login' : targetRedirectPath;

  useEffect(() => {
    if (isPreviewMode || isResolvingRoles) return;

    if (!storedToken) {
      const key = `unauth:${location.pathname}`;
      if (notifiedKeyRef.current !== key) {
        notifiedKeyRef.current = key;
        if (window.showToast) {
          window.showToast(
            'Yêu cầu xác thực',
            'Vui lòng đăng nhập để truy cập trang này.',
            'warning'
          );
        }
      }
      return;
    }

    if (!isAuthorized) {
      const key = `denied:${location.pathname}:${effectiveRoles.join(',')}`;
      if (notifiedKeyRef.current !== key) {
        notifiedKeyRef.current = key;
        const roleSummary = effectiveRoles.map(getRoleShortLabel).join(', ') || 'Chưa xác định';
        if (window.showToast) {
          window.showToast(
            'Điều hướng theo vai trò token',
            `Tài khoản với vai trò (${roleSummary}) sẽ được chuyển về đúng không gian làm việc.`,
            'warning'
          );
        }
      }
    }
  }, [
    isPreviewMode,
    isResolvingRoles,
    storedToken,
    isAuthorized,
    location.pathname,
    effectiveRoles,
  ]);

  if (isPreviewMode) {
    return children;
  }

  if (!storedToken) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (isResolvingRoles) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F6F8FB] text-[#6E6E7A] text-sm font-semibold">
        Đang xác thực quyền truy cập từ token...
      </div>
    );
  }

  if (!isAuthorized) {
    return <Navigate to={safeRedirectPath} replace />;
  }

  return children;
}
