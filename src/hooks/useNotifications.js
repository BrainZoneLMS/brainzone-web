import { useState, useCallback, useEffect, useRef } from 'react';
import notificationService, {
  normalizeNotification,
  extractNotificationPage,
  canCallNotificationService,
  getNotificationErrorMessage
} from '../api/notification-service';
import { resolveSessionIdentity } from '../api/axiosClientApi';
import { useAuth } from './useAuth';

const DEMO_STANDARD_NOTIFICATIONS = [
  {
    id: 'demo-notif-1',
    type: 'COMMUNITY',
    title: 'Giảng viên đã phản hồi câu hỏi',
    message: 'TS. Nguyễn Hoàng Nam đã giải đáp thắc mắc của bạn tại bài học 3.2: Saga Pattern.',
    time: '15 phút trước',
    isRead: false,
    icon: 'chat',
    iconColor: 'text-blue-600 bg-blue-50'
  },
  {
    id: 'demo-notif-2',
    type: 'COURSE',
    title: 'Mở khóa chương học mới',
    message: 'Chương 4: Distributed Caching & Redis Cluster đã sẵn sàng theo tiến độ học của bạn.',
    time: '2 giờ trước',
    isRead: false,
    icon: 'play_lesson',
    iconColor: 'text-emerald-600 bg-emerald-50'
  },
  {
    id: 'demo-notif-3',
    type: 'SYSTEM',
    title: 'Phiên làm việc được bảo vệ',
    message: 'Hệ thống đã tự động gia hạn phiên đăng nhập an toàn để bạn tiếp tục thao tác.',
    time: '5 giờ trước',
    isRead: false,
    icon: 'security',
    iconColor: 'text-amber-600 bg-amber-50'
  }
];

const DEMO_ADMIN_NOTIFICATIONS = [
  {
    id: 'adm-notif-1',
    type: 'COURSE',
    title: 'Khóa học mới gửi thẩm định',
    message: '"High-Throughput Microservices" bởi TS. Nguyễn Hoàng Nam đã hoàn thiện 6 module và gửi duyệt phát hành lần đầu.',
    data: { ref: '#CRS-8821', category: 'approval', targetTab: 'approvalNew' },
    time: '10 phút trước',
    isRead: false,
    icon: 'assignment',
    iconColor: 'bg-amber-100 text-amber-800'
  },
  {
    id: 'adm-notif-2',
    type: 'COMMUNITY',
    title: 'Báo cáo khiếu nại bản quyền bài giảng',
    message: 'Khóa học "Fullstack React Node" nhận 3 báo cáo bản quyền tài liệu từ tác giả gốc. Cần thẩm định và quyết định tạm ẩn.',
    data: { ref: '#VIO-102', category: 'violations', targetTab: 'violations' },
    time: '25 phút trước',
    isRead: false,
    icon: 'warning',
    iconColor: 'bg-rose-100 text-[#E5382E]'
  },
  {
    id: 'adm-notif-3',
    type: 'COURSE',
    title: 'Bản cập nhật khóa học sẵn sàng duyệt',
    message: 'Khóa học "Lập trình Go & Distributed Systems Core" (CRS-2048) gửi bản cập nhật bổ sung Chương 4.',
    data: { ref: '#CRS-2048', category: 'approval', targetTab: 'approvalUpdate' },
    time: '1 giờ trước',
    isRead: true,
    icon: 'difference',
    iconColor: 'bg-blue-100 text-blue-700'
  },
  {
    id: 'adm-notif-4',
    type: 'SYSTEM',
    title: 'Cảnh báo độ trễ dịch vụ Video Streaming',
    message: 'Độ trễ P99 của cụm Video Service tăng lên 68ms (vượt ngưỡng cảnh báo 50ms) trong giờ cao điểm.',
    data: { ref: '#SRV-STREAM', category: 'services', targetTab: 'services' },
    time: '3 giờ trước',
    isRead: true,
    icon: 'dns',
    iconColor: 'bg-purple-100 text-purple-700'
  },
  {
    id: 'adm-notif-5',
    type: 'SYSTEM',
    title: 'Phiên xác thực quản trị viên mới',
    message: 'Hệ thống ghi nhận phiên xác thực thành công của tài khoản Root Admin từ IP 118.69.182.44 (Hà Nội, VN).',
    data: { ref: '#AUD-9821', category: 'audit', targetTab: 'audit' },
    time: '1 ngày trước',
    isRead: true,
    icon: 'security',
    iconColor: 'bg-emerald-100 text-emerald-700'
  },
  {
    id: 'adm-notif-6',
    type: 'SYSTEM',
    title: 'Bảo trì & Tối ưu chỉ mục PostgreSQL hoàn tất',
    message: 'Tiến trình VACUUM ANALYZE định kỳ trên cơ sở dữ liệu Course DB và User DB đã hoàn tất 100%.',
    data: { ref: '#DB-MAINT', category: 'services', targetTab: 'services' },
    time: '2 ngày trước',
    isRead: true,
    icon: 'database',
    iconColor: 'bg-slate-100 text-slate-700'
  }
];

function getInitialDemoList(variant) {
  const source = variant === 'admin' ? DEMO_ADMIN_NOTIFICATIONS : DEMO_STANDARD_NOTIFICATIONS;
  return source.map((item) => normalizeNotification(item));
}

/**
 * Hook quản lý Thông báo trong ứng dụng (Notification Service - Port 8086)
 * Base Path: /api/v1/notifications
 * Hỗ trợ tự động fallback dữ liệu mẫu khi đăng nhập tài khoản Demo (`user.isDemo === true`).
 *
 * @param {{ variant?: 'default' | 'admin', pageSize?: number, autoFetch?: boolean }} [options]
 */
export function useNotifications(options = {}) {
  const { variant = 'default', pageSize = 20, autoFetch = true } = options;
  const { user } = useAuth();

  const identity = resolveSessionIdentity();
  const isDemo = Boolean(user?.isDemo ?? identity.isDemo);
  const resolvedUserId = user?.userId || user?.id || identity.userId || null;

  const [notifications, setNotifications] = useState(() => (isDemo ? getInitialDemoList(variant) : []));
  const [unreadCount, setUnreadCount] = useState(() =>
    isDemo ? getInitialDemoList(variant).filter((n) => !n.isRead).length : 0
  );
  const [pagination, setPagination] = useState({
    page: 0,
    size: pageSize,
    totalElements: isDemo ? getInitialDemoList(variant).length : 0,
    totalPages: 1,
    last: true
  });
  const [filters, setFilters] = useState({ isRead: null, type: null });
  const [selectedNotification, setSelectedNotification] = useState(null);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState(null);

  const demoStoreRef = useRef(isDemo ? getInitialDemoList(variant) : []);
  const filtersRef = useRef(filters);
  filtersRef.current = filters;

  // Đồng bộ lại state nếu trạng thái đăng nhập (Demo <-> Real user) thay đổi
  useEffect(() => {
    if (isDemo) {
      const demoItems = getInitialDemoList(variant);
      demoStoreRef.current = demoItems;
      setNotifications(demoItems);
      setUnreadCount(demoItems.filter((n) => !n.isRead).length);
      setPagination({
        page: 0,
        size: pageSize,
        totalElements: demoItems.length,
        totalPages: 1,
        last: true
      });
      setError(null);
    }
  }, [isDemo, variant, pageSize]);

  /**
   * GET /api/v1/notifications/unread-count
   */
  const fetchUnreadCount = useCallback(async () => {
    if (isDemo) {
      const count = demoStoreRef.current.filter((n) => !n.isRead).length;
      setUnreadCount(count);
      return count;
    }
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
  }, [isDemo]);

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

      if (isDemo) {
        let filtered = [...demoStoreRef.current];
        if (typeof nextFilters.isRead === 'boolean') {
          filtered = filtered.filter((n) => n.isRead === nextFilters.isRead);
        }
        if (nextFilters.type && nextFilters.type !== 'ALL') {
          filtered = filtered.filter((n) => n.type === String(nextFilters.type).toUpperCase());
        }
        setNotifications(filtered);
        setUnreadCount(demoStoreRef.current.filter((n) => !n.isRead).length);
        setPagination({
          page: 0,
          size: pageSize,
          totalElements: filtered.length,
          totalPages: 1,
          last: true
        });
        setError(null);
        return { items: filtered, totalElements: filtered.length };
      }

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
    [isDemo, pageSize]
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
      if (isDemo) {
        const found = demoStoreRef.current.find((n) => n.id === id) || null;
        setSelectedNotification(found);
        return found;
      }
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
    [isDemo]
  );

  /**
   * PATCH /api/v1/notifications/{id}/read
   */
  const markAsRead = useCallback(
    async (id) => {
      if (!id) return null;

      if (isDemo) {
        let updatedItem = null;
        demoStoreRef.current = demoStoreRef.current.map((n) => {
          if (n.id === id) {
            updatedItem = {
              ...n,
              isRead: true,
              read: true,
              readAt: n.readAt || new Date().toISOString()
            };
            return updatedItem;
          }
          return n;
        });
        setNotifications((prev) =>
          prev
            .map((n) => (n.id === id && updatedItem ? updatedItem : n))
            .filter((n) => (filtersRef.current.isRead === false ? !n.isRead : true))
        );
        setUnreadCount(demoStoreRef.current.filter((n) => !n.isRead).length);
        if (selectedNotification?.id === id && updatedItem) {
          setSelectedNotification(updatedItem);
        }
        return updatedItem;
      }

      if (!canCallNotificationService()) return null;

      setActionLoading(true);
      try {
        const res = await notificationService.markAsRead(id);
        const updated = normalizeNotification(res?.data ?? res);

        let wasUnread = false;
        setNotifications((prev) => {
          const existing = prev.find((item) => item.id === id);
          wasUnread = existing ? !existing.isRead : true;
          const mapped = prev.map((item) =>
            item.id === id ? { ...item, ...updated, isRead: true, read: true } : item
          );
          if (filtersRef.current.isRead === false) {
            return mapped.filter((item) => !item.isRead);
          }
          return mapped;
        });
        setUnreadCount((prev) => (wasUnread ? Math.max(0, prev - 1) : prev));
        if (selectedNotification?.id === id) {
          setSelectedNotification((prev) => ({ ...prev, ...updated, isRead: true, read: true }));
        }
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
    [isDemo, selectedNotification, fetchUnreadCount]
  );

  /**
   * PATCH /api/v1/notifications/read-all
   */
  const markAllAsRead = useCallback(async () => {
    if (isDemo) {
      const nowIso = new Date().toISOString();
      demoStoreRef.current = demoStoreRef.current.map((n) => ({
        ...n,
        isRead: true,
        read: true,
        readAt: n.readAt || nowIso
      }));
      setNotifications((prev) =>
        filtersRef.current.isRead === false
          ? []
          : prev.map((n) => ({ ...n, isRead: true, read: true, readAt: n.readAt || nowIso }))
      );
      setUnreadCount(0);
      return { updatedCount: demoStoreRef.current.length, markedAt: nowIso };
    }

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
  }, [isDemo, selectedNotification]);

  /**
   * DELETE /api/v1/notifications/{id}
   */
  const deleteNotification = useCallback(
    async (id) => {
      if (!id) return null;

      if (isDemo) {
        const target = demoStoreRef.current.find((n) => n.id === id);
        demoStoreRef.current = demoStoreRef.current.filter((n) => n.id !== id);
        setNotifications((prev) => prev.filter((n) => n.id !== id));
        setUnreadCount(demoStoreRef.current.filter((n) => !n.isRead).length);
        setPagination((prev) => ({
          ...prev,
          totalElements: Math.max(0, prev.totalElements - 1)
        }));
        if (selectedNotification?.id === id) setSelectedNotification(null);
        return target || null;
      }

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
    [isDemo, selectedNotification, fetchUnreadCount]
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
    if (!autoFetch || isDemo || !resolvedUserId) return;
    if (!canCallNotificationService()) return;
    refreshNotifications({ page: 0 });
  }, [autoFetch, isDemo, resolvedUserId, refreshNotifications]);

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
