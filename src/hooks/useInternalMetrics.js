import { useState, useCallback } from 'react';
import { internalController } from '../api/auth-service';
import { notificationMetricsController } from '../api/notification-service';

/**
 * Hook quản lý Giao tiếp Nội bộ & Số liệu Thống kê (UserMetricsController & NotificationMetricsController)
 * Base Path: /api/internal | /internal/notifications/metrics
 */
export function useInternalMetrics() {
  const [metrics, setMetrics] = useState(null);
  const [notificationMetrics, setNotificationMetrics] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  /**
   * Lấy số liệu thống kê người dùng (tổng user, active, pending, locked, theo role)
   */
  const fetchMetrics = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await internalController.getUserMetrics();
      const data = res?.data || res;
      setMetrics(data);
      return data;
    } catch (err) {
      console.warn('User metrics API currently not responding, waiting for backend service:', err);
      setError(err?.response?.data?.message || 'Không thể tải số liệu thống kê');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Lấy số liệu thống kê vận hành Notification Service
   * GET /internal/notifications/metrics
   */
  const fetchNotificationMetrics = useCallback(async () => {
    try {
      const res = await notificationMetricsController.getMetrics();
      const data = res?.data ?? res;
      setNotificationMetrics(data);
      return data;
    } catch (err) {
      console.warn('Notification metrics API currently not responding:', err);
      return null;
    }
  }, []);

  /**
   * Lấy thông tin user nội bộ
   */
  const fetchInternalUser = async (userId) => {
    try {
      setLoading(true);
      const res = await internalController.getInternalUserById(userId);
      return res?.data || res;
    } catch (err) {
      console.error('Error fetching internal user:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    metrics,
    notificationMetrics,
    loading,
    error,
    fetchMetrics,
    fetchNotificationMetrics,
    fetchInternalUser
  };
}

export default useInternalMetrics;
