import { useState, useCallback } from 'react';
import { adminController } from '../api/auth-service';

/**
 * Hook quản lý Quản trị Người dùng & Phân quyền (AdminController)
 * Base Path: /api/v1/admin
 */
export function useAdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  /**
   * Lấy danh sách toàn bộ người dùng
   * GET /api/v1/admin/users
   */
  const fetchUsers = useCallback(async (params = {}) => {
    try {
      setLoading(true);
      setError(null);
      const res = await adminController.getUsers(params);
      const data = res?.data || res;
      setUsers(Array.isArray(data) ? data : data?.content || []);
      return data;
    } catch (err) {
      const msg = err?.response?.data?.message || 'Không thể tải danh sách người dùng';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Cấp phát / thay đổi quyền hạn (vai trò) người dùng
   * PUT /api/v1/admin/{userId}/roles
   */
  const updateUserRoles = async (userId, roles) => {
    try {
      setLoading(true);
      setError(null);
      await adminController.updateUserRoles(userId, { roles });
      // Cập nhật state local
      setUsers(prev => prev.map(u => u.userId === userId ? { ...u, roles } : u));
    } catch (err) {
      const msg = err?.response?.data?.message || 'Cập nhật vai trò thất bại';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  /**
   * Khóa (LOCKED) hoặc Mở khóa (ACTIVE) tài khoản
   * PATCH /api/v1/admin/{userId}/status
   */
  const updateUserStatus = async (userId, status, reason = '') => {
    try {
      setLoading(true);
      setError(null);
      await adminController.updateUserStatus(userId, { status, reason });
      // Cập nhật state local
      setUsers(prev => prev.map(u => u.userId === userId ? { ...u, status } : u));
    } catch (err) {
      const msg = err?.response?.data?.message || 'Cập nhật trạng thái thất bại';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  /**
   * Xóa người dùng theo ID
   * DELETE /api/v1/admin/delete/{userId}
   */
  const deleteUser = async (userId) => {
    try {
      setLoading(true);
      setError(null);
      await adminController.deleteUser(userId);
      setUsers(prev => prev.filter(u => u.userId !== userId));
    } catch (err) {
      const msg = err?.response?.data?.message || 'Xóa người dùng thất bại';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    users,
    loading,
    error,
    fetchUsers,
    updateUserRoles,
    updateUserStatus,
    deleteUser
  };
}

export default useAdminUsers;
