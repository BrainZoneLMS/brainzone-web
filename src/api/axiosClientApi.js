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
  }
};

/**
 * Base Axios Client Instance
 * Mặc định trỏ về Auth Service (cổng 8081 cấu hình trong file .env)
 */
export const AUTH_SERVICE_BASE_URL =
  import.meta.env.VITE_AUTH_SERVICE_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  'http://localhost:8081';

const axiosClientApi = axios.create({
  baseURL: AUTH_SERVICE_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  }
});

// Biến quản lý trạng thái Refresh Token để chống lặp và xử lý bất đồng bộ
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

/**
 * Request Interceptor: Tự động gắn Bearer Token vào header Authorization
 */
axiosClientApi.interceptors.request.use(
  (config) => {
    const token = tokenStorage.getAccessToken();
    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

/**
 * Response Interceptor:
 * - Trả về response.data để các service con gọi ngắn gọn
 * - Tự động refresh token khi gặp HTTP 401
 * - Chống tái sử dụng Token (Reuse Detection) và dọn phiên khi Refresh Token hết hạn
 */
axiosClientApi.interceptors.response.use(
  (response) => {
    // Trả về data trực tiếp
    return response.data;
  },
  async (error) => {
    const originalRequest = error.config;

    // Bỏ qua nếu không có response hoặc là yêu cầu đăng nhập/refresh-token ban đầu
    if (!error.response) {
      return Promise.reject(error);
    }

    const { status } = error.response;

    // Xử lý 401 Unauthorized và chưa thử lại lần nào
    if (status === 401 && !originalRequest._retry) {
      // Nếu chính request gọi refresh-token bị lỗi 401 -> thu hồi và xóa phiên
      if (originalRequest.url?.includes('/api/v1/auth/refresh-token')) {
        tokenStorage.clearSession();
        window.dispatchEvent(new CustomEvent('auth:session-expired', { detail: 'refresh_failed' }));
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return axiosClientApi(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      const refreshToken = tokenStorage.getRefreshToken();

      if (!refreshToken) {
        isRefreshing = false;
        tokenStorage.clearSession();
        window.dispatchEvent(new CustomEvent('auth:session-expired', { detail: 'no_refresh_token' }));
        return Promise.reject(error);
      }

      try {
        // Thực hiện Token Rotation theo chuẩn backend AuthController
        const refreshResponse = await axios.post(
          `${axiosClientApi.defaults.baseURL || ''}/api/v1/auth/refresh-token`,
          { refreshToken },
          {
            headers: {
              'Content-Type': 'application/json'
            }
          }
        );

        // Response có thể bọc trong ApiResponse<TokenResponse> hoặc TokenResponse trực tiếp
        const tokenData = refreshResponse.data?.data || refreshResponse.data;
        const newAccessToken = tokenData.accessToken;
        const newRefreshToken = tokenData.refreshToken;

        if (newAccessToken) {
          tokenStorage.setAccessToken(newAccessToken);
          if (newRefreshToken) {
            tokenStorage.setRefreshToken(newRefreshToken);
          }
          if (tokenData.user) {
            tokenStorage.setCurrentUser(tokenData.user);
          }

          axiosClientApi.defaults.headers.common.Authorization = `Bearer ${newAccessToken}`;
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

          processQueue(null, newAccessToken);
          return axiosClientApi(originalRequest);
        } else {
          throw new Error('Refresh token invalid response structure');
        }
      } catch (refreshError) {
        processQueue(refreshError, null);
        tokenStorage.clearSession();
        window.dispatchEvent(new CustomEvent('auth:session-expired', { detail: 'token_rotation_failed' }));
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

/**
 * Factory helper: Tạo Axios client riêng cho từng microservice độc lập (Courses: 8082, Enrollment: 8083,...)
 * Kế thừa cơ chế tự động gắn Bearer Token và xử lý lỗi đồng nhất
 */
export const createServiceClient = (serviceBaseUrl) => {
  const client = axios.create({
    baseURL: serviceBaseUrl || AUTH_SERVICE_BASE_URL,
    timeout: 30000,
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    }
  });

  client.interceptors.request.use(
    (config) => {
      const token = tokenStorage.getAccessToken();
      if (token && !config.headers.Authorization) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    },
    (error) => Promise.reject(error)
  );

  return client;
};

export default axiosClientApi;
