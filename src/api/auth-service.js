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
  const cleanBase = (AUTH_SERVICE_BASE_URL || 'http://localhost:8080').replace(/\/+$/, '');
  if (trimmed.startsWith('/')) {
    return `${cleanBase}${trimmed}`;
  }
  // Nếu là MinIO objectKey dạng avatars/...
  if (trimmed.startsWith('avatars/')) {
    const minioEndpoint = (import.meta.env?.VITE_MINIO_ENDPOINT || 'http://localhost:9000').replace(/\/+$/, '');
    const minioBucket = import.meta.env?.VITE_MINIO_BUCKET || 'lms-docs';
    return `${minioEndpoint}/${minioBucket}/${trimmed}`;
  }
  return `${cleanBase}/api/v1/users/avatar/${trimmed}`;
};

/**
 * =========================================================================
 * 1. Nhóm API Xác thực & Quản lý Mật khẩu (AuthController)
 * Base Path: /api/v1/auth
 * =========================================================================
 */
export const authController = {
  /**
   * Lấy mã CAPTCHA dạng ảnh SVG (lưu Redis TTL 3 phút) phục vụ chống bot khi đăng ký
   * @returns {Promise<any>} CaptchaResponse: { captchaId, imageSvg, expiresInSeconds }
   */
  getCaptcha: () => {
    return axiosClientApi.get('/api/v1/auth/captcha');
  },

  /**
   * Đăng ký tài khoản học viên mới
   * @param {{ fullName: string, email: string, password: string, confirmPassword: string, captchaId: string, captchaAnswer: string }} data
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
    // Dọn sạch session cũ (nếu có) trước khi gửi request đăng nhập mới
    tokenStorage.clearSession();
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
   * Yêu cầu đặt lại mật khẩu qua email (Gửi mã OTP đến RabbitMQ -> Notification Service)
   * @param {{ email: string } | string} data
   * @returns {Promise<any>} MessageResponse: { message }
   */
  forgotPassword: (data) => {
    const payload = typeof data === 'string' ? { email: data.trim() } : { ...data, email: data?.email?.trim() };
    return axiosClientApi.post('/api/v1/auth/forgot-password', payload);
  },

  /**
   * Yêu cầu gửi lại mã OTP qua email (hỗ trợ REGISTER, LOGIN_MFA, PASSWORD_RESET)
   * Cooldown 60s trên server chống spam
   * Endpoint: POST /api/v1/auth/resend-otp
   * @param {{ email: string, otpType?: 'REGISTER' | 'LOGIN_MFA' | 'PASSWORD_RESET' }} data
   * @returns {Promise<any>} ApiResponse<MessageResponse>
   */
  resendOtp: (data) => {
    return axiosClientApi.post('/api/v1/auth/resend-otp', {
      email: data?.email?.trim(),
      otpType: data?.otpType || 'REGISTER'
    });
  },

  /**
   * Xác minh mã Token / OTP với otpType để nhận resetToken
   * Endpoint: POST /api/v1/auth/verify-otp
   * @param {{ email: string, otp?: string, token?: string, otpType?: string }} data
   * @returns {Promise<any>} ApiResponse: { message, data: { resetToken } | string }
   */
  verifyToken: (data) => {
    const otpValue = (data?.otp || data?.token || '').toString().trim();
    return axiosClientApi.post('/api/v1/auth/verify-otp', {
      email: data?.email?.trim(),
      otp: otpValue,
      otpType: data?.otpType || 'PASSWORD_RESET'
    });
  },

  /**
   * Xác minh mã OTP (POST /api/v1/auth/verify-otp)
   * Hỗ trợ các phân hệ:
   * - REGISTER: Kích hoạt tài khoản học viên (status -> ACTIVE)
   * - LOGIN_MFA: Xác thực bước 2 cho Giảng viên & Quản trị viên, trả về LoginResponse (accessToken, refreshToken, user)
   * - PASSWORD_RESET: Xác minh để cấp mã resetToken khôi phục mật khẩu
   * @param {{ email: string, otp?: string, token?: string, otpType?: 'REGISTER' | 'LOGIN_MFA' | 'PASSWORD_RESET' }} data
   * @returns {Promise<any>} ApiResponse<OtpVerifyResponse>
   */
  verifyOtp: (data) => {
    const otpValue = (data?.otp || data?.token || '').toString().trim();
    return axiosClientApi.post('/api/v1/auth/verify-otp', {
      email: data?.email?.trim(),
      otp: otpValue,
      otpType: data?.otpType || 'PASSWORD_RESET'
    });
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
      return await axiosClientApi.get('/api/v1/users/me');
    } catch (err) {
      if (err?.response?.status === 404) {
        return await axiosClientApi.get('/api/v1/user/me');
      }
      throw err;
    }
  },

  /**
   * Cập nhật hồ sơ cá nhân của người dùng hiện tại (họ tên, số điện thoại, tiểu sử, avatarObjectKey)
   * Gửi PATCH /api/v1/users/me lưu trực tiếp vào cơ sở dữ liệu Auth Service
   * @param {{ fullName?: string, userName?: string, bio?: string, phoneNumber?: string, phone?: string, avatarObjectKey?: string }} data
   * @returns {Promise<any>} ApiResponse<UserResponse>
   */
  updateMe: async (data = {}) => {
    const payload = {};
    if (data.fullName !== undefined && data.fullName !== null) {
      payload.fullName = String(data.fullName).trim();
    }
    if (data.userName !== undefined && data.userName !== null) {
      payload.userName = String(data.userName).trim();
    }
    if (data.bio !== undefined && data.bio !== null) {
      payload.bio = String(data.bio).trim();
    }
    if (data.phoneNumber !== undefined || data.phone !== undefined) {
      const p = (data.phoneNumber !== undefined ? data.phoneNumber : data.phone) || '';
      payload.phoneNumber = String(p).trim();
    }

    const rawAvatarKey = data.avatarObjectKey !== undefined ? data.avatarObjectKey : data.avatarUrl;
    if (rawAvatarKey !== undefined) {
      if (rawAvatarKey === null || rawAvatarKey === '') {
        payload.avatarObjectKey = '';
      } else if (typeof rawAvatarKey === 'string') {
        const trimmedKey = rawAvatarKey.trim();
        // Không gửi blob: hoặc data: lên backend
        if (!trimmedKey.startsWith('blob:') && !trimmedKey.startsWith('data:')) {
          payload.avatarObjectKey = trimmedKey;
        }
      }
    }

    if (data.avatarUrl && typeof data.avatarUrl === 'string') {
      const trimmedUrl = data.avatarUrl.trim();
      if (!trimmedUrl.startsWith('blob:') && !trimmedUrl.startsWith('data:')) {
        payload.avatarUrl = trimmedUrl;
      }
    }

    try {
      return await axiosClientApi.patch('/api/v1/users/me', payload);
    } catch (err) {
      if (err?.response?.status === 404) {
        return await axiosClientApi.patch('/api/v1/user/me', payload);
      }
      throw err;
    }
  },

  /**
   * Sinh Pre-signed URL để client tải trực tiếp ảnh đại diện lên MinIO S3 (DES-SRV-01 §6.4)
   * POST /api/v1/users/me/avatar/presigned-url (hoặc /me/avatar/upload-url)
   * @param {{ filename?: string, contentType?: string }} data
   * @returns {Promise<any>} ApiResponse<AvatarPresignedUrlResponse>
   */
  getAvatarPresignedUrl: async (data = {}) => {
    const payload = {
      filename: data.filename || 'avatar.png',
      contentType: data.contentType || 'image/png'
    };
    try {
      return await axiosClientApi.post('/api/v1/users/me/avatar/presigned-url', payload);
    } catch (err) {
      if (err?.response?.status === 404) {
        return await axiosClientApi.post('/api/v1/user/me/avatar/presigned-url', payload);
      }
      throw err;
    }
  },

  /**
   * Tải file ảnh đại diện trực tiếp lên MinIO S3 thông qua Pre-signed URL:
   * Bước 1: Gọi Auth Service xin cấp link có chữ ký tạm thời (POST /me/avatar/presigned-url)
   * Bước 2: Tải binary file trực tiếp lên MinIO bằng HTTP PUT (không kèm Authorization header)
   * Bước 3: Tự động fallback sang upload trực tiếp qua Backend nếu trình duyệt bị chặn CORS (Failed to fetch)
   * @param {File | Blob} file
   * @returns {Promise<{ uploadUrl: string, avatarUrl: string, objectKey: string, expiresInSeconds: number }>}
   */
  uploadAvatarViaPresignedUrl: async (file) => {
    if (!file) {
      return Promise.reject(new Error('Vui lòng chọn file ảnh để tải lên'));
    }

    // 1. Thử xin cấp Pre-signed URL từ Auth Service
    let presignedData = null;
    try {
      const res = await userController.getAvatarPresignedUrl({
        filename: file.name || 'avatar.png',
        contentType: file.type || 'image/png'
      });
      presignedData = res?.data?.data || res?.data || res;
    } catch (presignedErr) {
      console.warn('Không thể xin Pre-signed URL từ Auth Service, thử fallback tải trực tiếp qua Backend:', presignedErr);
    }

    const { uploadUrl, avatarUrl, objectKey, expiresInSeconds } = presignedData || {};

    // 2. Chỉ thử tải trực tiếp lên MinIO S3 khi uploadUrl là presigned URL có chữ ký hợp lệ (chứa query params ký S3)
    const isSignedPresignedUrl =
      typeof uploadUrl === 'string' &&
      (uploadUrl.includes('X-Amz-Signature=') ||
       uploadUrl.includes('Signature=') ||
       uploadUrl.includes('sig=') ||
       uploadUrl.includes('AWSAccessKeyId=') ||
       uploadUrl.includes('?'));

    if (isSignedPresignedUrl) {
      try {
        const putRes = await fetch(uploadUrl, {
          method: 'PUT',
          headers: {
            'Content-Type': file.type || 'image/png'
          },
          body: file
        });

        if (putRes.ok) {
          return { uploadUrl, avatarUrl, objectKey, expiresInSeconds: expiresInSeconds || 7200 };
        }
        console.warn(`Direct MinIO PUT returned HTTP ${putRes.status}, fallback sang Auth Service backend...`);
      } catch (fetchErr) {
        // TypeError: Failed to fetch (thường do CORS MinIO port 9000 chặn)
        console.warn('Lỗi kết nối trực tiếp MinIO S3 (CORS hoặc port 9000), tự động chuyển sang upload qua Auth Service backend:', fetchErr);
      }
    }

    // 3. Fallback an toàn & tin cậy: Tải file thông qua Backend endpoint multipart/form-data
    // Backend sẽ đẩy file lên MinIO từ server-side (tránh hoàn toàn rào cản CORS của trình duyệt)
    try {
      const fallbackRes = await userController.uploadAvatarMultipart(file);
      const fallbackData = fallbackRes?.data?.data || fallbackRes?.data || fallbackRes;
      const resolvedAvatarUrl = fallbackData?.avatarUrl || '';
      const resolvedObjectKey = fallbackData?.objectKey || fallbackData?.avatarObjectKey || '';

      return {
        uploadUrl: resolvedAvatarUrl,
        avatarUrl: resolvedAvatarUrl,
        objectKey: resolvedObjectKey,
        expiresInSeconds: 7200
      };
    } catch (multipartErr) {
      console.error('Lỗi khi tải ảnh qua Auth Service backend:', multipartErr);
      throw new Error(
        multipartErr?.response?.data?.message ||
        multipartErr?.message ||
        'Không thể tải ảnh lên MinIO. Vui lòng kiểm tra container MinIO và Auth Service.'
      );
    }
  },

  /**
   * Tải file ảnh đại diện lên Auth Service bằng multipart/form-data (Server tự lưu vào MinIO)
   * @param {File | Blob} file
   * @returns {Promise<any>} ApiResponse<AvatarPresignedUrlResponse>
   */
  uploadAvatarMultipart: async (file) => {
    if (!file) {
      return Promise.reject(new Error('Vui lòng chọn file ảnh để tải lên'));
    }
    const formData = new FormData();
    formData.append('file', file);
    const config = {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    };
    try {
      return await axiosClientApi.post('/api/v1/users/me/avatar', formData, config);
    } catch (err) {
      if (err?.response?.status === 404) {
        return await axiosClientApi.post('/api/v1/user/me/avatar', formData, config);
      }
      throw err;
    }
  },

  /**
   * Tải file ảnh đại diện từ thiết bị lên MinIO S3 và tự động cập nhật vào cơ sở dữ liệu Auth Service
   * @param {File | Blob} file
   * @returns {Promise<any>} ApiResponse<UserResponse>
   */
  uploadAvatar: async (file) => {
    const { avatarUrl, objectKey } = await userController.uploadAvatarViaPresignedUrl(file);
    return await userController.updateMe({
      avatarObjectKey: objectKey,
      avatarUrl: avatarUrl
    });
  },

  /**
   * Đổi mật khẩu của chính người dùng hiện tại thông qua JWT token (POST /api/v1/users/me/change-password)
   * Phù hợp chuẩn REST của UserController trong auth-service (không yêu cầu userId)
   * @param {{ currentPassword: string, newPassword: string, confirmPassword?: string }} data
   * @returns {Promise<any>} HTTP 204 No Content
   */
  changePassword: async (data = {}) => {
    const payload = {
      currentPassword: data.currentPassword,
      newPassword: data.newPassword,
      confirmPassword: data.confirmPassword || data.newPassword
    };
    try {
      return await axiosClientApi.post('/api/v1/users/me/change-password', payload);
    } catch (err) {
      if (err?.response?.status === 404) {
        return await axiosClientApi.post('/api/v1/user/me/change-password', payload);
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
  updateUserRoles: async (userId, data) => {
    try {
      return await axiosClientApi.put(`/api/v1/admin/users/${userId}/roles`, data);
    } catch (err) {
      if (err?.response?.status === 404) {
        return await axiosClientApi.put(`/api/v1/admin/${userId}/roles`, data);
      }
      throw err;
    }
  },

  /**
   * Khóa (LOCKED) hoặc Mở khóa (ACTIVE) tài khoản
   * @param {string} userId
   * @param {{ status: 'ACTIVE' | 'LOCKED' | 'PENDING_VERIFICATION', reason?: string }} data
   * @returns {Promise<any>} ApiResponse<Void>
   */
  updateUserStatus: async (userId, data) => {
    try {
      return await axiosClientApi.patch(`/api/v1/admin/users/${userId}/status`, data);
    } catch (err) {
      if (err?.response?.status === 404) {
        return await axiosClientApi.patch(`/api/v1/admin/${userId}/status`, data);
      }
      throw err;
    }
  },

  /**
   * Xóa người dùng theo userId
   * @param {string} userId
   * @returns {Promise<any>} ApiResponse<Void>
   */
  deleteUser: async (userId) => {
    try {
      return await axiosClientApi.delete(`/api/v1/admin/users/${userId}`);
    } catch (err) {
      if (err?.response?.status === 404) {
        return await axiosClientApi.delete(`/api/v1/admin/delete/${userId}`);
      }
      throw err;
    }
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
  },

  /**
   * Thống kê tổng hợp người dùng dành cho Quản trị viên (ROLE_ADMIN)
   * GET /api/v1/admin/users/metrics?range=24h|7d|30d|12m
   * @param {string} [range='24h']
   * @returns {Promise<any>} ApiResponse<UserMetricsResponse>
   */
  getUserMetrics: (range = '24h') => {
    return axiosClientApi.get('/api/v1/admin/users/metrics', {
      params: { range }
    });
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
  resendOtp: authController.resendOtp,
  verifyOtp: authController.verifyOtp,
  verifyToken: authController.verifyToken,
  resetPassword: authController.resetPassword,
  changePassword: userController.changePassword,
  changePasswordWithUserId: authController.changePassword
};

export default authService;
