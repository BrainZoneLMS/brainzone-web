import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import authService, { authController, userController } from '../api/auth-service';
import { tokenStorage } from '../api/axiosClientApi';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => tokenStorage.getCurrentUser());
  const [accessToken, setAccessToken] = useState(() => tokenStorage.getAccessToken());
  const [loading, setLoading] = useState(false);
  const [authInitialized, setAuthInitialized] = useState(false);

  const isAuthenticated = Boolean(accessToken);
  const roles = user?.roles || [];

  const DEMO_EMAIL = (import.meta.env.VITE_DEMO_EMAIL || 'demo@demo.com').trim().toLowerCase();
  const DEMO_PASSWORD = (import.meta.env.VITE_DEMO_PASSWORD || 'demo.demo').trim();

  /**
   * Lấy profile thật của user từ API GET /api/v1/user/me
   * Nếu là tài khoản Demo, giữ nguyên thông tin mẫu
   */
  const fetchMe = useCallback(async () => {
    const token = tokenStorage.getAccessToken();
    const storedUser = tokenStorage.getCurrentUser();

    if (!token) {
      setUser(null);
      setAuthInitialized(true);
      return null;
    }

    // Nếu là tài khoản Demo, giữ nguyên session mẫu từ localStorage
    if (storedUser?.isDemo) {
      setUser(storedUser);
      setAuthInitialized(true);
      return storedUser;
    }

    try {
      setLoading(true);
      const res = await userController.getMe();
      const userData = res?.data || res;
      if (userData) {
        const mergedUser = { ...storedUser, ...userData, isDemo: false };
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
        setUser(prev => ({ ...prev, ...e.detail }));
        tokenStorage.setCurrentUser(e.detail);
      } else {
        fetchMe();
      }
    };

    window.addEventListener('auth:session-expired', handleSessionExpired);
    window.addEventListener('auth:profile-updated', handleProfileUpdated);
    return () => {
      window.removeEventListener('auth:session-expired', handleSessionExpired);
      window.removeEventListener('auth:profile-updated', handleProfileUpdated);
    };
  }, [fetchMe]);

  /**
   * Đăng nhập người dùng
   * - Nếu khớp tài khoản Demo trong .env (demo@demo.com / demo.demo): nạp dữ liệu mẫu
   * - Nếu là tài khoản khác: gọi API Backend thật POST /api/v1/auth/login và GET /api/v1/user/me
   */
  const login = async ({ email, password }) => {
    setLoading(true);
    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanPassword = (password || '').trim();

    try {
      // 1. Kiểm tra tài khoản Demo đặc biệt theo cấu hình .env
      if (cleanEmail === DEMO_EMAIL && cleanPassword === DEMO_PASSWORD) {
        const demoUser = {
          userId: 'demo-user-8821',
          fullName: 'Lê Quốc Bảo (Demo)',
          email: DEMO_EMAIL,
          phone: '0912 345 678',
          bio: 'Kỹ sư phần mềm & Học viên chuyên cần • BrainZone Demo',
          roles: ['ROLE_STUDENT', 'ROLE_INSTRUCTOR', 'ROLE_ADMIN'],
          status: 'ACTIVE',
          isDemo: true,
          avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'
        };
        const demoSession = {
          accessToken: 'demo_mock_jwt_access_token_brainzone_2026',
          refreshToken: 'demo_mock_jwt_refresh_token_brainzone_2026',
          user: demoUser
        };
        tokenStorage.saveSession(demoSession);
        setUser(demoUser);
        setAccessToken(demoSession.accessToken);

        if (window.showToast) {
          window.showToast('Chế độ Demo', 'Đăng nhập thành công với tài khoản Demo trải nghiệm đầy đủ giao diện mẫu.', 'info');
        }

        return {
          data: demoSession,
          roles: demoUser.roles,
          isDemo: true
        };
      }

      // 2. Tài khoản thật: Gọi API Backend xác thực POST /api/v1/auth/login
      const res = await authController.login({
        email: cleanEmail,
        password: cleanPassword,
        authType: 'EMAIL_PASSWORD'
      });
      const data = res?.data || res;

      if (!data?.accessToken) {
        throw new Error('Dữ liệu phản hồi đăng nhập không hợp lệ từ server');
      }

      setAccessToken(data.accessToken);

      // Lưu thông tin người dùng thực (isDemo = false)
      const initialUser = {
        userId: data.userId,
        status: data.status,
        roles: data.roles || ['ROLE_STUDENT'],
        lastLoginAt: data.lastLoginAt,
        email: cleanEmail,
        isDemo: false
      };

      setUser(initialUser);
      tokenStorage.saveSession({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        user: initialUser
      });

      // Tải profile chi tiết ngay lập tức từ GET /api/v1/user/me
      try {
        const fullProfile = await userController.getMe();
        if (fullProfile) {
          const profileData = fullProfile.data || fullProfile;
          const mergedUser = { ...initialUser, ...profileData, isDemo: false };
          setUser(mergedUser);
          tokenStorage.setCurrentUser(mergedUser);
        }
      } catch (profileErr) {
        console.warn('Lỗi lấy profile chi tiết sau login:', profileErr);
      }

      return {
        data,
        roles: data.roles || ['ROLE_STUDENT'],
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
  const register = async ({ fullName, email, password, confirmPassword }) => {
    setLoading(true);
    try {
      const res = await authController.register({
        fullName,
        email,
        password,
        confirmPassword
      });
      return res?.data || res;
    } finally {
      setLoading(false);
    }
  };

  /**
   * Đăng xuất người dùng
   * POST /api/v1/auth/logout
   */
  const logout = async (allSessions = false) => {
    setLoading(true);
    try {
      if (!user?.isDemo) {
        await authController.logout({ allSessions });
      }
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
   * Cập nhật hồ sơ cá nhân
   * PATCH /api/v1/user/me
   */
  const updateProfile = async ({ fullName, bio, avatarObjectKey, phone }) => {
    setLoading(true);
    try {
      if (user?.isDemo) {
        const updated = { ...user, fullName: fullName || user.fullName, bio: bio || user.bio, phone: phone || user.phone };
        setUser(updated);
        tokenStorage.setCurrentUser(updated);
        return updated;
      }
      const res = await userController.updateMe({ fullName, bio, avatarObjectKey });
      const updated = res?.data || res;
      const merged = { ...user, ...updated };
      setUser(merged);
      tokenStorage.setCurrentUser(merged);
      return merged;
    } finally {
      setLoading(false);
    }
  };

  /**
   * Tính toán đường dẫn điều hướng theo vai trò (Role-based Routing)
   */
  const getRoleRedirectPath = (userRoles = roles) => {
    if (userRoles.includes('ROLE_ADMIN')) {
      return '/admin-console';
    }
    if (userRoles.includes('ROLE_INSTRUCTOR')) {
      return '/instructor-studio';
    }
    return '/student-dashboard';
  };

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
        register,
        logout,
        fetchMe,
        updateProfile,
        getRoleRedirectPath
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
