import axiosClientApi, { tokenStorage, AUTH_SERVICE_BASE_URL } from './axiosClientApi';

/**
 * Chuyển đổi tên file hoặc avatarObjectKey thành URL hiển thị ảnh đại diện đầy đủ.
 * Phục vụ hiển thị trực tiếp trên thẻ <img> mà không yêu cầu Authorization header
 * (Backend GET /api/v1/user/avatar/{filename} là public permitAll).
 * @param {string} avatar
 * @returns {string}
 */
export const resolveAvatarUrl = (avatar) => {
  if (!avatar || typeof avatar !== 'string') return '';
  const trimmed = avatar.trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://')
  ) {
    return trimmed;
  }
  const cleanBase = (AUTH_SERVICE_BASE_URL || 'http://localhost:8081').replace(/\/+$/, '');
  if (trimmed.startsWith('/')) {
    return `${cleanBase}${trimmed}`;
  }
  return `${cleanBase}/api/v1/user/avatar/${trimmed}`;
};

/**
 * =========================================================================
 * 1. Nhóm API Xác thực & Quản lý Mật khẩu (AuthController)
 * Base Path: /api/v1/auth
 * =========================================================================
 */
export const authController = {
  /**
   * Đăng ký tài khoản học viên mới
   * @param {{ fullName: string, email: string, password: string, confirmPassword: string }} data
   * @returns {Promise<any>} RegisterResponse: { userId, status, roles, message }
   */
  register: (data) => {
    return axiosClientApi.post('/api/v1/auth/register', data);
  },

  /**
   * Xác thực đăng nhập email/mật khẩu
   * @param {{ email: string, password: string, authType?: string }} data
   * @returns {Promise<any>} LoginResponse: { accessToken, refreshToken, expiresIn, createdAt, tokenType, userId, status, roles, lastLoginAt, message }
   */
  login: async (data) => {
    const payload = {
      authType: 'EMAIL_PASSWORD',
      ...data
    };
    const response = await axiosClientApi.post('/api/v1/auth/login', payload);
    const result = response?.data || response;
    // Tự động lưu session nếu đăng nhập thành công
    if (result?.accessToken) {
      tokenStorage.saveSession({
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
        user: {
          userId: result.userId,
          status: result.status,
          roles: result.roles,
          lastLoginAt: result.lastLoginAt
        }
      });
    }
    return response;
  },

  /**
   * Làm mới phiên làm việc (Token Rotation)
   * @param {{ refreshToken: string }} data
   * @returns {Promise<any>} ApiResponse<TokenResponse>
   */
  refreshToken: (data) => {
    return axiosClientApi.post('/api/v1/auth/refresh-token', data);
  },

  /**
   * Đăng xuất người dùng & thu hồi token phiên làm việc
   * @param {{ refreshToken?: string, token?: string, allSessions?: boolean }} data
   * @returns {Promise<any>} HTTP 204 No Content
   */
  logout: async (data = {}) => {
    const refreshToken = data.refreshToken || tokenStorage.getRefreshToken();
    const token = data.token || tokenStorage.getAccessToken();
    try {
      await axiosClientApi.post('/api/v1/auth/logout', {
        refreshToken,
        token,
        allSessions: !!data.allSessions
      });
    } finally {
      tokenStorage.clearSession();
    }
  },

  /**
   * Yêu cầu đặt lại mật khẩu qua email (Gửi mã OTP / Reset Token)
   * @param {{ email: string }} data
   * @returns {Promise<any>} MessageResponse: { message }
   */
  forgotPassword: (data) => {
    return axiosClientApi.post('/api/v1/auth/forgot-password', data);
  },

  /**
   * Xác minh mã OTP khôi phục mật khẩu
   * @param {{ email: string, otp: string }} data
   * @returns {Promise<any>} MessageResponse: { message }
   */
  verifyOtp: (data) => {
    return axiosClientApi.post('/api/v1/auth/verify-otp', data);
  },

  /**
   * Đặt lại mật khẩu mới bằng mã resetToken
   * @param {{ resetToken: string, newPassword: string, confirmPassword: string }} data
   * @returns {Promise<any>} HTTP 204 No Content
   */
  resetPassword: (data) => {
    return axiosClientApi.post('/api/v1/auth/reset-password', data);
  },

  /**
   * Đổi mật khẩu tài khoản người dùng đang đăng nhập
   * @param {{ userId: string, currentPassword: string, newPassword: string, confirmPassword: string }} data
   * @returns {Promise<any>} HTTP 204 No Content
   */
  changePassword: (data) => {
    return axiosClientApi.post('/api/v1/auth/change-password', data);
  },

  /**
   * Truy vấn thông tin chi tiết một người dùng theo userId
   * @param {string} userId
   * @returns {Promise<any>} ApiResponse<UserResponse>
   */
  getUserById: (userId) => {
    return axiosClientApi.get(`/api/v1/auth/users/${userId}`);
  }
};

/**
 * =========================================================================
 * 2. Nhóm API Quản lý Hồ sơ Cá nhân (UserController)
 * Base Path: /api/v1/user
 * =========================================================================
 */
export const userController = {
  /**
   * Trả về thông tin hồ sơ và danh sách quyền hạn của chính người dùng hiện tại
   * @returns {Promise<any>} ApiResponse<UserResponse>
   */
  getMe: async () => {
    try {
      return await axiosClientApi.get('/api/v1/user/me');
    } catch (err) {
      if (err?.response?.status === 404) {
        return await axiosClientApi.get('/api/v1/users/me');
      }
      throw err;
    }
  },

  /**
   * Cập nhật hồ sơ cá nhân của người dùng hiện tại (họ tên, số điện thoại, tiểu sử, avatarObjectKey)
   * Gửi PATCH /api/v1/user/me lưu trực tiếp vào cơ sở dữ liệu Auth Service
   * @param {{ fullName?: string, userName?: string, bio?: string, phoneNumber?: string, phone?: string, avatarObjectKey?: string }} data
   * @returns {Promise<any>} ApiResponse<UserResponse>
   */
  updateMe: async (data = {}) => {
    const payload = {};
    if (data.fullName !== undefined) payload.fullName = data.fullName;
    if (data.userName !== undefined) payload.userName = data.userName;
    if (data.bio !== undefined) payload.bio = data.bio;
    if (data.phoneNumber !== undefined || data.phone !== undefined) {
      payload.phoneNumber = (data.phoneNumber !== undefined ? data.phoneNumber : data.phone) || '';
    }
    if (data.avatarObjectKey !== undefined) payload.avatarObjectKey = data.avatarObjectKey;
    try {
      return await axiosClientApi.patch('/api/v1/user/me', payload);
    } catch (err) {
      if (err?.response?.status === 404) {
        return await axiosClientApi.patch('/api/v1/users/me', payload);
      }
      throw err;
    }
  },

  /**
   * Tải file ảnh đại diện mới từ thiết bị lên Auth Service
   * Gửi POST /api/v1/user/me/avatar (consumes multipart/form-data)
   * Lưu ảnh vào file storage và cập nhật avatarUrl trong database
   * @param {File | Blob} file
   * @returns {Promise<any>} ApiResponse<UserResponse>
   */
  uploadAvatar: async (file) => {
    if (!file) {
      return Promise.reject(new Error('Vui lòng chọn file ảnh để tải lên'));
    }
    const formData = new FormData();
    formData.append('file', file);
    try {
      return await axiosClientApi.post('/api/v1/user/me/avatar', formData);
    } catch (err) {
      // Tự động thử fallback sang /api/v1/users/me/avatar nếu backend chỉ map prefix /users
      if (err?.response?.status === 404) {
        return await axiosClientApi.post('/api/v1/users/me/avatar', formData);
      }
      throw err;
    }
  },

  /**
   * Helper phân giải đường dẫn ảnh avatar
   */
  resolveAvatarUrl
};

/**
 * =========================================================================
 * 3. Nhóm API Quản trị Người dùng & Phân quyền (AdminController)
 * Base Path: /api/v1/admin (ROLE_ADMIN)
 * =========================================================================
 */
export const adminController = {
  /**
   * Lấy danh sách toàn bộ người dùng trong hệ thống dành cho Quản trị viên
   * @param {object} params - query parameters (page, size, search, role, status)
   * @returns {Promise<any>} ApiResponse<List<UserResponse>>
   */
  getUsers: (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(
        ([, v]) => v !== undefined && v !== null && v !== '' && v !== 'ALL'
      )
    );
    return axiosClientApi.get('/api/v1/admin/users', { params: cleanParams });
  },

  /**
   * Cấp phát / thay đổi vai trò (roles) của người dùng chỉ định
   * @param {string} userId
   * @param {{ roles: string[] }} data - Ví dụ: ["ROLE_STUDENT", "ROLE_INSTRUCTOR"]
   * @returns {Promise<any>} HTTP 204 No Content
   */
  updateUserRoles: (userId, data) => {
    return axiosClientApi.put(`/api/v1/admin/${userId}/roles`, data);
  },

  /**
   * Khóa (LOCKED) hoặc Mở khóa (ACTIVE) tài khoản
   * @param {string} userId
   * @param {{ status: 'ACTIVE' | 'LOCKED' | 'PENDING_VERIFICATION', reason?: string }} data
   * @returns {Promise<any>} ApiResponse<Void>
   */
  updateUserStatus: (userId, data) => {
    return axiosClientApi.patch(`/api/v1/admin/${userId}/status`, data);
  },

  /**
   * Xóa người dùng theo userId
   * @param {string} userId
   * @returns {Promise<any>} ApiResponse<Void>
   */
  deleteUser: (userId) => {
    return axiosClientApi.delete(`/api/v1/admin/delete/${userId}`);
  },

  /**
   * Truy vấn thông tin chi tiết một người dùng theo userId dành cho Quản trị viên
   * GET /api/v1/admin/users/{userId}
   * Tự động fallback sang /api/v1/auth/users/{userId} hoặc /api/v1/users/{userId} nếu endpoint admin chưa mở
   * @param {string} userId
   * @returns {Promise<any>} ApiResponse<UserResponse>
   */
  getUserById: async (userId) => {
    if (!userId) {
      return Promise.reject(new Error('userId không được để trống'));
    }
    try {
      return await axiosClientApi.get(`/api/v1/admin/users/${userId}`);
    } catch (err) {
      if (err?.response?.status === 404) {
        try {
          return await axiosClientApi.get(`/api/v1/auth/users/${userId}`);
        } catch {
          return await axiosClientApi.get(`/api/v1/users/${userId}`);
        }
      }
      throw err;
    }
  }
};

/**
 * =========================================================================
 * 4. Nhóm API Quản trị Nhật ký Kiểm toán (AuditLogController)
 * Base Path: /api/v1/admin/audit-logs (ROLE_ADMIN)
 * =========================================================================
 */
export const auditLogController = {
  /**
   * Tra cứu, tìm kiếm và phân trang nhật ký kiểm toán hệ thống
   * @param {{
   *   actorUserId?: string,
   *   targetUserId?: string,
   *   action?: string,
   *   resourceType?: string,
   *   from?: string,
   *   to?: string,
   *   page?: number,
   *   size?: number,
   *   sort?: string
   * }} params
   * @returns {Promise<any>} ApiResponse<PageResponse<AuditLogResponse>>
   */
  getAuditLogs: (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(
        ([, value]) => value !== undefined && value !== null && value !== '' && value !== 'ALL'
      )
    );
    return axiosClientApi.get('/api/v1/admin/audit-logs', { params: cleanParams });
  },

  /**
   * Xem chi tiết một bản ghi nhật ký kiểm toán cụ thể
   * @param {string} auditLogId
   * @returns {Promise<any>} ApiResponse<AuditLogResponse>
   */
  getAuditLogById: (auditLogId) => {
    return axiosClientApi.get(`/api/v1/admin/audit-logs/${auditLogId}`);
  }
};

/**
 * =========================================================================
 * 5. Nhóm API Giao tiếp Nội bộ Microservices (UserMetricsController)
 * Base Path: /api/internal
 * =========================================================================
 */
export const internalController = {
  /**
   * Cung cấp thông tin tài khoản cho các service nội bộ (Course, Payment,...)
   * @param {string} userId
   * @returns {Promise<any>} ApiResponse<UserResponse>
   */
  getInternalUserById: (userId) => {
    return axiosClientApi.get(`/api/internal/users/${userId}`);
  },

  /**
   * Thống kê tổng hợp người dùng (tổng user, active, pending, locked, theo role)
   * Phục vụ Admin Dashboard
   * @returns {Promise<any>} ApiResponse<UserMetricsResponse>
   */
  getUserMetrics: () => {
    return axiosClientApi.get('/api/internal/metrics');
  }
};

/**
 * Default export tổng hợp tất cả các controller của Auth Service
 */
const authService = {
  auth: authController,
  user: userController,
  admin: adminController,
  auditLog: auditLogController,
  internal: internalController,
  // Helper tắt cho các hành động nhanh
  login: authController.login,
  logout: authController.logout,
  register: authController.register,
  getMe: userController.getMe,
  updateMe: userController.updateMe,
  uploadAvatar: userController.uploadAvatar,
  resolveAvatarUrl,
  forgotPassword: authController.forgotPassword,
  verifyOtp: authController.verifyOtp,
  resetPassword: authController.resetPassword,
  changePassword: authController.changePassword
};

export default authService;
