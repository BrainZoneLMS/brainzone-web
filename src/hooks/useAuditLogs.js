import { useState, useCallback } from 'react';
import { auditLogController } from '../api/auth-service';

/**
 * Hook quản lý Nhật ký Kiểm toán (AuditLogController)
 * Base Path: /api/v1/admin/audit-logs
 */
export function useAuditLogs() {
  const [auditLogs, setAuditLogs] = useState([]);
  const [selectedLog, setSelectedLog] = useState(null);
  const [pageInfo, setPageInfo] = useState({ page: 0, size: 20, totalPages: 1, totalElements: 0 });
  const [loading, setLoading] = useState(false);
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
      if (data?.content) {
        setAuditLogs(data.content);
        setPageInfo({
          page: data.number || 0,
          size: data.size || 20,
          totalPages: data.totalPages || 1,
          totalElements: data.totalElements || data.content.length
        });
      } else if (Array.isArray(data)) {
        setAuditLogs(data);
        setPageInfo({ page: 0, size: data.length, totalPages: 1, totalElements: data.length });
      }
      return data;
    } catch (err) {
      const msg = err?.response?.data?.message || 'Không thể tải nhật ký kiểm toán';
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
  const fetchAuditLogById = async (auditLogId) => {
    try {
      setLoading(true);
      setError(null);
      const res = await auditLogController.getAuditLogById(auditLogId);
      const data = res?.data || res;
      setSelectedLog(data);
      return data;
    } catch (err) {
      const msg = err?.response?.data?.message || 'Không thể tải chi tiết nhật ký';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    auditLogs,
    selectedLog,
    pageInfo,
    loading,
    error,
    fetchAuditLogs,
    fetchAuditLogById
  };
}

export default useAuditLogs;
