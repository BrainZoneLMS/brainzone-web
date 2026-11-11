import { useState, useCallback } from 'react';
import { auditLogController } from '../api/auth-service';

/**
 * Hook quản lý Nhật ký Kiểm toán (AuditLogController)
 * Base Path: /api/v1/admin/audit-logs
 */
export function useAuditLogs() {
  const [auditLogs, setAuditLogs] = useState([]);
  const [selectedLog, setSelectedLog] = useState(null);
  const [pageInfo, setPageInfo] = useState({
    page: 0,
    size: 10,
    totalPages: 1,
    totalElements: 0,
  });
  const [loading, setLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState(null);

  /**
   * Tra cứu, tìm kiếm và phân trang nhật ký kiểm toán hệ thống
   * GET /api/v1/admin/audit-logs
   */
  const fetchAuditLogs = useCallback(async (params = {}) => {
    try {
      setLoading(true);
      setError(null);
      const res = await auditLogController.getAuditLogs(params);
      const data = res?.data || res;
      if (data && Array.isArray(data.content)) {
        const resolvedSize = Number(data.size ?? params.size ?? 10) || 10;
        const resolvedPage = Number(data.page ?? data.number ?? params.page ?? 0) || 0;
        const resolvedTotal = Number(data.totalElements ?? data.content.length) || 0;
        const resolvedTotalPages =
          Number(data.totalPages) ||
          Math.max(1, Math.ceil(resolvedTotal / Math.max(1, resolvedSize)));

        setAuditLogs(data.content);
        setPageInfo({
          page: resolvedPage,
          size: resolvedSize,
          totalPages: resolvedTotalPages,
          totalElements: resolvedTotal,
        });
      } else if (Array.isArray(data)) {
        setAuditLogs(data);
        setPageInfo({
          page: 0,
          size: data.length || 10,
          totalPages: 1,
          totalElements: data.length,
        });
      }
      return data;
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Không thể tải nhật ký kiểm toán';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Xem chi tiết một bản ghi nhật ký kiểm toán cụ thể
   * GET /api/v1/admin/audit-logs/{auditLogId}
   */
  const fetchAuditLogById = useCallback(async (auditLogId) => {
    try {
      setDetailLoading(true);
      const res = await auditLogController.getAuditLogById(auditLogId);
      const data = res?.data || res;
      if (data) {
        setSelectedLog(data);
      }
      return data;
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Không thể tải chi tiết nhật ký';
      throw new Error(msg);
    } finally {
      setDetailLoading(false);
    }
  }, []);

  return {
    auditLogs,
    selectedLog,
    pageInfo,
    loading,
    detailLoading,
    error,
    setSelectedLog,
    fetchAuditLogs,
    fetchAuditLogById,
  };
}

export default useAuditLogs;
