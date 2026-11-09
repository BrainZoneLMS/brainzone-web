import { useState, useCallback } from 'react';
import { internalController } from '../api/auth-service';

/**
 * Hook quản lý Giao tiếp Nội bộ & Số liệu Thống kê (UserMetricsController)
 * Base Path: /api/internal
 */
export function useInternalMetrics() {
  const [metrics, setMetrics] = useState(null);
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
    loading,
    error,
    fetchMetrics,
    fetchInternalUser
  };
}

export default useInternalMetrics;
