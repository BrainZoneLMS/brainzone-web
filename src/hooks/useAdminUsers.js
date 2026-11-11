import { useState, useCallback } from 'react';
import { adminController, authController } from '../api/auth-service';

const getEntityId = (user) => user?.userId ?? user?.id;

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
      const data = res?.data ?? res;
      const list = Array.isArray(data) ? data : data?.content || [];
      setUsers(list);
      return data;
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Không thể tải danh sách người dùng';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Tạo người dùng mới qua AuthController (/api/v1/auth/register)
   * và cấp vai trò nếu khác mặc định ROLE_STUDENT
   */
  const createUser = async ({ fullName, email, password, roles = ['ROLE_STUDENT'] }) => {
    try {
      setLoading(true);
      setError(null);
      const res = await authController.register({
        fullName,
        email,
        password,
        confirmPassword: password
      });
      const created = res?.data ?? res;
      const newUserId = created?.userId ?? created?.id;

      let roleWarning = null;
      if (newUserId && Array.isArray(roles) && roles.length > 0 && !(roles.length === 1 && roles[0] === 'ROLE_STUDENT')) {
        try {
          await adminController.updateUserRoles(newUserId, { roles });
        } catch (roleErr) {
          roleWarning = roleErr?.response?.data?.message || 'Đã tạo tài khoản nhưng chưa cập nhật được vai trò.';
        }
      }

      await fetchUsers();
      return { created, roleWarning };
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Tạo tài khoản thất bại';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  };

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
      setUsers(prev => prev.map(u => getEntityId(u) === userId ? { ...u, roles } : u));
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Cập nhật vai trò thất bại';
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
      setUsers(prev => prev.map(u => getEntityId(u) === userId ? { ...u, status } : u));
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Cập nhật trạng thái thất bại';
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
      setUsers(prev => prev.filter(u => getEntityId(u) !== userId));
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Xóa người dùng thất bại';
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
    createUser,
    updateUserRoles,
    updateUserStatus,
    deleteUser
  };
}

export default useAdminUsers;
