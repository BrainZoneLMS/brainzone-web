import { useState, useCallback, useEffect, useRef } from 'react';
import notificationService, {
  normalizeNotification,
  extractNotificationPage,
  canCallNotificationService,
  getNotificationErrorMessage
} from '../api/notification-service';
import { resolveSessionIdentity } from '../api/axiosClientApi';
import { useAuth } from './useAuth';

/**
 * Hook quản lý Thông báo trong ứng dụng (Notification Service - Port 8086)
 * Base Path: /api/v1/notifications
 *
 * @param {{ variant?: 'default' | 'admin', pageSize?: number, autoFetch?: boolean }} [options]
 */
export function useNotifications(options = {}) {
  const { variant = 'default', pageSize = 20, autoFetch = true } = options;
  const { user } = useAuth();
  const isDemo = Boolean(user?.isDemo);

  const identity = resolveSessionIdentity();
  const resolvedUserId = user?.userId || user?.id || identity.userId || null;

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pagination, setPagination] = useState({
    page: 0,
    size: pageSize,
    totalElements: 0,
    totalPages: 1,
    last: true
  });
  const [filters, setFilters] = useState({ isRead: null, type: null });
  const [selectedNotification, setSelectedNotification] = useState(null);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState(null);

  const filtersRef = useRef(filters);
  filtersRef.current = filters;

  /**
   * GET /api/v1/notifications/unread-count
   */
  const fetchUnreadCount = useCallback(async () => {
    if (!canCallNotificationService()) {
      setUnreadCount(0);
      return 0;
    }
    try {
      const res = await notificationService.getUnreadCount();
      const data = res?.data ?? res;
      const count = Number(data?.unreadCount ?? 0);
      setUnreadCount(Number.isFinite(count) ? count : 0);
      return count;
    } catch (err) {
      console.warn('Notification unread-count unavailable:', err);
      return null;
    }
  }, []);

  /**
   * GET /api/v1/notifications
   */
  const fetchNotifications = useCallback(
    async (overrideParams = {}, { append = false } = {}) => {
      const nextFilters = {
        isRead:
          overrideParams.isRead !== undefined ? overrideParams.isRead : filtersRef.current.isRead,
        type: overrideParams.type !== undefined ? overrideParams.type : filtersRef.current.type
      };
      setFilters(nextFilters);

      if (!canCallNotificationService()) {
        setNotifications([]);
        setUnreadCount(0);
        return { items: [], totalElements: 0 };
      }

      const targetPage = overrideParams.page ?? 0;
      const targetSize = overrideParams.size ?? pageSize;

      setLoading(true);
      setError(null);
      try {
        const res = await notificationService.getNotifications({
          page: targetPage,
          size: targetSize,
          isRead: typeof nextFilters.isRead === 'boolean' ? nextFilters.isRead : undefined,
          type: nextFilters.type && nextFilters.type !== 'ALL' ? nextFilters.type : undefined,
          sort: overrideParams.sort || 'createdAt,desc'
        });

        const parsed = extractNotificationPage(res);
        setNotifications((prev) => {
          if (!append) return parsed.items;
          const seen = new Set(prev.map((p) => p.id));
          return [...prev, ...parsed.items.filter((item) => !seen.has(item.id))];
        });
        setPagination({
          page: parsed.page,
          size: parsed.size,
          totalElements: parsed.totalElements,
          totalPages: parsed.totalPages,
          last: parsed.last
        });
        return parsed;
      } catch (err) {
        const msg = getNotificationErrorMessage(err, 'Không thể tải danh sách thông báo');
        setError(msg);
        console.warn('Notification list fetch error:', msg, err);
        return null;
      } finally {
        setLoading(false);
      }
    },
    [pageSize]
  );

  /**
   * Đồng bộ song song danh sách thông báo và số lượng chưa đọc
   */
  const refreshNotifications = useCallback(
    async (overrideParams = {}) => {
      const [pageResult, countResult] = await Promise.all([
        fetchNotifications(overrideParams),
        fetchUnreadCount()
      ]);
      return { pageResult, countResult };
    },
    [fetchNotifications, fetchUnreadCount]
  );

  /**
   * GET /api/v1/notifications/{id}
   */
  const fetchNotificationDetail = useCallback(
    async (id) => {
      if (!id) return null;
      if (!canCallNotificationService()) return null;

      setDetailLoading(true);
      try {
        const res = await notificationService.getNotificationById(id);
        const normalized = normalizeNotification(res?.data ?? res);
        setSelectedNotification(normalized);
        setNotifications((prev) => prev.map((n) => (n.id === normalized.id ? normalized : n)));
        return normalized;
      } catch (err) {
        const msg = getNotificationErrorMessage(err, 'Không thể tải chi tiết thông báo');
        setError(msg);
        throw err;
      } finally {
        setDetailLoading(false);
      }
    },
    []
  );

  /**
   * PATCH /api/v1/notifications/{id}/read
   */
  const markAsRead = useCallback(
    async (id) => {
      if (!id) return null;
      if (!canCallNotificationService()) return null;

      setActionLoading(true);
      try {
        const res = await notificationService.markAsRead(id);
        const rawPayload = res?.data ?? res;
        const hasBody =
          rawPayload && typeof rawPayload === 'object' && Object.keys(rawPayload).length > 0;
        const updated = hasBody ? normalizeNotification(rawPayload) : null;
        const readAtFallback = updated?.readAt || new Date().toISOString();

        let wasUnread = false;
        setNotifications((prev) => {
          const existing = prev.find((item) => item.id === id);
          wasUnread = existing ? !existing.isRead : true;
          const mapped = prev.map((item) =>
            item.id === id
              ? {
                  ...item,
                  ...(updated && updated.id ? updated : {}),
                  isRead: true,
                  read: true,
                  readAt: updated?.readAt || item.readAt || readAtFallback
                }
              : item
          );
          if (filtersRef.current.isRead === false) {
            return mapped.filter((item) => !item.isRead);
          }
          return mapped;
        });
        setUnreadCount((prev) => (wasUnread ? Math.max(0, prev - 1) : prev));
        setSelectedNotification((prev) =>
          prev?.id === id
            ? {
                ...prev,
                ...(updated && updated.id ? updated : {}),
                isRead: true,
                read: true,
                readAt: updated?.readAt || prev.readAt || readAtFallback
              }
            : prev
        );
        fetchUnreadCount();
        return updated;
      } catch (err) {
        const msg = getNotificationErrorMessage(err, 'Không thể đánh dấu thông báo đã đọc');
        setError(msg);
        throw err;
      } finally {
        setActionLoading(false);
      }
    },
    [fetchUnreadCount]
  );

  /**
   * PATCH /api/v1/notifications/read-all
   */
  const markAllAsRead = useCallback(async () => {
    if (!canCallNotificationService()) return null;

    setActionLoading(true);
    try {
      const res = await notificationService.markAllAsRead();
      const data = res?.data ?? res;
      const markedAt = data?.markedAt || new Date().toISOString();
      setNotifications((prev) =>
        filtersRef.current.isRead === false
          ? []
          : prev.map((n) => ({ ...n, isRead: true, read: true, readAt: n.readAt || markedAt }))
      );
      setUnreadCount(0);
      if (selectedNotification) {
        setSelectedNotification((prev) =>
          prev ? { ...prev, isRead: true, read: true, readAt: prev.readAt || markedAt } : prev
        );
      }
      return data;
    } catch (err) {
      const msg = getNotificationErrorMessage(err, 'Không thể đánh dấu đọc tất cả thông báo');
      setError(msg);
      throw err;
    } finally {
      setActionLoading(false);
    }
  }, [selectedNotification]);

  /**
   * DELETE /api/v1/notifications/{id}
   */
  const deleteNotification = useCallback(
    async (id) => {
      if (!id) return null;
      if (!canCallNotificationService()) return null;

      setActionLoading(true);
      try {
        const res = await notificationService.deleteNotification(id);
        let removedWasUnread = false;
        setNotifications((prev) => {
          const target = prev.find((n) => n.id === id);
          removedWasUnread = Boolean(target && !target.isRead);
          return prev.filter((n) => n.id !== id);
        });
        setPagination((prev) => ({
          ...prev,
          totalElements: Math.max(0, prev.totalElements - 1)
        }));
        if (removedWasUnread) {
          setUnreadCount((prev) => Math.max(0, prev - 1));
        }
        if (selectedNotification?.id === id) setSelectedNotification(null);
        fetchUnreadCount();
        return res?.data ?? res;
      } catch (err) {
        const msg = getNotificationErrorMessage(err, 'Không thể xóa thông báo');
        setError(msg);
        throw err;
      } finally {
        setActionLoading(false);
      }
    },
    [selectedNotification, fetchUnreadCount]
  );

  /**
   * Tải trang tiếp theo cho phân trang
   */
  const loadMore = useCallback(() => {
    if (loading || pagination.last) return Promise.resolve(null);
    return fetchNotifications({ page: pagination.page + 1 }, { append: true });
  }, [loading, pagination.last, pagination.page, fetchNotifications]);

  // Tự động tải thông báo khi có phiên thật hợp lệ
  useEffect(() => {
    if (!autoFetch || !resolvedUserId) return;
    if (!canCallNotificationService()) return;
    refreshNotifications({ page: 0 });
  }, [autoFetch, resolvedUserId, refreshNotifications]);

  return {
    notifications,
    unreadCount,
    pagination,
    filters,
    selectedNotification,
    setSelectedNotification,
    loading,
    actionLoading,
    detailLoading,
    error,
    isDemo,
    fetchNotifications,
    fetchUnreadCount,
    refreshNotifications,
    fetchNotificationDetail,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    loadMore
  };
}

export default useNotifications;
