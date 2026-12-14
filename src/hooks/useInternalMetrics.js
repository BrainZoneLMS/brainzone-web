import { useState, useCallback } from 'react';
import axiosClientApi from '../api/axiosClientApi';
import { adminController, internalController } from '../api/auth-service';
import { notificationMetricsController } from '../api/notification-service';

/**
 * Hook quản lý Số liệu Thống kê Quản trị & Sức khỏe Microservices (Option 2B)
 * - Users metrics: GET /api/v1/admin/users/metrics?range=...
 * - Course metrics: GET /api/v1/admin/courses/metrics
 * - Enrollment metrics: GET /api/v1/enrollments/admin/metrics?range=...
 * - Services summary: GET /actuator/services-summary
 * - Notification metrics: GET /internal/notifications/metrics
 */
export function useInternalMetrics() {
  const [metrics, setMetrics] = useState(null);
  const [courseMetrics, setCourseMetrics] = useState(null);
  const [enrollmentMetrics, setEnrollmentMetrics] = useState(null);
  const [servicesSummary, setServicesSummary] = useState(null);
  const [notificationMetrics, setNotificationMetrics] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  /**
   * Lấy số liệu thống kê người dùng qua Admin Endpoint (tránh 403 /api/internal/** qua Gateway)
   */
  const fetchMetrics = useCallback(async (range = '24h') => {
    try {
      setLoading(true);
      setError(null);
      const res = await adminController.getUserMetrics(range);
      const data = res?.data || res;
      setMetrics(data);
      return data;
    } catch (err) {
      console.warn('Admin user metrics API currently not responding:', err);
      setError(err?.response?.data?.message || 'Không thể tải số liệu thống kê người dùng');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Lấy thống kê khóa học thực tế từ course-service
   * GET /api/v1/admin/courses/metrics
   */
  const fetchCourseMetrics = useCallback(async () => {
    try {
      const res = await axiosClientApi.get('/api/v1/admin/courses/metrics');
      const data = res?.data ?? res;
      setCourseMetrics(data);
      return data;
    } catch (err) {
      console.warn('Admin course metrics API currently not responding:', err);
      return null;
    }
  }, []);

  /**
   * Lấy thống kê ghi danh & tiến độ thực tế từ enrollment-service
   * GET /api/v1/enrollments/admin/metrics?range=...
   */
  const fetchEnrollmentMetrics = useCallback(async (range = '7d') => {
    try {
      const res = await axiosClientApi.get('/api/v1/enrollments/admin/metrics', {
        params: { range }
      });
      const data = res?.data ?? res;
      setEnrollmentMetrics(data);
      return data;
    } catch (err) {
      console.warn('Admin enrollment metrics API currently not responding:', err);
      return null;
    }
  }, []);

  /**
   * Kiểm tra sức khỏe đồng thời tất cả microservices qua Gateway /actuator/services-summary
   */
  const fetchServicesSummary = useCallback(async () => {
    try {
      const res = await fetch('/actuator/services-summary');
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      setServicesSummary(data);
      return data;
    } catch (err) {
      console.warn('Gateway services summary endpoint unavailable:', err);
      return null;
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
    courseMetrics,
    enrollmentMetrics,
    servicesSummary,
    notificationMetrics,
    loading,
    error,
    fetchMetrics,
    fetchCourseMetrics,
    fetchEnrollmentMetrics,
    fetchServicesSummary,
    fetchNotificationMetrics,
    fetchInternalUser
  };
}

export default useInternalMetrics;
