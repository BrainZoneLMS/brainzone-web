import { createServiceClient, resolveSessionIdentity } from './axiosClientApi';

/**
 * =========================================================================
 * Notification Service API (Điều hướng qua LMS API Gateway - Cổng 8080)
 * Nguồn đặc tả: notification-service (NotificationController & NotificationMetricsController)
 *
 * Trong môi trường Vite Dev (`import.meta.env.DEV`), request đi qua proxy cùng origin
 * (`/api/v1/notifications` -> http://localhost:8080) để tránh CORS
 * và luôn đính kèm header định danh `X-User-Id` hợp lệ.
 * =========================================================================
 */

const NOTIFICATION_SERVICE_BASE_URL = import.meta.env.DEV
  ? ''
  : (import.meta.env.VITE_NOTIFICATION_SERVICE_URL || import.meta.env.VITE_API_GATEWAY_URL || import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080');

export const notificationClient = createServiceClient(NOTIFICATION_SERVICE_BASE_URL, {
  unwrapData: true,
  attachIdentityHeaders: true
});

/**
 * Enum NotificationType khớp backend `com.lms.notification.model.enums.NotificationType`
 */
export const NOTIFICATION_TYPES = {
  SYSTEM: 'SYSTEM',
  COURSE: 'COURSE',
  ENROLLMENT: 'ENROLLMENT',
  ASSESSMENT: 'ASSESSMENT',
  COMMUNITY: 'COMMUNITY'
};

/**
 * Metadata hiển thị UI cho từng NotificationType
 */
export const NOTIFICATION_TYPE_META = {
  SYSTEM: {
    label: 'Hệ thống',
    icon: 'security',
    iconColor: 'text-amber-700 bg-amber-50',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200/70'
  },
  COURSE: {
    label: 'Khóa học',
    icon: 'menu_book',
    iconColor: 'text-blue-600 bg-blue-50',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200/70'
  },
  ENROLLMENT: {
    label: 'Ghi danh',
    icon: 'school',
    iconColor: 'text-emerald-600 bg-emerald-50',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200/70'
  },
  ASSESSMENT: {
    label: 'Kiểm tra & Điểm',
    icon: 'quiz',
    iconColor: 'text-purple-600 bg-purple-50',
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200/70'
  },
  COMMUNITY: {
    label: 'Cộng đồng',
    icon: 'forum',
    iconColor: 'text-[#E5382E] bg-[#FDECEB]',
    badgeClass: 'bg-[#FDECEB] text-[#E5382E] border-[#FBD8D6]'
  }
};

/**
 * Định dạng thời gian ISO-8601 sang nhãn tiếng Việt dễ đọc
 */
export const formatNotificationTime = (isoString) => {
  if (!isoString) return 'Vừa xong';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return String(isoString);

  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSeconds < 60) return 'Vừa xong';
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes} phút trước`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} giờ trước`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays} ngày trước`;

  return date.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const toBooleanFlag = (value) => {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') {
    if (value === 1) return true;
    if (value === 0) return false;
  }
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (['true', '1', 'yes', 'read'].includes(normalized)) return true;
    if (['false', '0', 'no', 'unread', ''].includes(normalized)) return false;
  }
  return null;
};

const resolveIsRead = (raw = {}) => {
  const candidates = [
    raw?.isRead,
    raw?.read,
    raw?.is_read,
    raw?.hasRead,
    raw?.is_Read
  ]
    .map(toBooleanFlag)
    .filter((v) => v !== null);

  // Guard against dual-field Jackson serialization (e.g. `{ isRead: false, read: true }`)
  if (candidates.some((v) => v === true)) {
    return true;
  }

  // Fallback to readAt timestamp or status string if boolean flag is missing or stale false
  const readAt = raw?.readAt ?? raw?.read_at ?? null;
  if (readAt !== null && readAt !== undefined && String(readAt).trim() !== '') {
    return true;
  }

  const status = String(raw?.status || raw?.readStatus || raw?.read_status || '')
    .trim()
    .toUpperCase();
  if (status === 'READ') {
    return true;
  }

  return false;
};

/**
 * Chuẩn hóa đối tượng NotificationResponse từ Jackson.
 * Hỗ trợ cả camelCase (`isRead`, `read`, `readAt`), snake_case (`is_read`, `read_at`)
 * và fallback sang `status`/`readStatus === 'READ'`.
 */
export const normalizeNotification = (raw = {}) => {
  const type = String(raw?.type || 'SYSTEM').toUpperCase();
  const meta = NOTIFICATION_TYPE_META[type] || NOTIFICATION_TYPE_META.SYSTEM;
  const isRead = resolveIsRead(raw);
  const readAt = raw?.readAt ?? raw?.read_at ?? null;
  const message = raw?.message ?? raw?.content ?? '';
  const data = raw?.data && typeof raw.data === 'object' ? raw.data : {};

  return {
    ...raw,
    id: raw?.id,
    userId: raw?.userId,
    type,
    typeLabel: meta.label,
    icon: raw?.icon || meta.icon,
    iconColor: raw?.iconColor || meta.iconColor,
    badgeClass: meta.badgeClass,
    title: raw?.title || 'Thông báo mới',
    message,
    content: message,
    data,
    isRead,
    read: isRead,
    readAt,
    createdAt: raw?.createdAt || raw?.created_at || null,
    updatedAt: raw?.updatedAt || raw?.updated_at || null,
    time: raw?.time || formatNotificationTime(raw?.createdAt || raw?.created_at)
  };
};

/**
 * Trích xuất ApiResponse<PageResponse<NotificationResponse>> thành dữ liệu chuẩn cho UI
 */
export const extractNotificationPage = (res) => {
  const payload = res?.data ?? res;
  if (Array.isArray(payload)) {
    const items = payload.map(normalizeNotification);
    return {
      items,
      page: 0,
      size: items.length,
      totalElements: items.length,
      totalPages: 1,
      last: true
    };
  }
  const content = Array.isArray(payload?.content) ? payload.content : [];
  return {
    items: content.map(normalizeNotification),
    page: Number.isFinite(payload?.page) ? payload.page : 0,
    size: Number.isFinite(payload?.size) ? payload.size : content.length || 20,
    totalElements: Number.isFinite(payload?.totalElements) ? payload.totalElements : content.length,
    totalPages: Number.isFinite(payload?.totalPages) ? payload.totalPages : 1,
    last: typeof payload?.last === 'boolean' ? payload.last : true
  };
};

/**
 * Kiểm tra phiên hiện tại có thể gọi Notification Service thật hay không (có UUID hợp lệ)
 */
export const canCallNotificationService = () => {
  const { userId } = resolveSessionIdentity();
  return Boolean(userId);
};

/**
 * Trích xuất thông báo lỗi từ chuẩn RFC 7807 ProblemDetail hoặc lỗi axios thông thường
 */
export const getNotificationErrorMessage = (err, fallback = 'Không thể kết nối Notification Service') => {
  return (
    err?.response?.data?.detail ||
    err?.response?.data?.message ||
    err?.response?.data?.title ||
    err?.message ||
    fallback
  );
};

function requireRealUserHeaders() {
  const { userId, roles } = resolveSessionIdentity();
  if (!userId) {
    throw new Error('Không xác định được UUID người dùng (X-User-Id) để truy vấn thông báo.');
  }
  const headers = { 'X-User-Id': userId };
  if (roles && roles.length > 0) {
    headers['X-User-Roles'] = roles.join(',');
  }
  return headers;
}

/**
 * 1. Nhóm API Quản lý Thông báo Cá nhân (NotificationController)
 * Base Path: /api/v1/notifications
 */
export const notificationController = {
  /**
   * Lấy danh sách thông báo phân trang và lọc theo trạng thái đọc / loại nghiệp vụ
   * GET /api/v1/notifications
   * @param {{ page?: number, size?: number, isRead?: boolean, type?: string, sort?: string }} [params]
   */
  getNotifications: (params = {}) => {
    const headers = requireRealUserHeaders();
    const query = {
      page: params.page ?? 0,
      size: params.size ?? 20,
      sort: params.sort || 'createdAt,desc'
    };
    if (typeof params.isRead === 'boolean') {
      query.isRead = params.isRead;
    }
    if (params.type && String(params.type).toUpperCase() !== 'ALL') {
      query.type = String(params.type).toUpperCase();
    }
    return notificationClient.get('/api/v1/notifications', { params: query, headers });
  },

  /**
   * Lấy tổng số thông báo chưa đọc của người dùng hiện tại
   * GET /api/v1/notifications/unread-count
   */
  getUnreadCount: () => {
    const headers = requireRealUserHeaders();
    return notificationClient.get('/api/v1/notifications/unread-count', { headers });
  },

  /**
   * Lấy thông tin chi tiết một thông báo theo ID
   * GET /api/v1/notifications/{id}
   * @param {string} id - UUID của thông báo
   */
  getNotificationById: (id) => {
    const headers = requireRealUserHeaders();
    return notificationClient.get(`/api/v1/notifications/${encodeURIComponent(id)}`, { headers });
  },

  /**
   * Đánh dấu một thông báo là đã đọc
   * PATCH /api/v1/notifications/{id}/read
   * @param {string} id - UUID của thông báo
   */
  markAsRead: (id) => {
    const headers = requireRealUserHeaders();
    return notificationClient.patch(`/api/v1/notifications/${encodeURIComponent(id)}/read`, null, { headers });
  },

  /**
   * Đánh dấu toàn bộ thông báo chưa đọc của người dùng là đã đọc
   * PATCH /api/v1/notifications/read-all
   */
  markAllAsRead: () => {
    const headers = requireRealUserHeaders();
    return notificationClient.patch('/api/v1/notifications/read-all', null, { headers });
  },

  /**
   * Xóa mềm (soft-delete) một thông báo theo ID
   * DELETE /api/v1/notifications/{id}
   * @param {string} id - UUID của thông báo
   */
  deleteNotification: (id) => {
    const headers = requireRealUserHeaders();
    return notificationClient.delete(`/api/v1/notifications/${encodeURIComponent(id)}`, { headers });
  }
};

/**
 * 2. Nhóm API Thống kê Nội bộ Notification Service (NotificationMetricsController)
 * Base Path: /internal/notifications/metrics
 * Lưu ý: API Gateway mặc định chặn /internal/** (403); hoạt động trực tiếp qua Vite proxy dev hoặc internal network.
 */
export const notificationMetricsController = {
  /**
   * Lấy chỉ số vận hành Notification Service
   * GET /internal/notifications/metrics
   */
  getMetrics: () => {
    return notificationClient.get('/internal/notifications/metrics');
  }
};

const notificationService = {
  ...notificationController,
  getMetrics: notificationMetricsController.getMetrics,
  NOTIFICATION_TYPES,
  NOTIFICATION_TYPE_META,
  normalizeNotification,
  extractNotificationPage,
  formatNotificationTime,
  canCallNotificationService,
  getNotificationErrorMessage
};

export default notificationService;
