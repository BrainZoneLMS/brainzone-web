import { useState, useCallback } from 'react';
import { adminController, authController } from '../api/auth-service';

const getEntityId = (user) => user?.userId ?? user?.id;

/**
 * Chuẩn hóa một đối tượng người dùng từ backend UserResponse
 */
export const normalizeUserItem = (u) => {
  if (!u || typeof u !== 'object') return u;

  const userId = u.userId ?? u.id ?? u._id;
  const fullName =
    u.fullName ||
    u.name ||
    [u.firstName, u.lastName].filter(Boolean).join(' ').trim() ||
    u.username ||
    u.email ||
    'Người dùng';

  // Chuẩn hóa danh sách roles
  let rawRoles = u.roles ?? u.role ?? ['ROLE_STUDENT'];
  if (!Array.isArray(rawRoles)) {
    rawRoles = [rawRoles];
  }
  const roles = Array.from(
    new Set(
      rawRoles
        .map((r) => {
          if (typeof r === 'object' && r !== null) {
            return (r.name || r.authority || r.roleName || r.code || r.role || '').trim().toUpperCase();
          }
          return String(r || '').trim().toUpperCase();
        })
        .map((r) => {
          if (r === 'ADMIN' || r === 'ROLE_ADMIN' || r === 'QUẢN TRỊ VIÊN') return 'ROLE_ADMIN';
          if (r === 'INSTRUCTOR' || r === 'ROLE_INSTRUCTOR' || r === 'GIẢNG VIÊN') return 'ROLE_INSTRUCTOR';
          return 'ROLE_STUDENT';
        })
    )
  );

  const rawStatus = String(u.status || 'ACTIVE').toUpperCase();
  const status = rawStatus === 'BANNED' ? 'LOCKED' : rawStatus;

  return {
    ...u,
    userId,
    id: userId,
    fullName,
    name: fullName,
    email: u.email || '',
    roles: roles.length > 0 ? roles : ['ROLE_STUDENT'],
    status,
    createdAt: u.createdAt || u.createdDate || null,
    coursesLabel:
      u.coursesLabel ||
      (typeof u.coursesCount === 'number'
        ? `${u.coursesCount} khóa học`
        : u.lastLoginAt
          ? `Đăng nhập: ${u.lastLoginAt}`
          : '—')
  };
};

/**
 * Trích xuất an toàn dữ liệu phân trang và danh sách người dùng từ ApiResponse<PageResponse<UserResponse>>
 */
export const extractUserPageData = (rawResponse, defaultPage = 0, defaultSize = 20) => {
  let payload = rawResponse;

  // 1. Mở phong bì ApiResponse (nếu bọc trong result hoặc data)
  if (payload && typeof payload === 'object') {
    if (payload.result !== undefined && payload.result !== null) {
      payload = payload.result;
    } else if (
      payload.data !== undefined &&
      payload.data !== null &&
      !Array.isArray(payload) &&
      (typeof payload.data === 'object' || Array.isArray(payload.data))
    ) {
      const isAlreadyPageResponse =
        payload.totalElements !== undefined ||
        payload.totalPages !== undefined ||
        payload.currentPage !== undefined ||
        payload.number !== undefined ||
        payload.page !== undefined;

      if (!isAlreadyPageResponse) {
        payload = payload.data;
      }
    }
  }

  let list = [];
  let page = defaultPage;
  let size = defaultSize;
  let totalElements = 0;
  let totalPages = 1;

  if (Array.isArray(payload)) {
    list = payload;
    totalElements = payload.length;
    totalPages = Math.max(1, Math.ceil(totalElements / Math.max(1, size)));
  } else if (payload && typeof payload === 'object') {
    // Trích xuất mảng danh sách người dùng
    if (Array.isArray(payload.data)) {
      list = payload.data;
    } else if (Array.isArray(payload.content)) {
      list = payload.content;
    } else if (Array.isArray(payload.items)) {
      list = payload.items;
    } else if (Array.isArray(payload.elements)) {
      list = payload.elements;
    } else if (Array.isArray(payload.users)) {
      list = payload.users;
    }

    // Trích xuất metadata phân trang
    page = Number(
      payload.currentPage ??
      payload.page ??
      payload.number ??
      payload.pageNumber ??
      defaultPage
    );
    if (!Number.isFinite(page) || page < 0) page = defaultPage;

    size = Number(
      payload.pageSize ??
      payload.size ??
      defaultSize
    );
    if (!Number.isFinite(size) || size <= 0) size = defaultSize;

    totalElements = Number(
      payload.totalElements ??
      payload.total ??
      payload.totalCount ??
      list.length
    );
    if (!Number.isFinite(totalElements) || totalElements < 0) totalElements = list.length;

    totalPages = Number(
      payload.totalPages ??
      payload.totalPage ??
      Math.max(1, Math.ceil(totalElements / Math.max(1, size)))
    );
    if (!Number.isFinite(totalPages) || totalPages < 1) totalPages = 1;
  }

  return {
    list: list.map(normalizeUserItem),
    pageInfo: {
      page,
      size,
      totalPages,
      totalElements
    }
  };
};

/**
 * Hook quản lý Quản trị Người dùng & Phân quyền (AdminController)
 * Base Path: /api/v1/admin
 */
export function useAdminUsers() {
  const [users, setUsers] = useState([]);
  const [pageInfo, setPageInfo] = useState({
    page: 0,
    size: 20,
    totalPages: 1,
    totalElements: 0,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  /**
   * Lấy danh sách người dùng có phân trang và bộ lọc động từ backend (q, status, role, page, size, sort)
   * GET /api/v1/admin/users
   */
  const fetchUsers = useCallback(async (params = {}) => {
    try {
      setLoading(true);
      setError(null);
      const res = await adminController.getUsers(params);
      const { list, pageInfo: newPageInfo } = extractUserPageData(res, params.page ?? 0, params.size ?? 20);

      setUsers(list);
      setPageInfo(newPageInfo);
      return { list, pageInfo: newPageInfo, raw: res };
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
      setUsers((prev) => prev.map((u) => (getEntityId(u) === userId ? { ...u, roles } : u)));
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
      setUsers((prev) => prev.map((u) => (getEntityId(u) === userId ? { ...u, status } : u)));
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
      setUsers((prev) => prev.filter((u) => getEntityId(u) !== userId));
      setPageInfo((prev) => ({
        ...prev,
        totalElements: Math.max(0, prev.totalElements - 1),
      }));
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Xóa người dùng thất bại';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  /**
   * Truy vấn thông tin chi tiết một người dùng theo userId
   * GET /api/v1/admin/users/{userId}
   */
  const getUserById = useCallback(async (userId) => {
    try {
      setLoading(true);
      setError(null);
      const res = await adminController.getUserById(userId);
      const data = res?.data ?? res?.result ?? res;
      return normalizeUserItem(data);
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Không thể tải chi tiết người dùng';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    users,
    pageInfo,
    loading,
    error,
    fetchUsers,
    createUser,
    updateUserRoles,
    updateUserStatus,
    deleteUser,
    getUserById
  };
}

export default useAdminUsers;
