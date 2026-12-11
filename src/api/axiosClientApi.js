import axios from 'axios';

/**
 * Key quản lý Token trong localStorage
 */
const TOKEN_KEY = 'accessToken';
const REFRESH_TOKEN_KEY = 'refreshToken';
const USER_KEY = 'currentUser';

export const tokenStorage = {
  getAccessToken: () => localStorage.getItem(TOKEN_KEY),
  setAccessToken: (token) => {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  },
  getRefreshToken: () => localStorage.getItem(REFRESH_TOKEN_KEY),
  setRefreshToken: (refreshToken) => {
    if (refreshToken) localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    else localStorage.removeItem(REFRESH_TOKEN_KEY);
  },
  getCurrentUser: () => {
    try {
      const user = localStorage.getItem(USER_KEY) || localStorage.getItem('user_profile');
      return user ? JSON.parse(user) : null;
    } catch {
      return null;
    }
  },
  setCurrentUser: (user) => {
    if (user) {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
      localStorage.setItem('user_profile', JSON.stringify(user));
    } else {
      localStorage.removeItem(USER_KEY);
      localStorage.removeItem('user_profile');
    }
  },
  saveSession: ({ accessToken, refreshToken, user }) => {
    if (accessToken) localStorage.setItem(TOKEN_KEY, accessToken);
    if (refreshToken) localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    if (user) {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
      localStorage.setItem('user_profile', JSON.stringify(user));
    }
  },
  clearSession: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem('user_profile');
    if (typeof axiosClientApi !== 'undefined' && axiosClientApi?.defaults?.headers?.common) {
      delete axiosClientApi.defaults.headers.common.Authorization;
      delete axiosClientApi.defaults.headers.common.authorization;
    }
  }
};

/**
 * LMS API Gateway Base URL (Cổng: 8080)
 * Điểm tiếp nhận Ingress tập trung duy nhất cho toàn bộ hệ thống Microservices
 */
export const API_GATEWAY_URL =
  import.meta.env.VITE_API_GATEWAY_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_AUTH_SERVICE_URL ||
  'http://localhost:8080';

// Tương thích ngược với các module cũ
export const AUTH_SERVICE_BASE_URL = API_GATEWAY_URL;

const axiosClientApi = axios.create({
  baseURL: import.meta.env.DEV ? '' : API_GATEWAY_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  }
});

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TOKEN_REFRESH_THRESHOLD_MS = 30_000;

/**
 * Giải mã payload JWT (không verify chữ ký) để đọc fallback userId / roles / exp.
 */
export const decodeJwtPayload = (token) => {
  if (!token || typeof token !== 'string') return null;
  try {
    const parts = token.split('.');
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const jsonStr = decodeURIComponent(
      atob(padded)
        .split('')
        .map((c) => `%${`00${c.charCodeAt(0).toString(16)}`.slice(-2)}`)
        .join('')
    );
    return JSON.parse(jsonStr);
  } catch {
    return null;
  }
};

const isPublicAuthRequest = (reqUrl = '') => {
  const url = String(reqUrl);
  return (
    url.includes('/api/v1/auth/login') ||
    url.includes('/api/v1/auth/register') ||
    url.includes('/api/v1/auth/verify') ||
    url.includes('/api/v1/auth/forgot-password') ||
    url.includes('/api/v1/auth/password-reset') ||
    url.includes('/api/v1/auth/reset-password') ||
    url.includes('/api/v1/auth/resend-otp') ||
    url.includes('/api/v1/auth/refresh-token')
  );
};

const stripAuthorizationHeader = (config) => {
  if (!config?.headers) return;
  if (typeof config.headers.delete === 'function') {
    config.headers.delete('Authorization');
  }
  delete config.headers.Authorization;
  delete config.headers.authorization;
};

// Promise dùng chung để gộp nhiều lời gọi refresh đồng thời thành 1 request duy nhất
let activeRefreshPromise = null;

const performRefreshTokenRotation = async () => {
  if (activeRefreshPromise) {
    return activeRefreshPromise;
  }

  const refreshToken = tokenStorage.getRefreshToken();
  if (!refreshToken) {
    tokenStorage.clearSession();
    window.dispatchEvent(new CustomEvent('auth:session-expired', { detail: 'no_refresh_token' }));
    throw new Error('No refresh token available');
  }

  activeRefreshPromise = (async () => {
    try {
      const refreshEndpoint = import.meta.env.DEV
        ? '/api/v1/auth/refresh-token'
        : `${API_GATEWAY_URL}/api/v1/auth/refresh-token`;

      const refreshResponse = await axios.post(
        refreshEndpoint,
        { refreshToken },
        { headers: { 'Content-Type': 'application/json' } }
      );

      const tokenData = refreshResponse.data?.data || refreshResponse.data;
      const newAccessToken = tokenData?.accessToken;
      const newRefreshToken = tokenData?.refreshToken;

      if (!newAccessToken) {
        throw new Error('Refresh token invalid response structure');
      }

      tokenStorage.setAccessToken(newAccessToken);
      if (newRefreshToken) {
        tokenStorage.setRefreshToken(newRefreshToken);
      }
      if (tokenData.user) {
        tokenStorage.setCurrentUser(tokenData.user);
      }

      axiosClientApi.defaults.headers.common.Authorization = `Bearer ${newAccessToken}`;

      window.dispatchEvent(
        new CustomEvent('auth:token-refreshed', {
          detail: { accessToken: newAccessToken, user: tokenData.user || null },
        })
      );

      return newAccessToken;
    } catch (refreshError) {
      tokenStorage.clearSession();
      window.dispatchEvent(new CustomEvent('auth:session-expired', { detail: 'token_rotation_failed' }));
      throw refreshError;
    } finally {
      activeRefreshPromise = null;
    }
  })();

  return activeRefreshPromise;
};

/**
 * Proactive Refresh: Nếu Access Token sắp/đã hết hạn trước khi gửi request,
 * chủ động đổi token mới để tránh log 401 thừa trên Console trình duyệt.
 */
const ensureFreshAccessToken = async (reqUrl = '') => {
  const token = tokenStorage.getAccessToken();
  if (!token || isPublicAuthRequest(reqUrl)) {
    return token;
  }

  const refreshToken = tokenStorage.getRefreshToken();
  if (!refreshToken) {
    return token;
  }

  const payload = decodeJwtPayload(token);
  const expSeconds = payload?.exp;
  if (typeof expSeconds === 'number' && expSeconds * 1000 - Date.now() <= TOKEN_REFRESH_THRESHOLD_MS) {
    try {
      return await performRefreshTokenRotation();
    } catch {
      return tokenStorage.getAccessToken();
    }
  }

  return token;
};

/**
 * Request Interceptor: Tự động làm mới token nếu sắp hết hạn & gắn Bearer Token
 */
axiosClientApi.interceptors.request.use(
  async (config) => {
    if (isPublicAuthRequest(config.url)) {
      stripAuthorizationHeader(config);
    } else {
      const token = await ensureFreshAccessToken(config.url);
      if (token && !config.headers.Authorization) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    // Khi gửi FormData (upload file/avatar), xoá Content-Type để Axios và browser tự sinh boundary multipart/form-data
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }
    return config;
  },
  (error) => Promise.reject(error)
);

/**
 * Response Interceptor Factory:
 * - Trả về response.data để các service con gọi ngắn gọn khi unwrapData = true
 * - Tự động refresh token khi gặp HTTP 401 trên bất kỳ microservice nào
 * - Chống tái sử dụng Token (Reuse Detection) và dọn phiên khi Refresh Token hết hạn
 */
export const attachAuthResponseInterceptor = (clientInstance, options = {}) => {
  const { unwrapData = true } = options;

  clientInstance.interceptors.response.use(
    (response) => {
      // Trả về data trực tiếp nếu unwrapData = true
      return unwrapData ? response.data : response;
    },
    async (error) => {
      const originalRequest = error.config || {};
      const status = error.response?.status;

      // Xử lý 401 Unauthorized và chưa thử lại lần nào
      if (status === 401 && originalRequest && !originalRequest._retry) {
        const reqUrl = String(originalRequest.url || '');
        if (reqUrl.includes('/api/v1/auth/refresh-token')) {
          tokenStorage.clearSession();
          window.dispatchEvent(new CustomEvent('auth:session-expired', { detail: 'refresh_failed' }));
          return Promise.reject(error);
        }
        if (isPublicAuthRequest(reqUrl)) {
          return Promise.reject(error);
        }

        originalRequest._retry = true;
        try {
          const newAccessToken = await performRefreshTokenRotation();
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
          return clientInstance(originalRequest);
        } catch (refreshError) {
          return Promise.reject(refreshError);
        }
      }

      return Promise.reject(error);
    }
  );
};

// Gắn interceptor chuẩn cho axiosClientApi
attachAuthResponseInterceptor(axiosClientApi, { unwrapData: true });

/**
 * Trả về thông tin định danh người dùng hiện tại từ localStorage / JWT payload.
 */
export const resolveSessionIdentity = () => {
  const currentUser = tokenStorage.getCurrentUser();
  const accessToken = tokenStorage.getAccessToken();

  const payload = accessToken ? decodeJwtPayload(accessToken) : null;
  const rawUserId =
    currentUser?.userId ||
    currentUser?.id ||
    currentUser?.user_id ||
    payload?.userId ||
    payload?.user_id ||
    payload?.uid ||
    payload?.sub ||
    payload?.id ||
    '';

  const normalizedId = String(rawUserId).trim();
  const userId = UUID_REGEX.test(normalizedId) ? normalizedId : null;

  const rawRoles =
    currentUser?.roles ??
    currentUser?.role ??
    payload?.roles ??
    payload?.role ??
    payload?.authorities ??
    payload?.realm_access?.roles;

  const normalizeIdentityRole = (r) => {
    const raw = typeof r === 'string' ? r : (r?.authority || r?.code || r?.role || r?.name || '');
    const upper = String(raw).trim().toUpperCase();
    if (!upper) return '';
    if (upper === 'STUDENT' || upper === 'USER') return 'ROLE_STUDENT';
    if (upper === 'INSTRUCTOR') return 'ROLE_INSTRUCTOR';
    if (upper === 'ADMIN') return 'ROLE_ADMIN';
    return upper.startsWith('ROLE_') ? upper : `ROLE_${upper}`;
  };

  let roleItems = [];
  if (Array.isArray(rawRoles)) {
    roleItems = rawRoles;
  } else if (rawRoles instanceof Set) {
    roleItems = Array.from(rawRoles);
  } else if (typeof rawRoles === 'string' && rawRoles.trim()) {
    roleItems = rawRoles.split(/[\s,]+/).filter(Boolean);
  } else if (rawRoles) {
    roleItems = [rawRoles];
  }
  const roles = [...new Set(roleItems.map(normalizeIdentityRole).filter(Boolean))];

  return { userId, roles };
};

/**
 * Tạo bộ header định danh Gateway (X-User-Id, X-User-Roles) khi gọi microservice hoặc Vite dev proxy.
 */
export const getUserIdentityHeaders = () => {
  const { userId, roles } = resolveSessionIdentity();
  const headers = {};
  if (userId) {
    headers['X-User-Id'] = userId;
  }
  if (roles.length > 0 && (userId || tokenStorage.getAccessToken())) {
    headers['X-User-Roles'] = roles.join(',');
  }
  return headers;
};

/**
 * Factory helper: Tạo Axios client gọi qua LMS API Gateway (Cổng 8080)
 * Kế thừa cơ chế tự động gắn Bearer Token, header định danh Gateway (X-User-Id, X-User-Roles),
 * tự động unwrap data và tự động xử lý xoay vòng token khi gặp lỗi 401.
 * @param {string} [serviceBaseUrl]
 * @param {{ unwrapData?: boolean, attachIdentityHeaders?: boolean, enableAuthRefresh?: boolean }} [options]
 */
export const createServiceClient = (serviceBaseUrl, options = {}) => {
  const { unwrapData = true, attachIdentityHeaders = true, enableAuthRefresh = true } = options;

  const defaultBaseUrl = import.meta.env.DEV ? '' : API_GATEWAY_URL;
  const resolvedBaseUrl = serviceBaseUrl !== undefined && serviceBaseUrl !== ''
    ? serviceBaseUrl
    : defaultBaseUrl;

  const client = axios.create({
    baseURL: resolvedBaseUrl,
    timeout: 30000,
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    }
  });

  client.interceptors.request.use(
    async (config) => {
      if (isPublicAuthRequest(config.url)) {
        stripAuthorizationHeader(config);
      } else {
        const token = await ensureFreshAccessToken(config.url);
        if (token && !config.headers.Authorization) {
          config.headers.Authorization = `Bearer ${token}`;
        }
      }
      if (attachIdentityHeaders) {
        const identityHeaders = getUserIdentityHeaders();
        Object.entries(identityHeaders).forEach(([key, val]) => {
          if (!config.headers[key]) {
            config.headers[key] = val;
          }
        });
      }
      if (config.data instanceof FormData) {
        delete config.headers['Content-Type'];
      }
      return config;
    },
    (error) => Promise.reject(error)
  );

  if (enableAuthRefresh) {
    attachAuthResponseInterceptor(client, { unwrapData });
  } else if (unwrapData) {
    client.interceptors.response.use(
      (response) => response.data,
      (error) => Promise.reject(error)
    );
  }

  return client;
};

export default axiosClientApi;
