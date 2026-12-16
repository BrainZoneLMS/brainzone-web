import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import authService, { authController, userController, resolveAvatarUrl } from '../api/auth-service';
import { tokenStorage } from '../api/axiosClientApi';
import {
  extractRolesFromToken,
  getRoleRedirectPath as resolveRoleRedirectPath,
  hasRequiredRole,
} from '../utils/roleRouting';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => tokenStorage.getCurrentUser());
  const [accessToken, setAccessToken] = useState(() => tokenStorage.getAccessToken());
  const [loading, setLoading] = useState(false);
  const [authInitialized, setAuthInitialized] = useState(false);

  const isAuthenticated = Boolean(accessToken);
  const roles = useMemo(
    () => extractRolesFromToken(accessToken, user),
    [accessToken, user]
  );

  /**
   * Lấy profile thật của user từ API GET /api/v1/user/me
   */
  const fetchMe = useCallback(async () => {
    const token = tokenStorage.getAccessToken();
    const storedUser = tokenStorage.getCurrentUser();

    if (!token) {
      setUser(null);
      setAuthInitialized(true);
      return null;
    }

    try {
      setLoading(true);
      const res = await userController.getMe();
      const userData = res?.data || res;
      if (userData) {
        const cleanPhone = userData.phoneNumber || userData.phone || storedUser?.phoneNumber || storedUser?.phone || '';
        const baseUser = {
          ...storedUser,
          ...userData,
          phone: cleanPhone,
          phoneNumber: cleanPhone,
          isDemo: false
        };
        const tokenRoles = extractRolesFromToken(tokenStorage.getAccessToken() || token, baseUser);
        const mergedUser = { ...baseUser, roles: tokenRoles };
        setUser(mergedUser);
        tokenStorage.setCurrentUser(mergedUser);
        return mergedUser;
      }
      return userData;
    } catch (err) {
      console.warn('Không thể tải profile từ GET /api/v1/user/me:', err);
      return null;
    } finally {
      setLoading(false);
      setAuthInitialized(true);
    }
  }, []);

  // Khởi động đồng bộ profile khi app load
  useEffect(() => {
    if (tokenStorage.getAccessToken()) {
      fetchMe();
    } else {
      setAuthInitialized(true);
    }

    // Lắng nghe sự kiện hết phiên từ axiosClientApi
    const handleSessionExpired = () => {
      setUser(null);
      setAccessToken(null);
      tokenStorage.clearSession();
      if (window.showToast) {
        window.showToast('Phiên hết hạn', 'Phiên đăng nhập đã kết thúc. Vui lòng đăng nhập lại.', 'warning');
      }
    };

    // Lắng nghe cập nhật profile từ common.js hoặc các form con
    const handleProfileUpdated = (e) => {
      if (e?.detail) {
        setUser((prev) => {
          const updated = { ...prev, ...e.detail };
          const tokenRoles = extractRolesFromToken(tokenStorage.getAccessToken(), updated);
          const synced = tokenRoles.length > 0 ? { ...updated, roles: tokenRoles } : updated;
          tokenStorage.setCurrentUser(synced);
          return synced;
        });
      } else {
        fetchMe();
      }
    };

    const handleTokenRefreshed = (e) => {
      const nextToken = e?.detail?.accessToken || tokenStorage.getAccessToken();
      if (nextToken) {
        setAccessToken((prevToken) => (prevToken === nextToken ? prevToken : nextToken));
        const tokenRoles = extractRolesFromToken(nextToken, tokenStorage.getCurrentUser());
        if (tokenRoles.length > 0) {
          setUser((prev) => {
            if (!prev) return prev;
            const prevRoles = Array.isArray(prev.roles) ? prev.roles : [];
            const sameRoles =
              prevRoles.length === tokenRoles.length &&
              prevRoles.every((role, idx) => role === tokenRoles[idx]);
            if (sameRoles) return prev;
            const nextUser = { ...prev, roles: tokenRoles };
            tokenStorage.setCurrentUser(nextUser);
            return nextUser;
          });
        }
      }
    };

    window.addEventListener('auth:session-expired', handleSessionExpired);
    window.addEventListener('auth:profile-updated', handleProfileUpdated);
    window.addEventListener('auth:token-refreshed', handleTokenRefreshed);
    return () => {
      window.removeEventListener('auth:session-expired', handleSessionExpired);
      window.removeEventListener('auth:profile-updated', handleProfileUpdated);
      window.removeEventListener('auth:token-refreshed', handleTokenRefreshed);
    };
  }, [fetchMe]);

  /**
   * Đăng nhập người dùng qua API Backend thật POST /api/v1/auth/login và GET /api/v1/user/me
   */
  const login = async ({ email, password }) => {
    setLoading(true);
    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanPassword = (password || '').trim();

    try {
      // Gọi API Backend xác thực POST /api/v1/auth/login
      const res = await authController.login({
        email: cleanEmail,
        password: cleanPassword,
        authType: 'EMAIL_PASSWORD'
      });
      const data = res?.data || res;

      // Xử lý luồng yêu cầu xác thực 2 bước (MFA OTP) cho vai trò INSTRUCTOR & ADMIN
      if (data?.tokenType === 'MFA_REQUIRED' || data?.mfaRequired || data?.requiresMfa) {
        const mfaRoles = Array.isArray(data.user?.roles)
          ? Array.from(data.user.roles)
          : (Array.isArray(data.roles) ? Array.from(data.roles) : []);
        return {
          mfaRequired: true,
          email: cleanEmail,
          user: data.user || data,
          roles: mfaRoles,
          data
        };
      }

      const finalAccessToken = data?.accessToken || data?.token || data?.access_token;
      if (!finalAccessToken) {
        throw new Error('Dữ liệu phản hồi đăng nhập không hợp lệ từ server');
      }

      setAccessToken(finalAccessToken);

      const tokenRoles = extractRolesFromToken(finalAccessToken, { roles: data.roles || data.user?.roles });
      const resolvedRoles = tokenRoles.length > 0 ? tokenRoles : ['ROLE_STUDENT'];

      // Lưu thông tin người dùng thực (isDemo = false) với vai trò chuẩn hóa từ token
      const initialUser = {
        userId: data.userId || data.user?.userId,
        status: data.status || data.user?.status || 'ACTIVE',
        roles: resolvedRoles,
        lastLoginAt: data.lastLoginAt,
        email: cleanEmail,
        fullName: data.user?.fullName || data.fullName || '',
        isDemo: false
      };

      setUser(initialUser);
      tokenStorage.saveSession({
        accessToken: finalAccessToken,
        refreshToken: data.refreshToken || data.refresh_token,
        user: initialUser
      });

      // Tải profile chi tiết ngay lập tức từ GET /api/v1/user/me
      let finalRoles = resolvedRoles;
      try {
        const fullProfile = await userController.getMe();
        if (fullProfile) {
          const profileData = fullProfile.data || fullProfile;
          const mergedBase = { ...initialUser, ...profileData, isDemo: false };
          const refreshedTokenRoles = extractRolesFromToken(finalAccessToken, mergedBase);
          finalRoles = refreshedTokenRoles.length > 0 ? refreshedTokenRoles : resolvedRoles;
          const mergedUser = { ...mergedBase, roles: finalRoles };
          setUser(mergedUser);
          tokenStorage.setCurrentUser(mergedUser);
        }
      } catch (profileErr) {
        console.warn('Lỗi lấy profile chi tiết sau login:', profileErr);
      }

      return {
        data,
        roles: finalRoles,
        isDemo: false
      };
    } finally {
      setLoading(false);
    }
  };

  /**
   * Đăng ký tài khoản học viên mới
   * POST /api/v1/auth/register
   */
  const register = async ({ fullName, email, password, confirmPassword, captchaId, captchaAnswer }) => {
    setLoading(true);
    try {
      const res = await authController.register({
        fullName,
        email,
        password,
        confirmPassword,
        captchaId,
        captchaAnswer
      });
      return res?.data || res;
    } finally {
      setLoading(false);
    }
  };

  /**
   * Xác thực mã OTP đăng nhập bước 2 (MFA) cho Giảng viên & Quản trị viên
   * POST /api/v1/auth/verify-otp với otpType = 'LOGIN_MFA'
   * Trả về session hợp lệ và lưu vào tokenStorage
   */
  const verifyLoginMfa = async ({ email, otp }) => {
    setLoading(true);
    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanOtp = (otp || '').toString().trim();

    try {
      const res = await authController.verifyOtp({
        email: cleanEmail,
        otp: cleanOtp,
        otpType: 'LOGIN_MFA'
      });

      // Backend trả về ApiResponse<OtpVerifyResponse> với OtpVerifyResponse.data = LoginResponse
      const responseData = res?.data !== undefined ? res.data : res;
      const loginData = responseData?.data !== undefined ? responseData.data : responseData;

      const finalAccessToken =
        loginData?.accessToken ||
        loginData?.token ||
        loginData?.access_token ||
        responseData?.accessToken ||
        responseData?.token;
      const finalRefreshToken =
        loginData?.refreshToken ||
        loginData?.refresh_token ||
        responseData?.refreshToken;

      if (!finalAccessToken) {
        throw new Error('Không nhận được mã truy cập (accessToken) sau khi xác thực OTP');
      }

      setAccessToken(finalAccessToken);

      const rawRoles = loginData?.roles || loginData?.user?.roles || responseData?.roles || responseData?.user?.roles;
      const tokenRoles = extractRolesFromToken(finalAccessToken, { roles: rawRoles });
      const resolvedRoles = tokenRoles.length > 0
        ? tokenRoles
        : (Array.isArray(rawRoles) ? Array.from(rawRoles) : ['ROLE_INSTRUCTOR']);

      const initialUser = {
        userId: loginData?.userId || loginData?.user?.userId || responseData?.userId,
        status: loginData?.status || loginData?.user?.status || 'ACTIVE',
        roles: resolvedRoles,
        lastLoginAt: loginData?.lastLoginAt || new Date().toISOString(),
        email: cleanEmail,
        fullName: loginData?.user?.fullName || loginData?.fullName || '',
        isDemo: false
      };

      setUser(initialUser);
      tokenStorage.saveSession({
        accessToken: finalAccessToken,
        refreshToken: finalRefreshToken,
        user: initialUser
      });

      // Tải profile chi tiết ngay lập tức từ GET /api/v1/user/me
      let finalRoles = resolvedRoles;
      try {
        const fullProfile = await userController.getMe();
        if (fullProfile) {
          const profileData = fullProfile.data || fullProfile;
          const mergedBase = { ...initialUser, ...profileData, isDemo: false };
          const refreshedTokenRoles = extractRolesFromToken(finalAccessToken, mergedBase);
          finalRoles = refreshedTokenRoles.length > 0 ? refreshedTokenRoles : resolvedRoles;
          const mergedUser = { ...mergedBase, roles: finalRoles };
          setUser(mergedUser);
          tokenStorage.setCurrentUser(mergedUser);
        }
      } catch (profileErr) {
        console.warn('Lỗi lấy profile chi tiết sau khi verify login MFA:', profileErr);
      }

      return {
        data: loginData,
        roles: finalRoles,
        isDemo: false
      };
    } finally {
      setLoading(false);
    }
  };

  /**
   * Xác thực mã OTP kích hoạt tài khoản học viên mới sau khi đăng ký
   * POST /api/v1/auth/verify-otp với otpType = 'REGISTER'
   */
  const verifyRegisterOtp = async ({ email, otp }) => {
    setLoading(true);
    try {
      const res = await authController.verifyOtp({
        email: (email || '').trim().toLowerCase(),
        otp: (otp || '').toString().trim(),
        otpType: 'REGISTER'
      });
      return res?.data !== undefined ? res.data : res;
    } finally {
      setLoading(false);
    }
  };

  /**
   * Yêu cầu gửi lại mã OTP qua email (cooldown 60s phía server)
   * POST /api/v1/auth/resend-otp
   */
  const resendOtp = async ({ email, otpType = 'REGISTER' }) => {
    return authController.resendOtp({ email, otpType });
  };

  /**
   * Đăng xuất người dùng
   * POST /api/v1/auth/logout
   */
  const logout = async (allSessions = false) => {
    setLoading(true);
    try {
      await authController.logout({ allSessions });
    } catch (err) {
      console.warn('Lỗi gọi API logout, tiến hành xóa phiên local:', err);
    } finally {
      tokenStorage.clearSession();
      setUser(null);
      setAccessToken(null);
      setLoading(false);
    }
  };

  /**
   * Cập nhật hồ sơ cá nhân của người dùng hiện tại (UserController):
   * Không dùng API avatar riêng, gửi trực tiếp qua PATCH /api/v1/user/me:
   * - Họ tên (fullName), tên tài khoản (userName), số điện thoại (phoneNumber), tiểu sử (bio), khóa/đường dẫn ảnh (avatarObjectKey)
   * @param {{ fullName?: string, userName?: string, bio?: string, avatarObjectKey?: string, avatarUrl?: string, phone?: string, phoneNumber?: string }} data
   */
  const updateProfile = async ({ fullName, userName, bio, avatarObjectKey, avatarUrl, phone, phoneNumber } = {}) => {
    setLoading(true);
    try {
      const hasPhoneUpdate = phoneNumber !== undefined || phone !== undefined;
      const cleanPhone = hasPhoneUpdate
        ? String((phoneNumber !== undefined ? phoneNumber : phone) ?? '').trim()
        : undefined;
      const hasAvatarUpdate = avatarObjectKey !== undefined || avatarUrl !== undefined;
      const cleanAvatar = avatarObjectKey !== undefined ? avatarObjectKey : avatarUrl;

      let latestUserResponse = null;

      try {
        // Gửi duy nhất PATCH /api/v1/user/me để cập nhật toàn bộ thông tin profile
        const patchData = {};
        if (fullName !== undefined) patchData.fullName = fullName.trim();
        if (userName !== undefined) patchData.userName = userName.trim();
        if (bio !== undefined) patchData.bio = bio.trim();
        if (cleanPhone !== undefined) patchData.phoneNumber = cleanPhone;
        if (hasAvatarUpdate) patchData.avatarObjectKey = cleanAvatar;

        if (Object.keys(patchData).length > 0) {
          const profileRes = await userController.updateMe(patchData);
          latestUserResponse = profileRes?.data || profileRes;
        }
      } catch (apiErr) {
        throw apiErr;
      }

      // 3. Hợp nhất dữ liệu mới nhất vào state user và tokenStorage
      if (latestUserResponse) {
        const tokenRoles = extractRolesFromToken(tokenStorage.getAccessToken(), latestUserResponse);
        const resolvedPhone = latestUserResponse.phoneNumber || latestUserResponse.phone || cleanPhone || user?.phone || '';
        const merged = {
          ...user,
          ...latestUserResponse,
          phone: resolvedPhone,
          phoneNumber: resolvedPhone,
          roles: tokenRoles.length > 0 ? tokenRoles : user?.roles,
          isDemo: false
        };
        setUser(merged);
        tokenStorage.setCurrentUser(merged);
        window.dispatchEvent(new CustomEvent('auth:profile-updated', { detail: merged }));
        return merged;
      }

      return user;
    } finally {
      setLoading(false);
    }
  };

  /**
   * Tính toán đường dẫn điều hướng theo vai trò từ JWT token (Role-based Routing)
   */
  const getRoleRedirectPath = useCallback(
    (inputRoles) => {
      const targetRoles =
        inputRoles && (!Array.isArray(inputRoles) || inputRoles.length > 0)
          ? inputRoles
          : roles.length > 0
          ? roles
          : extractRolesFromToken(tokenStorage.getAccessToken(), tokenStorage.getCurrentUser());
      return resolveRoleRedirectPath(targetRoles);
    },
    [roles]
  );

  const hasRole = useCallback(
    (requiredRoles) => hasRequiredRole(roles, Array.isArray(requiredRoles) ? requiredRoles : [requiredRoles]),
    [roles]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken,
        isAuthenticated,
        roles,
        loading,
        authInitialized,
        login,
        verifyLoginMfa,
        register,
        verifyRegisterOtp,
        resendOtp,
        logout,
        fetchMe,
        updateProfile,
        changePassword: userController.changePassword,
        uploadAvatar: userController.uploadAvatar,
        resolveAvatarUrl,
        getRoleRedirectPath,
        hasRole
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuthContext() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuthContext must be used within an AuthProvider');
  }
  return context;
}

export default AuthContext;
