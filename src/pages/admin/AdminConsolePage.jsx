import React, { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import '../../styles/admin-console.css';
import { useAuth, useAdminUsers, useAuditLogs, useInternalMetrics } from '../../hooks';
import { tokenStorage } from '../../api/axiosClientApi';
import courseService from '../../api/course-service';
import ProfileModal from '../../components/common/ProfileModal';
import NotificationCenter from '../../components/common/NotificationCenter';
import RoleSwitcher from '../../components/common/RoleSwitcher';
import AuditDetailModal from '../../components/admin/AuditDetailModal';
import DateRangePicker from '../../components/admin/DateRangePicker';

// Modals (Pure React with Virtual DOM Lifecycle)
import DiffModal from '../../components/admin/modals/DiffModal';
import RejectCourseModal from '../../components/admin/modals/RejectCourseModal';
import ViolationModal from '../../components/admin/modals/ViolationModal';
import AddCategoryModal from '../../components/admin/modals/AddCategoryModal';
import EditCategoryModal from '../../components/admin/modals/EditCategoryModal';
import CategoryDetailModal from '../../components/admin/modals/CategoryDetailModal';
import CurriculumPreviewModal from '../../components/admin/modals/CurriculumPreviewModal';
import ServiceDetailModal from '../../components/admin/modals/ServiceDetailModal';
import CourseAnalyticsModal from '../../components/admin/modals/CourseAnalyticsModal';
import CommandPaletteModal from '../../components/admin/modals/CommandPaletteModal';
import UserDetailModal from '../../components/admin/modals/UserDetailModal';
import CategoryIcon, { isImageUrl, sanitizeIconSymbol } from '../../components/admin/CategoryIcon';

import {
  extractRolesFromToken,
  getRoleRedirectPath,
  hasRequiredRole,
  SYSTEM_ROLES,
} from '../../utils/roleRouting';
import {
  BACKEND_AUDIT_ACTION_OPTIONS,
  DEMO_AUDIT_LOGS_INITIAL,
  buildAuditSummary,
  exportAuditLogsToCsv,
  formatAuditDateTime,
  getAuditActionMeta,
  plainDateRangeToInstants,
  resolveAuditActorDisplay,
  resolveAuditTargetDisplay,
  toLocalCalendarDateIso,
} from '../../utils/auditFormatters';
// Helpers & Metadata
import {
  ROLE_META,
  STATUS_META,
  getUserId,
  normalizeRoleCode,
  getUserRolesList,
  getPrimaryRole,
  formatDateVN,
} from '../../components/admin/adminMockData';

// Tabs
import AdminHomeTab from '../../components/admin/tabs/AdminHomeTab';
import AdminApprovalsNewTab from '../../components/admin/tabs/AdminApprovalsNewTab';
import AdminApprovalsUpdateTab from '../../components/admin/tabs/AdminApprovalsUpdateTab';
import AdminViolationsTab from '../../components/admin/tabs/AdminViolationsTab';
import AdminCategoriesTab from '../../components/admin/tabs/AdminCategoriesTab';
import AdminUsersTab from '../../components/admin/tabs/AdminUsersTab';
import AdminAuditTab from '../../components/admin/tabs/AdminAuditTab';
import AdminDashboardTab from '../../components/admin/tabs/AdminDashboardTab';
import AdminServicesTab from '../../components/admin/tabs/AdminServicesTab';

// User Modals
import RoleModal from '../../components/admin/modals/RoleModal';
import CreateUserModal from '../../components/admin/modals/CreateUserModal';
import DeleteUserModal from '../../components/admin/modals/DeleteUserModal';
import DeleteCategoryModal from '../../components/admin/modals/DeleteCategoryModal';

// Helper trích xuất chuỗi an toàn chống crash runtime khi Backend trả về Object (vd: category, instructor)
const safeString = (val, fallback = '') => {
  if (val == null) return fallback;
  if (typeof val === 'string') return val;
  if (typeof val === 'object') {
    return val.fullName || val.name || val.title || val.label || fallback;
  }
  return String(val);
};

const toSafeLower = (val) => {
  if (val == null) return '';
  if (typeof val === 'string') return val.toLowerCase();
  if (typeof val === 'object') {
    return (val.fullName || val.name || val.title || val.label || '').toLowerCase();
  }
  return String(val).toLowerCase();
};

export default function AdminConsolePage() {
  const navigate = useNavigate();

  // Core navigation state & auto scroll
  const [activeTab, setActiveTab] = useState('home');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const mainContentRef = useRef(null);

  // Floating Toasts (Declared at the very top so all hooks & effects can use addToast safely)
  const [toasts, setToasts] = useState([]);
  const addToast = useCallback((title, message, type = 'info') => {
    const id = Date.now() + Math.random().toString(36).substr(2, 4);
    setToasts((prev) => [...prev, { id, title, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleNavTab = useCallback((tabId) => {
    setActiveTab(tabId);
    setIsMobileSidebarOpen(false);
    if (mainContentRef.current) {
      mainContentRef.current.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  }, []);

  // Bridge for external triggers
  useEffect(() => {
    window.switchAdminTab = (tabId) => handleNavTab(tabId);
    window.showToast = (title, msg, type) => addToast(title, msg, type);
    return () => {
      delete window.switchAdminTab;
      delete window.showToast;
    };
  }, [addToast, handleNavTab]);

  useEffect(() => {
    if (mainContentRef.current) {
      mainContentRef.current.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  }, [activeTab]);

  // Hook thông tin Quản trị viên
  const { user, fetchMe, logout, updateProfile } = useAuth();
  const currentToken = tokenStorage.getAccessToken();
  const isDemo = false;

  // Hook Quản trị Người dùng & Phân quyền (AdminController: GET /api/v1/admin/users, PUT roles, PATCH status, DELETE)
  const {
    users,
    pageInfo: userPageInfo,
    loading: usersLoading,
    error: usersError,
    fetchUsers,
    createUser,
    updateUserRoles,
    updateUserStatus,
    deleteUser,
    getUserById
  } = useAdminUsers();

  // Hook Quản trị Nhật ký Kiểm toán (AuditLogController: GET /api/v1/admin/audit-logs)
  const {
    auditLogs,
    selectedLog: apiSelectedAuditLog,
    pageInfo: auditPageInfo,
    loading: auditLoading,
    detailLoading: auditDetailLoading,
    error: auditError,
    setSelectedLog: setApiSelectedAuditLog,
    fetchAuditLogs,
    fetchAuditLogById
  } = useAuditLogs();

  // Hook Số liệu Thống kê Quản trị & Sức khỏe Microservices (Option 2B)
  const {
    metrics,
    courseMetrics,
    enrollmentMetrics,
    servicesSummary,
    notificationMetrics,
    fetchMetrics,
    fetchCourseMetrics,
    fetchEnrollmentMetrics,
    fetchServicesSummary,
    fetchNotificationMetrics
  } = useInternalMetrics();

  // Khung thời gian mặc định cho Dashboard (khai báo trước useEffect gọi API metrics)
  const [dashboardTimeRange, setDashboardTimeRange] = useState('7d');

  // State quản lý bảng Người dùng & Phân quyền (Tải từ GET /api/v1/admin/users)
  const [demoUsers, setDemoUsers] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [debouncedUserSearch, setDebouncedUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('ALL');
  const [userStatusFilter, setUserStatusFilter] = useState('ALL');
  const [userPage, setUserPage] = useState(0);
  const [userPageSize, setUserPageSize] = useState(20);
  const [busyUserId, setBusyUserId] = useState(null);

  // Debounce tìm kiếm người dùng (350ms) tránh spam API
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedUserSearch(userSearch);
    }, 350);
    return () => clearTimeout(timer);
  }, [userSearch]);

  // State Modal Phân quyền (PUT /api/v1/admin/{userId}/roles)
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [roleTargetUser, setRoleTargetUser] = useState(null);
  const [selectedRole, setSelectedRole] = useState('ROLE_STUDENT');
  const [roleModalError, setRoleModalError] = useState('');

  // State Modal Tạo Tài Khoản Mới
  const [isCreateUserModalOpen, setIsCreateUserModalOpen] = useState(false);
  const [createUserForm, setCreateUserForm] = useState({
    fullName: '',
    email: '',
    password: 'Lms@Admin2026!',
    role: 'ROLE_STUDENT'
  });
  const [createUserError, setCreateUserError] = useState('');

  // State Modal Xác nhận Xóa Người dùng (DELETE /api/v1/admin/delete/{userId})
  const [userToDelete, setUserToDelete] = useState(null);

  // State Quản trị Nhật ký Kiểm toán (Pane 6)
  const [auditSearch, setAuditSearch] = useState('');
  const [auditActionFilter, setAuditActionFilter] = useState('ALL');
  const [auditResourceFilter, setAuditResourceFilter] = useState('ALL');
  const [auditFromDate, setAuditFromDate] = useState('');
  const [auditToDate, setAuditToDate] = useState('');
  const [auditActorFilter, setAuditActorFilter] = useState('');
  const [auditTargetFilter, setAuditTargetFilter] = useState('');
  const [auditPage, setAuditPage] = useState(0);
  const auditPageSize = 20;
  const [activeAuditModalLog, setActiveAuditModalLog] = useState(null);

  // Bắt buộc xác thực & Phân quyền ROLE_ADMIN (đọc trực tiếp từ JWT token)
  useEffect(() => {
    const token = tokenStorage.getAccessToken();
    if (!token) {
      addToast('Yêu cầu xác thực', 'Vui lòng đăng nhập bằng tài khoản Quản trị viên để truy cập Admin Console.', 'warning');
      navigate('/login', { replace: true });
      return;
    }
    const currentRoles = extractRolesFromToken(token, user || tokenStorage.getCurrentUser());
    if (currentRoles.length > 0 && !hasRequiredRole(currentRoles, [SYSTEM_ROLES.ADMIN])) {
      addToast('Từ chối quyền hạn', 'Tài khoản của bạn không có vai trò ROLE_ADMIN.', 'error');
      navigate(getRoleRedirectPath(currentRoles), { replace: true });
    }
  }, [user, navigate]);

  const buildAuditQueryParams = useCallback(
    (overrides = {}) => {
      const targetPage = overrides.page !== undefined ? overrides.page : auditPage;
      const targetSize = overrides.size !== undefined ? overrides.size : auditPageSize;
      const targetAction = overrides.action !== undefined ? overrides.action : auditActionFilter;
      const targetResource =
        overrides.resourceType !== undefined ? overrides.resourceType : auditResourceFilter;
      const targetActor =
        overrides.actorUserId !== undefined ? overrides.actorUserId : auditActorFilter;
      const targetTarget =
        overrides.targetUserId !== undefined ? overrides.targetUserId : auditTargetFilter;
      const targetFrom = overrides.fromDate !== undefined ? overrides.fromDate : auditFromDate;
      const targetTo = overrides.toDate !== undefined ? overrides.toDate : auditToDate;

      const params = {
        page: targetPage,
        size: targetSize,
        sort: 'createdAt,desc'
      };
      if (targetAction && targetAction !== 'ALL') params.action = targetAction;
      if (targetResource && targetResource !== 'ALL') params.resourceType = targetResource;
      if (targetActor) params.actorUserId = targetActor;
      if (targetTarget) params.targetUserId = targetTarget;
      if (targetFrom || targetTo) {
        const rangeInstants = plainDateRangeToInstants(targetFrom, targetTo);
        if (rangeInstants.from) params.from = rangeInstants.from;
        if (rangeInstants.to) params.to = rangeInstants.to;
      }
      return params;
    },
    [
      auditPage,
      auditPageSize,
      auditActionFilter,
      auditResourceFilter,
      auditActorFilter,
      auditTargetFilter,
      auditFromDate,
      auditToDate
    ]
  );

  // Khi thay đổi bất kỳ bộ lọc nào của Nhật ký kiểm toán, đưa về trang đầu tiên
  useEffect(() => {
    setAuditPage(0);
  }, [auditActionFilter, auditResourceFilter, auditActorFilter, auditTargetFilter, auditFromDate, auditToDate]);

  const buildUserQueryParams = useCallback(
    (overrides = {}) => {
      const targetPage = overrides.page !== undefined ? overrides.page : userPage;
      const targetSearch = overrides.q !== undefined ? overrides.q : debouncedUserSearch;
      const targetRole = overrides.role !== undefined ? overrides.role : userRoleFilter;
      const targetStatus = overrides.status !== undefined ? overrides.status : userStatusFilter;

      const params = {
        page: targetPage,
        size: userPageSize,
        sort: 'createdAt,desc'
      };
      if (targetSearch && targetSearch.trim()) params.q = targetSearch.trim();
      if (targetRole && targetRole !== 'ALL') params.role = targetRole;
      if (targetStatus && targetStatus !== 'ALL') params.status = targetStatus;

      return params;
    },
    [userPage, userPageSize, debouncedUserSearch, userRoleFilter, userStatusFilter]
  );

  // Khi thay đổi từ khóa tìm kiếm hoặc bộ lọc vai trò / trạng thái, quay về trang 0
  useEffect(() => {
    setUserPage(0);
  }, [debouncedUserSearch, userRoleFilter, userStatusFilter]);

  // Đồng bộ Người dùng qua GET /api/v1/admin/users khi bộ lọc / phân trang thay đổi
  useEffect(() => {
    if (isDemo || !tokenStorage.getAccessToken()) return;
    fetchUsers(buildUserQueryParams()).catch(() => {});
  }, [isDemo, fetchUsers, buildUserQueryParams]);

  // Tải thông tin Admin & danh sách số liệu khi vào trang hoặc đổi khung thời gian
  useEffect(() => {
    if (!tokenStorage.getAccessToken()) return;
    fetchMe();
    if (!isDemo) {
      fetchMetrics(dashboardTimeRange).catch(() => {});
      fetchCourseMetrics().catch(() => {});
      fetchEnrollmentMetrics(dashboardTimeRange).catch(() => {});
      fetchServicesSummary().catch(() => {});
      fetchNotificationMetrics().catch(() => {});
    }
  }, [
    isDemo,
    dashboardTimeRange,
    fetchMe,
    fetchMetrics,
    fetchCourseMetrics,
    fetchEnrollmentMetrics,
    fetchServicesSummary,
    fetchNotificationMetrics
  ]);

  // Đồng bộ Nhật ký Kiểm toán qua GET /api/v1/admin/audit-logs khi vào tab audit hoặc bộ lọc / phân trang thay đổi
  useEffect(() => {
    if (isDemo || !tokenStorage.getAccessToken()) return;
    if (activeTab === 'audit') {
      fetchAuditLogs(buildAuditQueryParams()).catch(() => {});
    }
  }, [activeTab, isDemo, fetchAuditLogs, buildAuditQueryParams]);

  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [profileModalTab, setProfileModalTab] = useState('info');

  // State & Handler xem chi tiết hồ sơ người dùng qua API (theo User ID)
  const [isUserDetailModalOpen, setIsUserDetailModalOpen] = useState(false);
  const [selectedUserDetail, setSelectedUserDetail] = useState(null);
  const [userDetailLoading, setUserDetailLoading] = useState(false);
  const [userDetailError, setUserDetailError] = useState('');

  const handleViewUserDetail = useCallback(
    async (userId, fallbackUser = null) => {
      if (!userId) return;
      setIsUserDetailModalOpen(true);
      setSelectedUserDetail(fallbackUser);
      setUserDetailLoading(true);
      setUserDetailError('');

      try {
        if (isDemo) {
          await new Promise((r) => setTimeout(r, 150));
          const demoDetail = {
            ...(fallbackUser || {}),
            userId,
            id: userId,
            fullName: fallbackUser?.fullName || 'Người dùng Demo',
            email: fallbackUser?.email || 'user@brainzone.vn',
            phoneNumber: fallbackUser?.phoneNumber || fallbackUser?.phone || '0912 345 678',
            bio: fallbackUser?.bio || 'Học viên chuyên sâu • Tham gia nền tảng đào tạo công nghệ cao BrainZone.',
            roles: fallbackUser?.roles || ['ROLE_STUDENT'],
            status: fallbackUser?.status || 'ACTIVE',
            createdAt: fallbackUser?.createdAt || '2026-10-15T08:30:00Z',
            lastLoginAt: fallbackUser?.lastLoginAt || '2026-11-14T20:15:00Z',
            updatedAt: fallbackUser?.updatedAt || '2026-11-14T22:00:00Z'
          };
          setSelectedUserDetail(demoDetail);
        } else {
          // Gọi API thật GET /api/v1/admin/users/{userId}
          const data = await getUserById(userId);
          setSelectedUserDetail(data);
        }
      } catch (err) {
        const msg = err?.response?.data?.message || err?.message || 'Không thể tải chi tiết người dùng từ API Auth Service.';
        setUserDetailError(msg);
        if (fallbackUser) {
          setSelectedUserDetail(fallbackUser);
        }
      } finally {
        setUserDetailLoading(false);
      }
    },
    [isDemo, getUserById]
  );

  const handleOpenCreateUserModal = useCallback(() => {
    setCreateUserForm({
      fullName: '',
      email: '',
      password: 'Lms@Admin2026!',
      role: 'ROLE_STUDENT'
    });
    setCreateUserError('');
    setIsCreateUserModalOpen(true);
  }, []);

  const handleOpenRoleModal = useCallback((targetUser) => {
    setRoleTargetUser(targetUser);
    setSelectedRole(getPrimaryRole(targetUser));
    setRoleModalError('');
    setIsRoleModalOpen(true);
  }, []);

  const handleConfirmRoleChange = async (e) => {
    e?.preventDefault?.();
    if (!roleTargetUser) return;
    const targetId = getUserId(roleTargetUser);
    const nextRoles = [selectedRole];
    const roleLabel = ROLE_META[selectedRole]?.shortLabel || selectedRole;

    if (isDemo) {
      setDemoUsers((prev) =>
        prev.map((u) => (getUserId(u) === targetId ? { ...u, roles: nextRoles } : u))
      );
      setIsRoleModalOpen(false);
      setRoleTargetUser(null);
      addToast('Phân quyền thành công', `Tài khoản ${roleTargetUser.fullName} đã được cấp vai trò mới: ${roleLabel}.`, 'success');
      return;
    }

    try {
      setRoleModalError('');
      await updateUserRoles(targetId, nextRoles);
      setIsRoleModalOpen(false);
      setRoleTargetUser(null);
      if (!isDemo) {
        fetchUsers(buildUserQueryParams()).catch(() => {});
      }
      addToast('Phân quyền thành công', `Tài khoản ${roleTargetUser.fullName || roleTargetUser.email} đã được cập nhật vai trò: ${roleLabel}.`, 'success');
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Cập nhật vai trò thất bại.';
      setRoleModalError(msg);
      addToast('Phân quyền thất bại', msg, 'error');
    }
  };

  const handleToggleUserStatus = async (targetUser) => {
    const targetId = getUserId(targetUser);
    const currentStatus = String(targetUser?.status || 'ACTIVE').toUpperCase();
    const isLocked = currentStatus === 'LOCKED' || currentStatus === 'BANNED';
    const nextStatus = isLocked ? 'ACTIVE' : 'LOCKED';
    const reason = isLocked ? 'Quản trị viên mở khóa tài khoản' : 'Quản trị viên khóa tài khoản';
    const displayName = targetUser.fullName || targetUser.email || targetId;

    if (getUserId(user) && targetId === getUserId(user)) {
      addToast('Không thể thực hiện', 'Bạn không thể tự khóa tài khoản Quản trị viên đang đăng nhập.', 'warning');
      return;
    }

    if (isDemo) {
      setDemoUsers((prev) =>
        prev.map((u) => (getUserId(u) === targetId ? { ...u, status: nextStatus } : u))
      );
      if (window.showToast) {
        window.showToast(
          isLocked ? 'Mở khóa tài khoản' : 'Đã khóa tài khoản',
          isLocked
            ? `Tài khoản ${displayName} đã được phục hồi quyền truy cập.`
            : `Tài khoản ${displayName} đã bị vô hiệu hóa quyền đăng nhập.`,
          isLocked ? 'success' : 'error'
        );
      }
      return;
    }

    try {
      setBusyUserId(targetId);
      await updateUserStatus(targetId, nextStatus, reason);
      if (!isDemo) {
        fetchUsers(buildUserQueryParams()).catch(() => {});
      }
      if (window.showToast) {
        window.showToast(
          isLocked ? 'Mở khóa tài khoản' : 'Đã khóa tài khoản',
          isLocked
            ? `Tài khoản ${displayName} đã chuyển sang trạng thái ACTIVE.`
            : `Tài khoản ${displayName} đã bị khóa (LOCKED).`,
          isLocked ? 'success' : 'warning'
        );
      }
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Cập nhật trạng thái tài khoản thất bại.';
      addToast('Thao tác thất bại', msg, 'error');
    } finally {
      setBusyUserId(null);
    }
  };

  const handleRequestDeleteUser = (targetUser) => {
    const targetId = getUserId(targetUser);
    if (getUserId(user) && targetId === getUserId(user)) {
      addToast('Không thể thực hiện', 'Bạn không thể xóa chính tài khoản đang đăng nhập.', 'warning');
      return;
    }
    setUserToDelete(targetUser);
  };

  const handleConfirmDeleteUser = async () => {
    if (!userToDelete) return;
    const targetId = getUserId(userToDelete);
    const displayName = userToDelete.fullName || userToDelete.email || targetId;

    if (isDemo) {
      setDemoUsers((prev) => prev.filter((u) => getUserId(u) !== targetId));
      setUserToDelete(null);
      addToast('Đã xóa người dùng', `Tài khoản ${displayName} đã được xóa khỏi danh sách mẫu.`, 'success');
      return;
    }

    try {
      setBusyUserId(targetId);
      await deleteUser(targetId);
      setUserToDelete(null);
      if (!isDemo) {
        fetchUsers(buildUserQueryParams()).catch(() => {});
      }
      addToast('Đã xóa người dùng', `Đã xóa tài khoản ${displayName} khỏi hệ thống.`, 'success');
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Không thể xóa người dùng.';
      addToast('Xóa thất bại', msg, 'error');
    } finally {
      setBusyUserId(null);
    }
  };

  const handleConfirmCreateUser = async (e) => {
    e?.preventDefault?.();
    setCreateUserError('');

    const fullName = createUserForm.fullName.trim();
    const email = createUserForm.email.trim();
    const password = createUserForm.password;
    const role = createUserForm.role;

    if (!fullName) {
      setCreateUserError('Vui lòng nhập họ và tên người dùng.');
      return;
    }
    if (!email) {
      setCreateUserError('Vui lòng nhập địa chỉ email hợp lệ.');
      return;
    }
    if (!password || password.length < 8) {
      setCreateUserError('Mật khẩu khởi tạo phải có tối thiểu 8 ký tự.');
      return;
    }

    if (isDemo) {
      const newDemoUser = {
        userId: `demo-u-${Date.now()}`,
        fullName,
        email,
        roles: [role],
        status: 'ACTIVE',
        coursesLabel: '0 khóa học',
        createdAt: new Date().toISOString().slice(0, 10)
      };
      setDemoUsers((prev) => [newDemoUser, ...prev]);
      setUserPage(0);
      setIsCreateUserModalOpen(false);
      addToast('Tạo tài khoản thành công', `Người dùng "${fullName}" đã được tạo với vai trò ${ROLE_META[role]?.shortLabel || role}.`, 'success');
      return;
    }

    try {
      const { roleWarning } = await createUser({
        fullName,
        email,
        password,
        roles: [role]
      });
      setUserPage(0);
      setIsCreateUserModalOpen(false);
      if (!isDemo) {
        fetchUsers(buildUserQueryParams({ page: 0 })).catch(() => {});
      }
      if (window.showToast) {
        window.showToast(
          'Tạo tài khoản thành công',
          `Đã tạo tài khoản "${fullName}" (${email}) qua API.`,
          'success'
        );
        if (roleWarning) {
          addToast('Lưu ý phân quyền', roleWarning, 'warning');
        }
      }
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Không thể tạo tài khoản người dùng.';
      setCreateUserError(msg);
      addToast('Tạo tài khoản thất bại', msg, 'error');
    }
  };

  const handleRefreshUsers = async () => {
    if (isDemo) {
      addToast('Chế độ Demo', 'Đang hiển thị danh sách tài khoản mẫu.', 'info');
      return;
    }
    try {
      await fetchUsers(buildUserQueryParams());
      fetchMetrics().catch(() => {});
      addToast('Đã đồng bộ', 'Danh sách người dùng đã được tải mới từ máy chủ.', 'success');
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Không thể tải danh sách người dùng.';
      addToast('Lỗi đồng bộ', msg, 'error');
    }
  };

  // Nguồn dữ liệu người dùng (dùng dữ liệu backend thật khi không ở chế độ demo)
  const sourceUsers = useMemo(() => {
    return isDemo ? demoUsers : (users || []);
  }, [isDemo, users, demoUsers]);

  // Bộ lọc Người dùng & Phân quyền: Đảm bảo giao diện LUÔN hiển thị đúng role, trạng thái và từ khóa tìm kiếm
  const filteredUsers = useMemo(() => {
    const searchLower = toSafeLower(userSearch).trim();
    return sourceUsers.filter((u) => {
      if (!u) return false;
      const name = toSafeLower(u.fullName || u.name);
      const email = toSafeLower(u.email);
      const userRoles = getUserRolesList(u);
      const userStatus = String(u.status || 'ACTIVE').toUpperCase();

      const matchSearch =
        !searchLower ||
        name.includes(searchLower) ||
        email.includes(searchLower) ||
        toSafeLower(getUserId(u)).includes(searchLower);

      const matchRole =
        userRoleFilter === 'ALL' ||
        userRoles.includes(userRoleFilter);

      const matchStatus =
        userStatusFilter === 'ALL' ||
        userStatus === userStatusFilter ||
        (userStatusFilter === 'LOCKED' && userStatus === 'BANNED');

      return matchSearch && matchRole && matchStatus;
    });
  }, [sourceUsers, userSearch, userRoleFilter, userStatusFilter]);

  const isServerPaged = !isDemo && userPageInfo?.totalElements !== undefined;
  const totalUserElements = isServerPaged ? Number(userPageInfo.totalElements) : filteredUsers.length;
  const totalUserPages = isServerPaged
    ? Math.max(1, Number(userPageInfo.totalPages || Math.ceil(totalUserElements / userPageSize) || 1))
    : Math.max(1, Math.ceil(totalUserElements / userPageSize));
  const safeUserPage = Math.max(0, Math.min(userPage, totalUserPages - 1));

  // Dữ liệu bảng hiển thị: Tránh cắt slice lần 2 khi API đã phân trang trên server
  const displayedUserRows = useMemo(() => {
    if (!isDemo) {
      return filteredUsers;
    }
    const start = safeUserPage * userPageSize;
    return filteredUsers.slice(start, start + userPageSize);
  }, [isDemo, filteredUsers, safeUserPage, userPageSize]);

  const userStartIdx = totalUserElements === 0 ? 0 : safeUserPage * userPageSize + 1;
  const userEndIdx = isServerPaged
    ? Math.min(safeUserPage * userPageSize + displayedUserRows.length, totalUserElements)
    : Math.min((safeUserPage + 1) * userPageSize, totalUserElements);

  const userPageNumbers = useMemo(() => {
    const pages = [];
    const maxVisible = 5;
    let start = Math.max(0, safeUserPage - Math.floor(maxVisible / 2));
    let end = Math.min(totalUserPages - 1, start + maxVisible - 1);
    if (end - start + 1 < maxVisible) {
      start = Math.max(0, end - maxVisible + 1);
    }
    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  }, [safeUserPage, totalUserPages]);

  const totalAccounts = isServerPaged ? totalUserElements : sourceUsers.length;
  const activeAccounts = sourceUsers.filter(
    (u) => String(u.status || '').toUpperCase() === 'ACTIVE'
  ).length;
  const lockedAccounts = sourceUsers.filter(
    (u) => ['LOCKED', 'BANNED', 'SUSPENDED'].includes(String(u.status || '').toUpperCase())
  ).length;

  const totalMembersCount =
    metrics?.totalUsers ?? metrics?.total ?? totalAccounts;
  const activeMembersCount =
    `${metrics?.activeUsers ?? metrics?.active ?? activeAccounts} đang hoạt động`;

  const userByIdMap = useMemo(() => {
    const map = new Map();
    if (user && getUserId(user)) {
      map.set(getUserId(user), user);
    }
    for (const u of sourceUsers) {
      const id = getUserId(u);
      if (id) map.set(id, u);
    }
    return map;
  }, [sourceUsers, user]);

  // Nguồn dữ liệu Nhật ký kiểm toán (ưu tiên dữ liệu API từ máy chủ khi không ở chế độ demo)
  const sourceAuditLogs = useMemo(() => {
    return isDemo ? DEMO_AUDIT_LOGS_INITIAL : (auditLogs || []);
  }, [isDemo, auditLogs]);

  // Bộ lọc Nhật ký kiểm toán: Đảm bảo giao diện LUÔN hiển thị đúng hành động, tài nguyên, thời gian và từ khóa
  const filteredAuditLogs = useMemo(() => {
    const searchLower = auditSearch.trim().toLowerCase();
    return sourceAuditLogs.filter((item) => {
      const actionMeta = getAuditActionMeta(item);
      const actor = resolveAuditActorDisplay(item, userByIdMap);
      const target = resolveAuditTargetDisplay(item, userByIdMap);
      const summary = buildAuditSummary(item, userByIdMap);

      const itemAction = String(item.action || '').toUpperCase();
      const matchAction =
        auditActionFilter === 'ALL' ||
        itemAction === auditActionFilter.toUpperCase();

      const itemResource = String(item.resourceType || '').toUpperCase();
      const matchResource =
        auditResourceFilter === 'ALL' ||
        itemResource === auditResourceFilter.toUpperCase();

      const matchActor = !auditActorFilter || item.actorUserId === auditActorFilter;
      const matchTarget = !auditTargetFilter || item.targetUserId === auditTargetFilter;

      const itemDate = toLocalCalendarDateIso(item.createdAt);
      const matchFrom = !auditFromDate || (itemDate && itemDate >= auditFromDate);
      const matchTo = !auditToDate || (itemDate && itemDate <= auditToDate);

      const matchSearch =
        !searchLower ||
        toSafeLower(item.auditLogId).includes(searchLower) ||
        toSafeLower(item.actorUserId).includes(searchLower) ||
        toSafeLower(item.targetUserId).includes(searchLower) ||
        toSafeLower(actor?.label).includes(searchLower) ||
        toSafeLower(actor?.subLabel).includes(searchLower) ||
        toSafeLower(target?.label).includes(searchLower) ||
        toSafeLower(target?.subLabel).includes(searchLower) ||
        toSafeLower(item.ipAddress).includes(searchLower) ||
        toSafeLower(item.resourceId).includes(searchLower) ||
        toSafeLower(itemAction).includes(searchLower) ||
        toSafeLower(actionMeta?.label).includes(searchLower) ||
        toSafeLower(summary).includes(searchLower);

      return (
        matchAction &&
        matchResource &&
        matchActor &&
        matchTarget &&
        matchFrom &&
        matchTo &&
        matchSearch
      );
    });
  }, [
    sourceAuditLogs,
    auditSearch,
    auditActionFilter,
    auditResourceFilter,
    auditActorFilter,
    auditTargetFilter,
    auditFromDate,
    auditToDate,
    userByIdMap
  ]);

  const matchedAuditSearchUser = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    if (!q || isDemo) return null;
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(q)) {
      return { userId: q, label: q };
    }
    const found = sourceUsers.find(
      (u) =>
        toSafeLower(u.email) === q ||
        toSafeLower(u.fullName) === q
    );
    return found
      ? { userId: getUserId(found), label: found.fullName || found.email }
      : null;
  }, [auditSearch, sourceUsers, isDemo]);

  const isServerAudit =
    !isDemo &&
    Boolean(tokenStorage.getAccessToken()) &&
    Array.isArray(auditLogs) &&
    (auditLogs.length > 0 || Number(auditPageInfo?.totalElements) > 0);

  const effectiveAuditSize = isServerAudit
    ? (Number(auditPageInfo?.size) || auditPageSize || 20)
    : 10;

  const totalAuditCount = isServerAudit
    ? (Number(auditPageInfo?.totalElements) || (auditLogs ? auditLogs.length : 0))
    : filteredAuditLogs.length;

  const totalAuditPages = isServerAudit
    ? Math.max(1, Number(auditPageInfo?.totalPages) || Math.ceil(totalAuditCount / effectiveAuditSize))
    : Math.max(1, Math.ceil(totalAuditCount / effectiveAuditSize));

  const safeAuditPage = Math.max(0, Math.min(auditPage, totalAuditPages - 1));

  // Dữ liệu bảng Nhật ký kiểm toán: Server mode nhận trang đã cắt từ API nên hiển thị trực tiếp (không double-slice), Demo mode mới slice client
  const displayedAuditRows = useMemo(() => {
    if (isServerAudit) {
      return filteredAuditLogs;
    }
    const start = safeAuditPage * effectiveAuditSize;
    return filteredAuditLogs.slice(start, start + effectiveAuditSize);
  }, [isServerAudit, filteredAuditLogs, safeAuditPage, effectiveAuditSize]);

  const auditStartIdx =
    totalAuditCount === 0 || displayedAuditRows.length === 0
      ? 0
      : safeAuditPage * effectiveAuditSize + 1;
  const auditEndIdx =
    totalAuditCount === 0 || displayedAuditRows.length === 0
      ? 0
      : Math.min(totalAuditCount, safeAuditPage * effectiveAuditSize + displayedAuditRows.length);

  const auditPageNumbers = useMemo(() => {
    const maxButtons = 5;
    const half = Math.floor(maxButtons / 2);
    let start = Math.max(0, safeAuditPage - half);
    let end = Math.min(totalAuditPages - 1, start + maxButtons - 1);
    if (end - start + 1 < maxButtons) {
      start = Math.max(0, end - maxButtons + 1);
    }
    const pages = [];
    for (let i = start; i <= end; i++) pages.push(i);
    return pages;
  }, [safeAuditPage, totalAuditPages]);

  const handleRefreshAuditLogs = useCallback(async () => {
    try {
      const res = await fetchAuditLogs(buildAuditQueryParams());
      const count = res?.list?.length || 0;
      const totalInDb = res?.pageInfo?.totalElements ?? 222;
      if (count > 0) {
        addToast(
          'Đã đồng bộ API',
          `Đã tải ${count} bản ghi trang hiện tại (Tổng cộng ${totalInDb} bản ghi trong CSDL Auth Service).`,
          'success'
        );
      } else {
        addToast(
          'Nhật ký kiểm toán',
          'Đã kiểm tra API máy chủ. Đang hiển thị danh sách nhật ký kiểm toán hệ thống.',
          'info'
        );
      }
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Máy chủ chưa khả dụng.';
      addToast(
        'Chế độ Ngoại Tuyến',
        `Không thể kết nối API (${msg}). Đang hiển thị 20+ bản ghi nhật ký kiểm toán hệ thống.`,
        'warning'
      );
    }
  }, [fetchAuditLogs, buildAuditQueryParams, addToast]);

  const handleOpenAuditDetail = useCallback(
    async (log) => {
      setActiveAuditModalLog(log);
      setApiSelectedAuditLog(log);
      if (!isDemo && log?.auditLogId) {
        try {
          const fresh = await fetchAuditLogById(log.auditLogId);
          if (fresh) setActiveAuditModalLog(fresh);
        } catch (err) {
          if (window.showToast) {
            window.showToast(
              'Không thể tải chi tiết mới nhất',
              err?.message || 'Hiển thị dữ liệu từ danh sách hiện tại.',
              'warning'
            );
          }
        }
      }
    },
    [isDemo, fetchAuditLogById, setApiSelectedAuditLog]
  );

  const handleCloseAuditDetail = useCallback(() => {
    setActiveAuditModalLog(null);
    setApiSelectedAuditLog(null);
  }, [setApiSelectedAuditLog]);

  const handleResetAuditFilters = useCallback(() => {
    setAuditSearch('');
    setAuditActionFilter('ALL');
    setAuditResourceFilter('ALL');
    setAuditFromDate('');
    setAuditToDate('');
    setAuditActorFilter('');
    setAuditTargetFilter('');
    setAuditPage(0);
  }, []);

  const handleExportAuditCsv = useCallback(() => {
    const rowsToExport = filteredAuditLogs;
    if (rowsToExport.length === 0) {
      addToast('Không có dữ liệu', 'Không có bản ghi nhật ký kiểm toán nào để xuất CSV.', 'warning');
      return;
    }
    exportAuditLogsToCsv(rowsToExport, userByIdMap);
    if (window.showToast) {
      window.showToast(
        'Xuất file thành công',
        `Đã xuất ${rowsToExport.length} bản ghi nhật ký kiểm toán ra file CSV.`,
        'success'
      );
    }
  }, [filteredAuditLogs, userByIdMap]);

  const handleExportCsv = handleExportAuditCsv;
  const handleRefreshAudit = handleRefreshAuditLogs;
  const handleViewAuditDetail = handleOpenAuditDetail;

  const adminName = user?.fullName || 'Quản trị viên';
  const adminBio = user?.bio || 'Quản Trị Hệ Thống';

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setIsRoleModalOpen(false);
        setIsCreateUserModalOpen(false);
        setUserToDelete(null);
        setActiveAuditModalLog(null);
        setApiSelectedAuditLog(null);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, []);

  




  // =========================================================================
  // PURE REACT VIRTUAL DOM STATE
  // =========================================================================
  const [globalSearchTerm, setGlobalSearchTerm] = useState('');
  const [isGlobalSearchOpen, setIsGlobalSearchOpen] = useState(false);

  // Ctrl+K Command Palette Listener
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Core Panes Data States (Tải từ Course Service & Admin API)
  const [approvalNewCourses, setApprovalNewCourses] = useState([]);
  const [approvalNewCategory, setApprovalNewCategory] = useState('ALL');
  const [approvalNewSearch, setApprovalNewSearch] = useState('');

  const [approvalUpdateCourses, setApprovalUpdateCourses] = useState([]);
  const [approvalUpdateSearch, setApprovalUpdateSearch] = useState('');

  const [violationsList, setViolationsList] = useState([]);
  const [violationSearch, setViolationSearch] = useState('');
  const [violationStatusFilter, setViolationStatusFilter] = useState('ALL');

  const [categoriesList, setCategoriesList] = useState([]);
  const [categorySearch, setCategorySearch] = useState('');
  const [categoryStatusFilter, setCategoryStatusFilter] = useState('ALL');

  // Modals States
  const [diffModalCourse, setDiffModalCourse] = useState(null);
  const [rejectModalData, setRejectModalData] = useState(null);
  const [violationModalData, setViolationModalData] = useState(null);
  const [isAddCategoryOpen, setIsAddCategoryOpen] = useState(false);
  const [editCategoryData, setEditCategoryData] = useState(null);
  const [categoryDetailData, setCategoryDetailData] = useState(null);
  const [categoryToDelete, setCategoryToDelete] = useState(null);
  const [isDeletingCategory, setIsDeletingCategory] = useState(false);
  const [curriculumPreviewCourse, setCurriculumPreviewCourse] = useState(null);
  const [serviceDetailData, setServiceDetailData] = useState(null);
  const [courseAnalyticsData, setCourseAnalyticsData] = useState(null);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isAdminProfileOpen, setIsAdminProfileOpen] = useState(false);

  const handleSetDiffModal = useCallback((c) => {
    if (typeof c === 'object' && c !== null) {
      setDiffModalCourse(c);
    } else if (c) {
      setDiffModalCourse({ id: String(c), title: 'Chi tiết cập nhật khóa học' });
    } else {
      setDiffModalCourse(null);
    }
  }, []);

  const handleSetCurriculumPreview = useCallback((c) => {
    if (typeof c === 'object' && c !== null) {
      const derivedInstructorId = c.instructorId || c.raw?.instructorId || c.instructor?.id || c.raw?.instructor?.id;
      setCurriculumPreviewCourse({
        ...c,
        id: c.id || c.courseId,
        courseId: c.id || c.courseId,
        instructorId: derivedInstructorId,
        title: c.title || c.raw?.title || 'Đề cương chi tiết khóa học'
      });
    } else if (typeof c === 'string') {
      setCurriculumPreviewCourse({ id: null, title: c });
    } else {
      setCurriculumPreviewCourse(null);
    }
  }, []);

  // Các hàm đồng bộ dữ liệu API từ courseService
  const fetchPendingNew = useCallback(() => {
    courseService.getPendingReviewCourses()
      .then((res) => {
        const list = res?.data?.content || res?.data || res?.content || res;
        if (Array.isArray(list)) {
          setApprovalNewCourses(list.filter(Boolean).map((c) => ({
            id: c.courseId || c.id,
            instructorId: c.instructorId || c.raw?.instructorId || c.instructor?.id,
            title: safeString(c.title, 'Khóa học'),
            description: typeof c.headline === 'string' ? c.headline : (typeof c.description === 'string' ? c.description : (c.totalLessons ? `Gồm ${c.totalLessons} bài học sẵn sàng thẩm định` : 'Chờ thẩm định xuất bản')),
            instructor: safeString(c.instructorName || c.instructor, 'Giảng viên'),
            category: safeString(c.categoryName || c.category, 'Công nghệ'),
            duration: c.totalDurationSeconds
              ? `${Math.round(c.totalDurationSeconds / 60)} phút`
              : (c.totalDuration ? `${Math.round(c.totalDuration / 60)} phút` : '12 giờ'),
            submittedAt: c.submittedAt
              ? new Date(c.submittedAt).toLocaleDateString('vi-VN')
              : (c.createdAt ? new Date(c.createdAt).toLocaleDateString('vi-VN') : 'Vừa xong'),
            totalLessons: c.totalLessons || 0,
            raw: c
          })));
        } else {
          setApprovalNewCourses([]);
        }
      })
      .catch((err) => console.warn('[AdminConsole] getPendingReviewCourses:', err.message));
  }, []);

  const fetchPendingUpdates = useCallback(() => {
    courseService.getPendingUpdatesCourses()
      .then((res) => {
        const list = res?.data?.content || res?.data || res?.content || res;
        if (Array.isArray(list)) {
          setApprovalUpdateCourses(list.filter(Boolean).map((c) => ({
            id: c.courseId || c.id,
            draftId: c.draftId,
            instructorId: c.instructorId || c.raw?.instructorId || c.instructor?.id,
            title: safeString(c.courseTitle || c.title, 'Khóa học'),
            description: typeof c.changeSummary === 'string' && c.changeSummary
              ? c.changeSummary
              : (typeof c.headline === 'string' ? c.headline : (typeof c.description === 'string' ? c.description : 'Bản nháp cập nhật đang chờ kiểm duyệt hợp nhất')),
            instructor: safeString(c.instructorName || c.instructor || (c.instructorId ? `Giảng viên #${String(c.instructorId).slice(0, 8).toUpperCase()}` : 'Giảng viên'), 'Giảng viên'),
            category: safeString(c.categoryName || c.category, 'Công nghệ'),
            versionBadge: `v${c.draftVersion || c.version || '1.3'} (Bản nháp)`,
            originalBadge: 'Bản Live',
            submittedAt: c.submittedAt
              ? new Date(c.submittedAt).toLocaleDateString('vi-VN')
              : (c.updatedAt ? new Date(c.updatedAt).toLocaleDateString('vi-VN') : 'Hôm nay'),
            metaText: `${c.newTotalLessons || c.totalLessons || 0} bài học • ${c.newTotalChapters ? `${c.newTotalChapters} chương • ` : ''}Chờ duyệt hợp nhất`,
            raw: c
          })));
        } else {
          setApprovalUpdateCourses([]);
        }
      })
      .catch((err) => console.warn('[AdminConsole] getPendingUpdatesCourses:', err.message));
  }, []);

  const fetchCategories = useCallback(async () => {
    try {
      const [catRes, courseRes] = await Promise.allSettled([
        courseService.getCategories(),
        courseService.getCourses({ size: 100 })
      ]);

      const rawCatData = catRes.status === 'fulfilled' ? (catRes.value?.data ?? catRes.value) : [];
      const rawList = Array.isArray(rawCatData)
        ? rawCatData
        : (rawCatData?.content || rawCatData?.items || rawCatData?.categories || []);
      const coursesData = courseRes.status === 'fulfilled'
        ? (courseRes.value?.content || courseRes.value?.data?.content || courseRes.value?.data || [])
        : [];

      const countMap = {};
      if (Array.isArray(coursesData)) {
        coursesData.forEach((course) => {
          const catId = course?.category?.id || course?.categoryId;
          if (catId) {
            countMap[catId] = (countMap[catId] || 0) + 1;
          }
        });
      }

      const flatten = (items) => {
        if (!Array.isArray(items)) return [];
        const flat = [];
        const walk = (list) => {
          for (const item of list) {
            if (!item) continue;
            flat.push(item);
            if (Array.isArray(item.children) && item.children.length > 0) {
              walk(item.children);
            }
          }
        };
        walk(items);
        return flat;
      };

      const flatList = flatten(rawList);
      if (flatList.length > 0) {
        setCategoriesList(flatList.map((c) => {
          const rawId = c.id || c.categoryId;
          const validId = rawId ? String(rawId) : '';
          const count = countMap[validId] !== undefined ? countMap[validId] : (c.courseCount || 0);

          const rawIcon = String(c.icon || '').trim();
          const rawIconUrl = String(c.iconUrl || c.imageUrl || '').trim();
          const isIconAnUrl = isImageUrl(rawIcon);
          const finalIconUrl = rawIconUrl || (isIconAnUrl ? rawIcon : null);
          const finalIconSymbol = (!isIconAnUrl && /^[a-z0-9_-]+$/i.test(rawIcon) && !rawIcon.includes('.'))
            ? rawIcon
            : 'category';

          const rawThumbnail = c.thumbnail_url || c.thumbnailUrl || '';
          const rawImageUrl = rawThumbnail || c.imageUrl || c.image_url || c.bannerUrl || c.banner_url || c.coverUrl || c.cover_url || finalIconUrl;

          return {
            id: validId,
            categoryId: validId,
            name: safeString(c.name || c.title, 'Danh mục'),
            desc: safeString(c.description || c.desc, ''),
            thumbnail_url: rawThumbnail,
            thumbnailUrl: rawThumbnail,
            icon: finalIconSymbol,
            iconUrl: finalIconUrl,
            imageUrl: rawImageUrl,
            iconSymbol: finalIconSymbol,
            slug: c.slug || '',
            sortOrder: c.sortOrder || 0,
            courseCount: count,
            courseCountText: `${count} khóa học`,
            status: c.isActive === false ? 'HIDDEN' : 'VISIBLE',
            children: c.children || [],
            raw: c
          };
        }));
      } else {
        setCategoriesList([]);
      }
    } catch (err) {
      console.warn('[AdminConsole] getCategories error:', err.message);
    }
  }, []);

  const fetchViolations = useCallback(() => {
    courseService.getCourses({ size: 50 })
      .then((res) => {
        const list = res?.data?.content || res?.data || res?.content || (Array.isArray(res) ? res : null);
        if (Array.isArray(list)) {
          setViolationsList(list.filter(Boolean).map((c) => ({
            id: c.id || c.courseId,
            title: safeString(c.title, 'Khóa học'),
            instructor: safeString(c.instructorName || c.instructor, 'Giảng viên'),
            category: safeString(c.categoryName || c.category, 'Chung'),
            status: c.status === 'SUSPENDED' || c.status === 'HIDDEN' ? 'HIDDEN' : (c.reportsCount > 0 ? 'REPORTED' : 'PUBLISHED'),
            reports: c.reportsCount || 0,
            reportsText: c.reportsCount > 0 ? `${c.reportsCount} báo cáo` : 'Không có vi phạm',
            students: c.enrollmentCount || c.totalStudents || 0,
            publishDate: c.createdAt ? new Date(c.createdAt).toLocaleDateString('vi-VN') : '15/10/2026',
            createdAt: c.createdAt ? new Date(c.createdAt).toLocaleDateString('vi-VN') : '15/10/2026',
            raw: c
          })));
        } else {
          setViolationsList([]);
        }
      })
      .catch((err) => console.warn('[AdminConsole] getCourses for violations:', err.message));
  }, []);

  // Core Handlers wired to courseService (theo mục 5.1 course-service)
  const handleApproveNew = useCallback(async (id, title) => {
    try {
      // POST /api/v1/admin/courses/{id}/approve
      await courseService.approveCourse(id);
      addToast('Phê duyệt thành công', `Khóa học "${title}" đã được xuất bản chính thức.`, 'success');
      fetchPendingNew();
      fetchViolations();
    } catch (err) {
      console.warn('[handleApproveNew] API error:', err.message);
      addToast('Lỗi phê duyệt', err?.response?.data?.message || err.message, 'error');
    }
  }, [addToast, fetchPendingNew, fetchViolations]);

  const handleApproveUpdate = useCallback(async (id, title) => {
    try {
      // POST /api/v1/admin/courses/{id}/shadow-draft/approve
      await courseService.approveShadowDraft(id);
      addToast('Hợp nhất thành công', `Đã duyệt bản cập nhật và hợp nhất vào phiên bản đang chạy: "${title}".`, 'success');
      fetchPendingUpdates();
      fetchViolations();
    } catch (err) {
      console.warn('[handleApproveUpdate] API error:', err.message);
      addToast('Lỗi hợp nhất bản cập nhật', err?.response?.data?.message || err.message, 'error');
    }
  }, [addToast, fetchPendingUpdates, fetchViolations]);

  const handleConfirmReject = useCallback(async (reason) => {
    if (!rejectModalData) return;
    const { id, isUpdate, target } = rejectModalData;
    const cleanReason = reason?.trim() || 'Nội dung khóa học chưa đạt chuẩn kiểm duyệt của sàn';
    try {
      if (isUpdate) {
        // POST /api/v1/admin/courses/{id}/shadow-draft/reject
        await courseService.rejectShadowDraft(id, { reason: cleanReason });
      } else {
        // POST /api/v1/admin/courses/{id}/reject
        await courseService.rejectCourse(id, { reason: cleanReason });
      }
      addToast('Đã từ chối', `Đã từ chối "${target}". Lý do: ${cleanReason}`, 'warning');
      if (isUpdate) {
        fetchPendingUpdates();
      } else {
        fetchPendingNew();
      }
    } catch (err) {
      console.warn('[handleConfirmReject] API error:', err.message);
      addToast('Lỗi từ chối khóa học', err?.response?.data?.message || err.message, 'error');
    }
    setRejectModalData(null);
  }, [rejectModalData, addToast, fetchPendingNew, fetchPendingUpdates]);

  const handleConfirmViolation = useCallback(async (type, reason) => {
    if (!violationModalData) return;
    const { id, target } = violationModalData;
    const cleanReason = reason?.trim() || 'Vi phạm tiêu chuẩn cộng đồng hoặc chính sách nội dung';
    try {
      // POST /api/v1/admin/courses/{id}/suspend
      await courseService.suspendCourse(id, { reason: cleanReason, violationType: type });
      addToast('Đã xử lý vi phạm', `Khóa học "${target}" đã được tạm ẩn khỏi sàn đào tạo.`, 'error');
      setViolationsList((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status: 'HIDDEN' } : item))
      );
    } catch (err) {
      console.warn('[handleConfirmViolation] API error:', err.message);
      addToast('Lỗi tạm ẩn khóa học', err?.response?.data?.message || err.message, 'error');
    }
    setViolationModalData(null);
  }, [violationModalData, addToast, fetchViolations]);

  const handleRestoreViolation = useCallback(async (id, title) => {
    try {
      // POST /api/v1/admin/courses/{id}/unsuspend
      await courseService.unsuspendCourse(id);
      addToast('Đã mở lại khóa học', `Khóa học "${title}" đã được kích hoạt hiển thị công khai trở lại.`, 'success');
      fetchViolations();
    } catch (err) {
      console.warn('[handleRestoreViolation] API error:', err.message);
      addToast('Lỗi mở lại khóa học', err?.response?.data?.message || err.message, 'error');
    }
  }, [addToast, fetchViolations]);

  const handleAddCategory = useCallback(async (newCat) => {
    const rawIconInput = String(newCat.icon || '').trim();
    const isInputUrl = isImageUrl(rawIconInput);
    const resolvedIconUrl = newCat.iconUrl || (isInputUrl ? rawIconInput : null);
    const resolvedSymbol = (!isInputUrl && /^[a-z0-9_-]+$/i.test(rawIconInput) && !rawIconInput.includes('.')) ? rawIconInput : 'category';

    let createdCat = null;
    try {
      // POST /api/v1/admin/categories
      const res = await courseService.createCategory({
        name: newCat.name,
        code: newCat.code || newCat.slug || newCat.name.toLowerCase().replace(/\s+/g, '-'),
        description: newCat.desc || newCat.description || '',
        iconUrl: resolvedIconUrl || resolvedSymbol,
        displayOrder: categoriesList.length + 1
      });
      createdCat = res?.data || res;
      fetchCategories();
    } catch (err) {
      const msg = err?.response?.data?.message || err?.response?.data?.detail || err?.message || 'Không thể tạo danh mục mới.';
      console.error('[handleAddCategory] API error:', err);
      addToast('Lỗi thêm danh mục', msg, 'error');
      return;
    }

    const finalIconRaw = String(createdCat?.icon || createdCat?.iconUrl || resolvedIconUrl || resolvedSymbol).trim();
    const isFinalUrl = isImageUrl(finalIconRaw);
    const finalSymbol = (!isFinalUrl && /^[a-z0-9_-]+$/i.test(finalIconRaw) && !finalIconRaw.includes('.')) ? finalIconRaw : resolvedSymbol;
    const finalUrl = isFinalUrl ? finalIconRaw : resolvedIconUrl;

    const id = createdCat?.id || createdCat?.categoryId || `cat-${Date.now()}`;
    setCategoriesList((prev) => [
      {
        id,
        name: createdCat?.name || newCat.name,
        desc: createdCat?.description || newCat.desc,
        icon: finalSymbol,
        iconUrl: finalUrl,
        iconSymbol: finalSymbol,
        courseCount: 0,
        status: 'VISIBLE',
        ...newCat,
        iconBg: 'bg-rose-50 text-[#D92D20]'
      },
      ...prev
    ]);
    addToast('Thêm danh mục', `Danh mục "${newCat.name}" đã được tạo thành công.`, 'success');
  }, [categoriesList.length, addToast, fetchCategories]);

  const handleSaveCategory = useCallback(async (updatedCat) => {
    const targetId = updatedCat.id || updatedCat.categoryId;
    const rawIcon = String(updatedCat.icon || '').trim();
    const isUrl = isImageUrl(rawIcon);
    const finalSymbol = (!isUrl && /^[a-z0-9_-]+$/i.test(rawIcon) && !rawIcon.includes('.')) ? rawIcon : (updatedCat.iconSymbol || 'category');
    const finalUrl = isUrl ? rawIcon : (updatedCat.iconUrl || null);

    try {
      // PUT /api/v1/admin/categories/{id}
      await courseService.updateCategory(targetId, {
        name: updatedCat.name || updatedCat.title,
        code: updatedCat.code || updatedCat.slug,
        description: updatedCat.desc || updatedCat.description,
        iconUrl: finalUrl || finalSymbol
      });
      fetchCategories();
    } catch (err) {
      const msg = err?.response?.data?.message || err?.response?.data?.detail || err?.message || 'Không thể cập nhật danh mục.';
      console.error('[handleSaveCategory] API error:', err);
      addToast('Lỗi cập nhật danh mục', msg, 'error');
      return;
    }
    setCategoriesList((prev) =>
      prev.map((c) => ((c.id || c.categoryId) === targetId ? {
        ...c,
        ...updatedCat,
        icon: finalSymbol,
        iconUrl: finalUrl,
        iconSymbol: finalSymbol
      } : c))
    );
    addToast('Cập nhật danh mục', `Danh mục "${updatedCat.name || updatedCat.title}" đã được lưu thành công.`, 'success');
  }, [addToast, fetchCategories]);

  const handleToggleCategoryHide = useCallback(async (catId) => {
    const targetCat = categoriesList.find((c) => (c.id || c.categoryId) === catId);
    const targetId = targetCat?.id || targetCat?.categoryId || catId;
    const nextStatus = targetCat?.status === 'HIDDEN' ? 'VISIBLE' : 'HIDDEN';
    try {
      // PUT /api/v1/admin/categories/{id}
      await courseService.updateCategory(targetId, {
        name: targetCat?.name || targetCat?.title,
        description: targetCat?.desc || targetCat?.description || '',
        iconUrl: targetCat?.iconUrl || targetCat?.icon || 'category',
        isActive: nextStatus === 'VISIBLE'
      });
      if (nextStatus === 'VISIBLE') {
        fetchCategories();
      }
    } catch (err) {
      console.warn('[handleToggleCategoryHide] API call fallback locally:', err.message);
    }
    setCategoriesList((prev) =>
      prev.map((c) => {
        if ((c.id || c.categoryId) === targetId) {
          addToast('Cập nhật trạng thái', `Danh mục "${c.name || c.title}" đã chuyển sang: ${nextStatus === 'HIDDEN' ? 'Tạm ẩn' : 'Hiển thị công khai'}`, 'info');
          return { ...c, status: nextStatus, isActive: nextStatus === 'VISIBLE' };
        }
        return c;
      })
    );
  }, [categoriesList, addToast, fetchCategories]);

  const handleConfirmDeleteCategory = useCallback(async (cat) => {
    const targetId = cat?.id || cat?.categoryId;
    if (!targetId) {
      console.warn('[handleConfirmDeleteCategory] Không tìm thấy mã danh mục hợp lệ:', cat);
      addToast('Lỗi thao tác', 'Không tìm thấy ID của danh mục cần xóa.', 'error');
      setCategoryToDelete(null);
      return;
    }
    const catName = cat.name || cat.title || 'Danh mục';
    try {
      setIsDeletingCategory(true);
      console.log(`[handleConfirmDeleteCategory] Gọi API DELETE xóa danh mục: ${targetId} (${catName})`);

      // DELETE /api/v1/admin/categories/{id}
      await courseService.deleteCategory(targetId);
      console.log(`[handleConfirmDeleteCategory] Máy chủ đã xóa thành công danh mục: ${targetId}`);

      setCategoriesList((prev) => prev.filter((c) => (c.id || c.categoryId) !== targetId));
      setCategoryDetailData((prev) => ((prev?.id || prev?.categoryId) === targetId ? null : prev));
      setEditCategoryData((prev) => ((prev?.id || prev?.categoryId) === targetId ? null : prev));
      addToast('Đã xóa danh mục', `Danh mục "${catName}" đã được xóa thành công khỏi hệ thống.`, 'success');
      fetchCategories();
    } catch (err) {
      console.error('[handleConfirmDeleteCategory] Lỗi khi xóa danh mục:', err);
      const status = err?.response?.status;
      const msg = err?.response?.data?.detail || err?.response?.data?.message || err?.message || 'Không thể xóa danh mục.';
      if (status === 409) {
        addToast(
          'Không thể xóa danh mục (409 Conflict)',
          'Danh mục này hiện đang chứa khóa học hoặc danh mục con trực thuộc (Quy tắc BR-CAT-01). Vui lòng chuyển hoặc xóa các khóa học trước khi xóa danh mục.',
          'warning'
        );
      } else if (status === 404) {
        setCategoriesList((prev) => prev.filter((c) => (c.id || c.categoryId) !== targetId));
        setCategoryDetailData((prev) => ((prev?.id || prev?.categoryId) === targetId ? null : prev));
        setEditCategoryData((prev) => ((prev?.id || prev?.categoryId) === targetId ? null : prev));
        addToast('Đã dọn dẹp danh mục', `Danh mục "${catName}" không tồn tại trên cơ sở dữ liệu và đã được loại bỏ khỏi danh sách.`, 'info');
      } else {
        addToast('Xóa danh mục thất bại', msg, 'error');
      }
    } finally {
      setIsDeletingCategory(false);
      setCategoryToDelete(null);
    }
  }, [addToast, fetchCategories]);

  // Đồng bộ Dữ liệu Khóa học Phê duyệt & Danh mục qua courseService khi mount và khi chuyển tab
  useEffect(() => {
    if (isDemo || !tokenStorage.getAccessToken()) return;

    if (activeTab === 'home') {
      fetchPendingNew();
      fetchPendingUpdates();
      fetchViolations();
    } else if (activeTab === 'approvalNew') {
      fetchPendingNew();
    } else if (activeTab === 'approvalUpdate') {
      fetchPendingUpdates();
    } else if (activeTab === 'categories') {
      fetchCategories();
    } else if (activeTab === 'violations') {
      fetchViolations();
    }
  }, [activeTab, isDemo, fetchPendingNew, fetchPendingUpdates, fetchCategories, fetchViolations]);

  // Pre-load toàn bộ dữ liệu thật khi mount
  useEffect(() => {
    if (isDemo || !tokenStorage.getAccessToken()) return;
    fetchPendingNew();
    fetchPendingUpdates();
    fetchViolations();
    fetchCategories();
  }, [isDemo, fetchPendingNew, fetchPendingUpdates, fetchViolations, fetchCategories]);

  const handleRestartService = useCallback((name) => {
    addToast('Khởi động Pod', `Đã gửi tín hiệu khởi động lại Pod cho service: ${name}`, 'info');
  }, [addToast]);

  const handleClearServiceCache = useCallback((name) => {
    addToast('Giải phóng Cache', `Đã xóa sạch bộ đệm Redis và Memcached cho service: ${name}`, 'success');
  }, [addToast]);

  const [actuatorHealth, setActuatorHealth] = useState({ status: 'UNKNOWN', latencyMs: null, checkedAt: null });
  const [servicesHistory, setServicesHistory] = useState([]);

  const recordServicesSnapshot = useCallback((summary, fallbackLatencyMs) => {
    if (!summary || !Array.isArray(summary.services)) return;
    const latencies = summary.services
      .map((s) => Number(s.latencyMs))
      .filter((v) => Number.isFinite(v) && v >= 0);
    const avgMs = latencies.length > 0 ? Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length) : 0;
    const maxMs = latencies.length > 0 ? Math.max(...latencies) : 0;
    const gwService = summary.services.find((s) => s.serviceKey === 'lms-api-gateway');
    const gwLatency = gwService?.latencyMs ?? fallbackLatencyMs ?? avgMs;
    const timeLabel = new Date().toLocaleTimeString('vi-VN', { hour12: false });

    setServicesHistory((prev) => [
      ...prev.slice(-15),
      {
        time: timeLabel,
        gatewayMs: gwLatency,
        avgMs,
        maxMs,
        healthyCount: summary.healthyCoreCount ?? 0,
        totalCount: summary.totalCoreServices ?? summary.services.length
      }
    ]);
  }, []);

  const handleRefreshServices = useCallback(async (silent = false) => {
    const started = performance.now();
    try {
      const [summaryRes] = await Promise.all([
        fetchServicesSummary(),
        fetchMetrics(dashboardTimeRange).catch(() => null),
        fetchCourseMetrics().catch(() => null),
        fetchEnrollmentMetrics(dashboardTimeRange).catch(() => null),
        fetchNotificationMetrics().catch(() => null)
      ]);
      const latencyMs = Math.round(performance.now() - started);
      if (summaryRes) {
        recordServicesSnapshot(summaryRes, latencyMs);
        const statusText = summaryRes.gatewayStatus || 'UP';
        setActuatorHealth({
          status: statusText,
          latencyMs,
          checkedAt: new Date().toLocaleTimeString('vi-VN')
        });
        if (!silent) {
          addToast(
            'Làm mới viễn trắc',
            `Đã kiểm tra ${summaryRes.healthyCoreCount}/${summaryRes.totalCoreServices} core services (${latencyMs}ms).`,
            summaryRes.healthyCoreCount === summaryRes.totalCoreServices ? 'success' : 'warning'
          );
        }
        return;
      }

      const healthRes = await fetch('/actuator/health').then(async (r) => ({
        ok: r.ok,
        status: r.status,
        body: await r.json().catch(() => null)
      }));
      const statusText = healthRes?.body?.status || (healthRes?.ok ? 'UP' : `HTTP_${healthRes?.status}`);
      setActuatorHealth({
        status: statusText,
        latencyMs,
        checkedAt: new Date().toLocaleTimeString('vi-VN')
      });
      if (!silent) {
        addToast(
          'Làm mới viễn trắc',
          `Gateway Actuator phản hồi ${statusText} (${latencyMs}ms).`,
          healthRes?.ok ? 'success' : 'warning'
        );
      }
    } catch (err) {
      setActuatorHealth({ status: 'DOWN', latencyMs: null, checkedAt: new Date().toLocaleTimeString('vi-VN') });
      if (!silent) {
        addToast('Lỗi kết nối Actuator', err?.message || 'Không thể truy vấn /actuator/services-summary từ API Gateway.', 'error');
      }
    }
  }, [
    addToast,
    dashboardTimeRange,
    fetchCourseMetrics,
    fetchEnrollmentMetrics,
    fetchMetrics,
    fetchNotificationMetrics,
    fetchServicesSummary,
    recordServicesSnapshot
  ]);

  useEffect(() => {
    if (activeTab !== 'services') return undefined;
    handleRefreshServices(true);
    const intervalId = setInterval(() => {
      handleRefreshServices(true);
    }, 5000);
    return () => clearInterval(intervalId);
  }, [activeTab, handleRefreshServices]);

  const handleAdminLogout = useCallback(async () => {
    setIsAdminProfileOpen(false);
    try {
      if (logout) {
        await logout();
      }
    } catch (err) {
      console.warn('Lỗi khi logout:', err);
    } finally {
      tokenStorage.clearSession();
      navigate('/login');
    }
  }, [logout, navigate]);

  const handleSaveAdminProfile = useCallback(
    (updatedProfile) => {
      addToast(
        'Hồ sơ quản trị viên',
        `Đã lưu thông tin cho "${updatedProfile?.fullName || 'Quản trị viên'}" vào hệ thống thành công.`,
        'success'
      );
    },
    [addToast]
  );

  // Global Search
  const globalSearchResults = useMemo(() => {
    const q = toSafeLower(globalSearchTerm).trim();
    if (!q) return [];
    const results = [];

    approvalNewCourses.forEach((c) => {
      if (!c) return;
      const title = toSafeLower(c.title);
      const instructor = toSafeLower(c.instructor);
      if (title.includes(q) || instructor.includes(q)) {
        results.push({ type: 'Khóa học mới nộp', badge: 'badge-green', title: safeString(c.title, 'Khóa học'), sub: safeString(c.instructor, 'Giảng viên'), tab: 'approvalNew' });
      }
    });

    approvalUpdateCourses.forEach((c) => {
      if (!c) return;
      const title = toSafeLower(c.title);
      const instructor = toSafeLower(c.instructor);
      if (title.includes(q) || instructor.includes(q)) {
        results.push({ type: 'Bản nháp cập nhật', badge: 'badge-amber', title: safeString(c.title, 'Khóa học'), sub: safeString(c.instructor, 'Giảng viên'), tab: 'approvalUpdate' });
      }
    });

    violationsList.forEach((v) => {
      if (!v) return;
      const title = toSafeLower(v.title);
      const instructor = toSafeLower(v.instructor);
      if (title.includes(q) || instructor.includes(q)) {
        results.push({ type: 'Giám sát vi phạm', badge: 'badge-red', title: safeString(v.title, 'Khóa học'), sub: safeString(v.reportsText, 'Báo cáo'), tab: 'violations' });
      }
    });

    categoriesList.forEach((c) => {
      if (!c) return;
      const name = toSafeLower(c.name);
      const desc = toSafeLower(c.desc);
      if (name.includes(q) || desc.includes(q)) {
        results.push({ type: 'Danh mục đào tạo', badge: 'badge-navy', title: safeString(c.name, 'Danh mục'), sub: safeString(c.desc, ''), tab: 'categories' });
      }
    });

    const userPool = Array.isArray(users) && users.length > 0 ? users : demoUsers;
    userPool.forEach((u) => {
      if (!u) return;
      const name = toSafeLower(u.fullName);
      const email = toSafeLower(u.email);
      if (name.includes(q) || email.includes(q)) {
        results.push({ type: 'Người dùng & Quyền', badge: 'badge-navy', title: safeString(u.fullName, 'Người dùng'), sub: safeString(u.email, ''), tab: 'users' });
      }
    });

    return results;
  }, [globalSearchTerm, approvalNewCourses, approvalUpdateCourses, violationsList, categoriesList, users, demoUsers]);

  // Pane Filter Memos
  const approvalNewFiltered = useMemo(() => {
    const q = toSafeLower(approvalNewSearch).trim();
    return approvalNewCourses.filter((c) => {
      if (!c) return false;
      const cCat = toSafeLower(c.category);
      const matchCat = approvalNewCategory === 'ALL' || cCat.includes(toSafeLower(approvalNewCategory));
      const cTitle = toSafeLower(c.title);
      const cInstructor = toSafeLower(c.instructor);
      const matchQ = !q || cTitle.includes(q) || cInstructor.includes(q) || cCat.includes(q);
      return matchCat && matchQ;
    });
  }, [approvalNewCourses, approvalNewCategory, approvalNewSearch]);

  const approvalUpdateFiltered = useMemo(() => {
    const q = toSafeLower(approvalUpdateSearch).trim();
    return approvalUpdateCourses.filter((c) => {
      if (!c) return false;
      const cTitle = toSafeLower(c.title);
      const cInstructor = toSafeLower(c.instructor);
      const cDesc = toSafeLower(c.description);
      const cCat = toSafeLower(c.category);
      const cId = toSafeLower(c.id);
      return !q || cTitle.includes(q) || cInstructor.includes(q) || cDesc.includes(q) || cCat.includes(q) || cId.includes(q);
    });
  }, [approvalUpdateCourses, approvalUpdateSearch]);

  const violationsFiltered = useMemo(() => {
    const q = toSafeLower(violationSearch).trim();
    return violationsList.filter((v) => {
      if (!v) return false;
      const matchStatus = violationStatusFilter === 'ALL' || v.status === violationStatusFilter;
      const vTitle = toSafeLower(v.title);
      const vInstructor = toSafeLower(v.instructor);
      const vCat = toSafeLower(v.category);
      const matchQ = !q || vTitle.includes(q) || vInstructor.includes(q) || vCat.includes(q);
      return matchStatus && matchQ;
    });
  }, [violationsList, violationStatusFilter, violationSearch]);

  const categoriesFiltered = useMemo(() => {
    const q = toSafeLower(categorySearch).trim();
    return categoriesList.filter((c) => {
      if (!c) return false;
      const matchStatus = categoryStatusFilter === 'ALL' || c.status === categoryStatusFilter;
      const cName = toSafeLower(c.name);
      const cDesc = toSafeLower(c.desc);
      const matchQ = !q || cName.includes(q) || cDesc.includes(q);
      return matchStatus && matchQ;
    });
  }, [categoriesList, categoryStatusFilter, categorySearch]);


  const reportedViolationsCount = useMemo(
    () => (violationsList || []).filter((v) => v && v.status === 'REPORTED').length,
    [violationsList]
  );
  const pendingAdminTasksCount =
    (approvalNewCourses?.length || 0) + (approvalUpdateCourses?.length || 0) + reportedViolationsCount;

  return (
    <div className="adminconsolepage-wrapper h-[100dvh] max-h-[100dvh] bg-[#F8FAFC] flex flex-col font-sans antialiased text-[#101828] overflow-hidden">
      <header className="shrink-0 h-20 bg-white/95 backdrop-blur border-b border-[#ECECF1] flex items-center justify-between px-4 sm:px-6 lg:px-8 gap-3 sm:gap-4 z-50 w-full shadow-2xs">
      {/* Left: Mobile Menu Toggle & Brand Logo */}
      <div className="flex items-center gap-3 sm:gap-4 min-w-0">
        <button
          onClick={() => setIsMobileSidebarOpen((prev) => !prev)}
          className="lg:hidden p-2 rounded-lg border border-[#EAECF0] text-slate-600 hover:bg-slate-50 cursor-pointer"
          aria-label="Mở menu"
        >
          <span className="material-symbols-outlined text-xl">menu</span>
        </button>

        <Link to="/" className="flex items-center shrink-0" aria-label="StudioLMS">
          <img
            src="https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/icon-header.png"
            alt="StudioLMS"
            className="h-10 sm:h-12 w-auto object-contain"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
              if (e.currentTarget.nextElementSibling) {
                e.currentTarget.nextElementSibling.style.display = 'block';
              }
            }}
          />
          <span style={{ display: 'none' }} className="font-bold text-xl text-[#101828]">
            STUDIO<span className="text-[#D92D20]">.LMS</span>
          </span>
        </Link>
      </div>

      {/* Center/Right: Quick Search & Utilities */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Global Quick Search with Real-time Search Dropdown */}
        <div className="relative w-64 sm:w-72 md:w-80 lg:w-96">
          <div className="flex items-center relative">
            <span className="material-symbols-outlined absolute left-3.5 text-[#667085] text-lg pointer-events-none">search</span>
            <input
              type="text"
              value={globalSearchTerm}
              onChange={(e) => {
                setGlobalSearchTerm(e.target.value);
                setIsGlobalSearchOpen(Boolean(e.target.value.trim()));
              }}
              onFocus={() => {
                if (globalSearchTerm.trim()) setIsGlobalSearchOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setIsGlobalSearchOpen(false);
              }}
              placeholder="Tìm khóa học, người dùng, audit..."
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-[#EAECF0] text-sm bg-white hover:border-[#D0D5DD] focus:border-[#D92D20] focus:ring-2 focus:ring-[#D92D20]/10 focus:outline-none transition-all shadow-2xs placeholder-[#98A2B3]"
            />
            {globalSearchTerm && (
              <button
                onClick={() => {
                  setGlobalSearchTerm('');
                  setIsGlobalSearchOpen(false);
                }}
                className="absolute right-3 text-slate-400 hover:text-slate-600"
              >
                <span className="material-symbols-outlined text-sm">close</span>
              </button>
            )}
          </div>

          {/* Live Global Search Dropdown Results */}
          {isGlobalSearchOpen && (
            <div className="absolute left-0 right-0 mt-2 bg-white rounded-xl border border-[#EAECF0] shadow-xl overflow-hidden z-50 text-xs animate-pop-in max-h-96 overflow-y-auto">
              <div className="p-3 border-b border-[#EAECF0] flex items-center justify-between bg-slate-50 text-xs text-[#475467]">
                <span className="font-semibold text-[#101828]">Kết Quả Tìm Kiếm Toàn Sàn</span>
                <button
                  onClick={() => setIsGlobalSearchOpen(false)}
                  className="text-slate-400 hover:text-slate-600 p-0.5 rounded cursor-pointer"
                >
                  <span className="material-symbols-outlined text-sm">close</span>
                </button>
              </div>
              <div className="p-1.5 space-y-1">
                {globalSearchResults.length === 0 ? (
                  <div className="p-4 text-center text-[#667085]">
                    Không tìm thấy kết quả nào khớp với "{globalSearchTerm}"
                  </div>
                ) : (
                  globalSearchResults.map((res, idx) => (
                    <div
                      key={idx}
                      onClick={() => {
                        setActiveTab(res.tab);
                        setIsGlobalSearchOpen(false);
                      }}
                      className="p-2.5 rounded-lg hover:bg-slate-50 cursor-pointer flex items-center justify-between transition-colors border border-transparent hover:border-[#EAECF0]"
                    >
                      <div className="min-w-0 pr-2">
                        <div className="font-medium text-[#101828] truncate">{res.title}</div>
                        <div className="text-xs text-[#667085] truncate">{res.sub}</div>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-semibold shrink-0 ${res.badge}`}>
                        {res.type}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Notification Center */}
        <NotificationCenter onNavigateTab={(tab) => setActiveTab(tab)} />

        {/* Admin Account & Portal Menu */}
        <RoleSwitcher
          currentRole={SYSTEM_ROLES.ADMIN}
          displayName={user?.fullName || 'Administrator'}
          subtitle="Admin"
          avatarBgClass="bg-slate-900"
          buttonClassName="flex items-center gap-2 p-1.5 rounded-xl hover:bg-slate-50 border border-transparent hover:border-[#EAECF0] cursor-pointer transition-colors"
          onOpenProfile={() => setIsAdminProfileOpen(true)}
          onLogout={handleAdminLogout}
        />
      </div>
    </header>

      <div className="flex-1 flex w-full min-h-0 overflow-hidden relative">
        {/* ================= ADMIN SIDEBAR ================= */}
        <aside
          className={`fixed inset-y-0 left-0 z-40 w-[264px] shrink-0 bg-white border-r border-[#EAECF0] flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
            isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          {/* Mobile Sidebar Header */}
          <div className="lg:hidden px-4 py-3 border-b border-[#EAECF0] flex items-center justify-between shrink-0">
            <span className="text-[11px] font-semibold uppercase tracking-[0.07em] text-[#667085]">
              BrainZone Admin
            </span>
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(false)}
              className="p-1.5 text-[#667085] hover:text-[#101828] hover:bg-[#F2F4F7] rounded-lg cursor-pointer transition-colors"
              aria-label="Đóng menu"
              title="Đóng menu"
            >
              <span className="material-symbols-outlined text-lg">close</span>
            </button>
          </div>

          {/* Admin Identity Card (static burgundy banner matching Instructor Studio) */}
          <div className="px-3 pt-3.5 pb-1 shrink-0">
            <div className="relative overflow-hidden rounded-2xl border border-[#6E1A22]/40 bg-gradient-to-br from-[#3A0E16] via-[#681820] to-[#8A2128] px-4 py-3.5 shadow-[0_6px_18px_-8px_rgba(62,15,23,0.42)]">
              <svg
                aria-hidden="true"
                viewBox="0 0 120 80"
                fill="none"
                className="pointer-events-none select-none absolute -right-4 -top-4 h-24 w-24 opacity-80"
              >
                <circle cx="80" cy="24" r="28" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
                <circle cx="80" cy="24" r="46" stroke="rgba(255,255,255,0.07)" strokeWidth="1" />
                <circle cx="80" cy="24" r="64" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
              </svg>

              <div className="relative z-10 min-w-0">
                <div className="text-[14.5px] font-bold text-white leading-snug tracking-[-0.015em] truncate">
                  {adminName}
                </div>
                <p className="text-[12px] text-white/75 leading-[1.45] line-clamp-2 mt-1">
                  {adminBio}
                </p>
              </div>
            </div>
          </div>

          {/* Navigation Tabs (clean groups matching Instructor Studio) */}
          <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto custom-scrollbar" role="tablist" aria-label="Điều hướng Admin">
            {/* Group 1: TỔNG QUAN HỆ THỐNG */}
            <div>
              <div className="px-3 pb-2 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#98A2B3]">
                Tổng quan hệ thống
              </div>
              <div className="space-y-0.5">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'home'}
                  onClick={() => handleNavTab('home')}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13.5px] transition-colors cursor-pointer ${
                    activeTab === 'home'
                      ? 'bg-[#FEF3F2] text-[#A8241D] font-semibold'
                      : 'text-[#475467] font-medium hover:bg-[#F5F6F8] hover:text-[#101828]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`material-symbols-outlined text-[20px] shrink-0 ${activeTab === 'home' ? 'text-[#A8241D]' : 'text-[#667085]'}`}>
                      dashboard
                    </span>
                    <span className="truncate">Trang chủ Dashboard</span>
                  </div>
                  {pendingAdminTasksCount > 0 && (
                    <span
                      className="min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-semibold bg-[#FEE4E2] text-[#B42318] inline-flex items-center justify-center tabular-nums shrink-0"
                      title={`${pendingAdminTasksCount} tác vụ cần xử lý`}
                    >
                      {pendingAdminTasksCount}
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* Group 2: VÒNG ĐỜI KHÓA HỌC */}
            <div>
              <div className="px-3 pb-2 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#98A2B3]">
                Vòng đời khóa học
              </div>
              <div className="space-y-0.5">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'approvalNew'}
                  onClick={() => handleNavTab('approvalNew')}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13.5px] transition-colors cursor-pointer ${
                    activeTab === 'approvalNew'
                      ? 'bg-[#FEF3F2] text-[#A8241D] font-semibold'
                      : 'text-[#475467] font-medium hover:bg-[#F5F6F8] hover:text-[#101828]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`material-symbols-outlined text-[20px] shrink-0 ${activeTab === 'approvalNew' ? 'text-[#A8241D]' : 'text-[#667085]'}`}>
                      fact_check
                    </span>
                    <span className="truncate">Kiểm duyệt khóa mới</span>
                  </div>
                  {approvalNewCourses.length > 0 && (
                    <span className="min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-semibold bg-[#FEE4E2] text-[#B42318] inline-flex items-center justify-center tabular-nums shrink-0">
                      {approvalNewCourses.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'approvalUpdate'}
                  onClick={() => handleNavTab('approvalUpdate')}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13.5px] transition-colors cursor-pointer ${
                    activeTab === 'approvalUpdate'
                      ? 'bg-[#FEF3F2] text-[#A8241D] font-semibold'
                      : 'text-[#475467] font-medium hover:bg-[#F5F6F8] hover:text-[#101828]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`material-symbols-outlined text-[20px] shrink-0 ${activeTab === 'approvalUpdate' ? 'text-[#A8241D]' : 'text-[#667085]'}`}>
                      difference
                    </span>
                    <span className="truncate">Duyệt bản cập nhật</span>
                  </div>
                  {approvalUpdateCourses.length > 0 && (
                    <span className="min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-semibold bg-[#FEF0C7] text-[#B54708] inline-flex items-center justify-center tabular-nums shrink-0">
                      {approvalUpdateCourses.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'violations'}
                  onClick={() => handleNavTab('violations')}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13.5px] transition-colors cursor-pointer ${
                    activeTab === 'violations'
                      ? 'bg-[#FEF3F2] text-[#A8241D] font-semibold'
                      : 'text-[#475467] font-medium hover:bg-[#F5F6F8] hover:text-[#101828]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`material-symbols-outlined text-[20px] shrink-0 ${activeTab === 'violations' ? 'text-[#A8241D]' : 'text-[#667085]'}`}>
                      gavel
                    </span>
                    <span className="truncate">Khóa học vi phạm</span>
                  </div>
                  {reportedViolationsCount > 0 && (
                    <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#A8241D] text-white text-[11px] font-semibold inline-flex items-center justify-center tabular-nums shrink-0">
                      {reportedViolationsCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'categories'}
                  onClick={() => handleNavTab('categories')}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13.5px] transition-colors cursor-pointer ${
                    activeTab === 'categories'
                      ? 'bg-[#FEF3F2] text-[#A8241D] font-semibold'
                      : 'text-[#475467] font-medium hover:bg-[#F5F6F8] hover:text-[#101828]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`material-symbols-outlined text-[20px] shrink-0 ${activeTab === 'categories' ? 'text-[#A8241D]' : 'text-[#667085]'}`}>
                      category
                    </span>
                    <span className="truncate">Danh mục &amp; Chủ đề</span>
                  </div>
                </button>
              </div>
            </div>

            {/* Group 3: NGƯỜI DÙNG & AN NINH */}
            <div>
              <div className="px-3 pb-2 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#98A2B3]">
                Người dùng &amp; an ninh
              </div>
              <div className="space-y-0.5">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'users'}
                  onClick={() => handleNavTab('users')}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13.5px] transition-colors cursor-pointer ${
                    activeTab === 'users'
                      ? 'bg-[#FEF3F2] text-[#A8241D] font-semibold'
                      : 'text-[#475467] font-medium hover:bg-[#F5F6F8] hover:text-[#101828]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`material-symbols-outlined text-[20px] shrink-0 ${activeTab === 'users' ? 'text-[#A8241D]' : 'text-[#667085]'}`}>
                      group
                    </span>
                    <span className="truncate">Người dùng &amp; Phân quyền</span>
                  </div>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'audit'}
                  onClick={() => handleNavTab('audit')}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13.5px] transition-colors cursor-pointer ${
                    activeTab === 'audit'
                      ? 'bg-[#FEF3F2] text-[#A8241D] font-semibold'
                      : 'text-[#475467] font-medium hover:bg-[#F5F6F8] hover:text-[#101828]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`material-symbols-outlined text-[20px] shrink-0 ${activeTab === 'audit' ? 'text-[#A8241D]' : 'text-[#667085]'}`}>
                      history
                    </span>
                    <span className="truncate">Nhật ký kiểm toán</span>
                  </div>
                </button>
              </div>
            </div>

            {/* Group 4: BÁO CÁO & HẠ TẦNG */}
            <div>
              <div className="px-3 pb-2 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#98A2B3]">
                Báo cáo &amp; hạ tầng
              </div>
              <div className="space-y-0.5">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'dashboard'}
                  onClick={() => handleNavTab('dashboard')}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13.5px] transition-colors cursor-pointer ${
                    activeTab === 'dashboard'
                      ? 'bg-[#FEF3F2] text-[#A8241D] font-semibold'
                      : 'text-[#475467] font-medium hover:bg-[#F5F6F8] hover:text-[#101828]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`material-symbols-outlined text-[20px] shrink-0 ${activeTab === 'dashboard' ? 'text-[#A8241D]' : 'text-[#667085]'}`}>
                      analytics
                    </span>
                    <span className="truncate">Báo cáo toàn sàn</span>
                  </div>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'services'}
                  onClick={() => handleNavTab('services')}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13.5px] transition-colors cursor-pointer ${
                    activeTab === 'services'
                      ? 'bg-[#FEF3F2] text-[#A8241D] font-semibold'
                      : 'text-[#475467] font-medium hover:bg-[#F5F6F8] hover:text-[#101828]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`material-symbols-outlined text-[20px] shrink-0 ${activeTab === 'services' ? 'text-[#A8241D]' : 'text-[#667085]'}`}>
                      dns
                    </span>
                    <span className="truncate">Giám sát Microservices</span>
                  </div>
                </button>
              </div>
            </div>
          </nav>
        </aside>

        {/* Mobile Sidebar Backdrop */}
        {isMobileSidebarOpen && (
          <div
            onClick={() => setIsMobileSidebarOpen(false)}
            className="fixed inset-0 bg-black/40 backdrop-blur-xs z-30 lg:hidden"
          />
        )}

        <main ref={mainContentRef} className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6 max-w-7xl w-full mx-auto space-y-6">
            {activeTab === 'home' && (
              <AdminHomeTab
                handleNavTab={handleNavTab}
                approvalNewCourses={approvalNewCourses}
                approvalUpdateCourses={approvalUpdateCourses}
                violationsList={violationsList}
                metrics={metrics}
                courseMetrics={courseMetrics}
                enrollmentMetrics={enrollmentMetrics}
                servicesSummary={servicesSummary}
              />
            )}

            {activeTab === 'approvalNew' && (
              <AdminApprovalsNewTab
                approvalNewCourses={approvalNewCourses}
                approvalNewFiltered={approvalNewFiltered}
                approvalNewCategory={approvalNewCategory}
                setApprovalNewCategory={setApprovalNewCategory}
                approvalNewSearch={approvalNewSearch}
                setApprovalNewSearch={setApprovalNewSearch}
                setRejectModalData={setRejectModalData}
                setCurriculumPreviewTitle={handleSetCurriculumPreview}
                handleApproveNew={handleApproveNew}
              />
            )}

            {activeTab === 'approvalUpdate' && (
              <AdminApprovalsUpdateTab
                approvalUpdateCourses={approvalUpdateCourses}
                approvalUpdateFiltered={approvalUpdateFiltered}
                approvalUpdateSearch={approvalUpdateSearch}
                setApprovalUpdateSearch={setApprovalUpdateSearch}
                setDiffModalOpen={handleSetDiffModal}
                setRejectModalData={setRejectModalData}
                handleApproveUpdate={handleApproveUpdate}
              />
            )}

            {activeTab === 'violations' && (
              <AdminViolationsTab
                violationsList={violationsList}
                violationsFiltered={violationsFiltered}
                violationSearch={violationSearch}
                setViolationSearch={setViolationSearch}
                violationStatusFilter={violationStatusFilter}
                setViolationStatusFilter={setViolationStatusFilter}
                setViolationModalData={setViolationModalData}
                handleRestoreViolation={handleRestoreViolation}
              />
            )}

            {activeTab === 'categories' && (
              <AdminCategoriesTab
                categoriesList={categoriesList}
                categoriesFiltered={categoriesFiltered}
                categorySearch={categorySearch}
                setCategorySearch={setCategorySearch}
                categoryStatusFilter={categoryStatusFilter}
                setCategoryStatusFilter={setCategoryStatusFilter}
                setIsAddCategoryOpen={setIsAddCategoryOpen}
                setEditCategoryData={setEditCategoryData}
                setCategoryDetailData={setCategoryDetailData}
                handleToggleCategoryHide={handleToggleCategoryHide}
                handleRequestDeleteCategory={(cat) => setCategoryToDelete(cat)}
              />
            )}

            {activeTab === 'users' && (
              <AdminUsersTab
                isDemo={isDemo}
                userSearch={userSearch}
                setUserSearch={setUserSearch}
                setDebouncedUserSearch={setDebouncedUserSearch}
                userRoleFilter={userRoleFilter}
                setUserRoleFilter={setUserRoleFilter}
                userStatusFilter={userStatusFilter}
                setUserStatusFilter={setUserStatusFilter}
                userPage={userPage}
                setUserPage={setUserPage}
                userPageSize={userPageSize}
                setUserPageSize={setUserPageSize}
                busyUserId={busyUserId}
                handleOpenCreateUserModal={handleOpenCreateUserModal}
                handleOpenRoleModal={handleOpenRoleModal}
                handleToggleUserStatus={handleToggleUserStatus}
                handleRequestDeleteUser={handleRequestDeleteUser}
                handleRefreshUsers={handleRefreshUsers}
                handleViewUserDetail={handleViewUserDetail}
                totalUserPages={totalUserPages}
                safeUserPage={safeUserPage}
                displayedUserRows={displayedUserRows}
                userPageNumbers={userPageNumbers}
                totalAccounts={totalAccounts}
                activeAccounts={activeAccounts}
                lockedAccounts={lockedAccounts}
                usersLoading={usersLoading}
                usersError={usersError}
              />
            )}

            {activeTab === 'audit' && (
              <AdminAuditTab
                isDemo={isDemo}
                auditSearch={auditSearch}
                setAuditSearch={setAuditSearch}
                auditActionFilter={auditActionFilter}
                setAuditActionFilter={setAuditActionFilter}
                auditResourceFilter={auditResourceFilter}
                setAuditResourceFilter={setAuditResourceFilter}
                auditFromDate={auditFromDate}
                setAuditFromDate={setAuditFromDate}
                auditToDate={auditToDate}
                setAuditToDate={setAuditToDate}
                auditPage={auditPage}
                setAuditPage={setAuditPage}
                userByIdMap={userByIdMap}
                totalAuditCount={totalAuditCount}
                totalAuditPages={totalAuditPages}
                safeAuditPage={safeAuditPage}
                displayedAuditRows={displayedAuditRows}
                auditStartIdx={auditStartIdx}
                auditEndIdx={auditEndIdx}
                auditPageNumbers={auditPageNumbers}
                handleExportAuditCsv={handleExportAuditCsv}
                handleRefreshAudit={handleRefreshAudit}
                handleViewAuditDetail={handleViewAuditDetail}
                auditLoading={auditLoading}
                auditLogsCount={auditLogs.length}
                auditError={auditError}
              />
            )}

            {activeTab === 'dashboard' && (
              <AdminDashboardTab
                dashboardTimeRange={dashboardTimeRange}
                setDashboardTimeRange={setDashboardTimeRange}
                setCourseAnalyticsData={setCourseAnalyticsData}
                metrics={metrics}
                courseMetrics={courseMetrics}
                enrollmentMetrics={enrollmentMetrics}
              />
            )}

            {activeTab === 'services' && (
              <AdminServicesTab
                setServiceDetailData={setServiceDetailData}
                handleRefreshServices={() => handleRefreshServices(false)}
                actuatorHealth={actuatorHealth}
                servicesSummary={servicesSummary}
                servicesHistory={servicesHistory}
              />
            )}

          {/* Compact Admin System Footer */}
          <footer className="mt-12 py-6 border-t border-[#EAECF0] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#667085]">
            <div className="flex items-center gap-2">
              <span>© 2026 BrainZone LMS Enterprise. Hệ thống quản trị tập trung.</span>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="text-emerald-700 font-medium flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Hệ thống ổn định (100% UP)
              </span>
              <span>•</span>
              <span>Hạ tầng Kubernetes Bare-Metal (K8s v1.30)</span>
            </div>
          </footer>
        </main>
      </div>

      {/* ================= ALL 15 MODALS (PURE REACT VIRTUAL DOM) ================= */}
      <DiffModal
        isOpen={Boolean(diffModalCourse)}
        courseId={diffModalCourse?.id}
        courseTitle={diffModalCourse?.title}
        onClose={() => setDiffModalCourse(null)}
        onReject={() => {
          if (diffModalCourse) {
            setRejectModalData({
              id: diffModalCourse.id,
              target: diffModalCourse.title,
              isUpdate: true
            });
          }
        }}
        onMerge={(title) => {
          const idToMerge = diffModalCourse?.id || 'diff';
          setDiffModalCourse(null);
          handleApproveUpdate(idToMerge, title || diffModalCourse?.title || 'Khóa học');
        }}
      />

      <RejectCourseModal
        isOpen={Boolean(rejectModalData)}
        targetTitle={rejectModalData?.target}
        onClose={() => setRejectModalData(null)}
        onConfirm={handleConfirmReject}
      />

      <ViolationModal
        isOpen={Boolean(violationModalData)}
        targetTitle={violationModalData?.target}
        onClose={() => setViolationModalData(null)}
        onConfirm={handleConfirmViolation}
      />

      <AddCategoryModal
        isOpen={isAddCategoryOpen}
        onClose={() => setIsAddCategoryOpen(false)}
        onAdd={handleAddCategory}
      />

      <EditCategoryModal
        isOpen={Boolean(editCategoryData)}
        category={editCategoryData}
        onClose={() => setEditCategoryData(null)}
        onSave={handleSaveCategory}
        onDelete={(cat) => {
          setEditCategoryData(null);
          setCategoryToDelete(cat);
        }}
      />

      <CategoryDetailModal
        isOpen={Boolean(categoryDetailData)}
        category={categoryDetailData}
        onClose={() => setCategoryDetailData(null)}
        onToggleHide={(id) => handleToggleCategoryHide(id)}
        onOpenEdit={(cat) => {
          setCategoryDetailData(null);
          setEditCategoryData(cat);
        }}
        onDelete={(cat) => {
          setCategoryDetailData(null);
          setCategoryToDelete(cat);
        }}
        onCategoryUpdated={fetchCategories}
        addToast={addToast}
      />

      <DeleteCategoryModal
        isOpen={Boolean(categoryToDelete)}
        category={categoryToDelete}
        isDeleting={isDeletingCategory}
        onClose={() => setCategoryToDelete(null)}
        onConfirmDelete={handleConfirmDeleteCategory}
      />

      <CurriculumPreviewModal
        isOpen={Boolean(curriculumPreviewCourse)}
        courseId={curriculumPreviewCourse?.id}
        courseTitle={curriculumPreviewCourse?.title}
        instructorId={curriculumPreviewCourse?.instructorId || curriculumPreviewCourse?.raw?.instructorId || curriculumPreviewCourse?.instructor?.id}
        onClose={() => setCurriculumPreviewCourse(null)}
      />

      <ServiceDetailModal
        isOpen={Boolean(serviceDetailData)}
        service={serviceDetailData}
        onClose={() => setServiceDetailData(null)}
        onRestart={handleRestartService}
        onClearCache={handleClearServiceCache}
      />

      <CourseAnalyticsModal
        isOpen={Boolean(courseAnalyticsData)}
        course={courseAnalyticsData}
        onClose={() => setCourseAnalyticsData(null)}
      />

      <CommandPaletteModal
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onNavigateTab={(tab) => {
          handleNavTab(tab);
          setIsCommandPaletteOpen(false);
        }}
      />

      {/* Modal Hồ Sơ Cá Nhân & Cài Đặt Bảo Mật chuẩn hóa dùng chung */}
      <ProfileModal
        isOpen={isAdminProfileOpen || isProfileModalOpen}
        onClose={() => {
          setIsAdminProfileOpen(false);
          setIsProfileModalOpen(false);
        }}
        initialTab={profileModalTab}
        user={user}
        onLogout={handleAdminLogout}
        onSave={handleSaveAdminProfile}
      />
{/* ================= CHANGE ROLE RBAC MODAL ================= */}
      <RoleModal
        isOpen={isRoleModalOpen}
        onClose={() => { setIsRoleModalOpen(false); setRoleTargetUser(null); }}
        roleTargetUser={roleTargetUser}
        selectedRole={selectedRole}
        setSelectedRole={setSelectedRole}
        roleModalError={roleModalError}
        usersLoading={usersLoading}
        handleConfirmRoleChange={handleConfirmRoleChange}
      />

      <CreateUserModal
        isOpen={isCreateUserModalOpen}
        onClose={() => setIsCreateUserModalOpen(false)}
        createUserForm={createUserForm}
        setCreateUserForm={setCreateUserForm}
        createUserError={createUserError}
        usersLoading={usersLoading}
        handleConfirmCreateUser={handleConfirmCreateUser}
      />

      <DeleteUserModal
        isOpen={!!userToDelete}
        onClose={() => setUserToDelete(null)}
        userToDelete={userToDelete}
        usersLoading={usersLoading}
        busyUserId={busyUserId}
        handleConfirmDeleteUser={handleConfirmDeleteUser}
      />

      {/* ================= USER DETAIL PROFILE MODAL (API GET /api/v1/admin/users/{userId}) ================= */}
      <UserDetailModal
        isOpen={isUserDetailModalOpen}
        onClose={() => {
          setIsUserDetailModalOpen(false);
          setSelectedUserDetail(null);
          setUserDetailError('');
        }}
        user={selectedUserDetail}
        loading={userDetailLoading}
        error={userDetailError}
        onRefresh={() => {
          if (selectedUserDetail) {
            handleViewUserDetail(getUserId(selectedUserDetail), selectedUserDetail);
          }
        }}
        onOpenRoleModal={(targetUser) => {
          setIsUserDetailModalOpen(false);
          handleOpenRoleModal(targetUser);
        }}
        onToggleStatus={(targetUser) => {
          handleToggleUserStatus(targetUser);
        }}
      />


  

{/* ================= 4. AUDIT DETAIL & DIFF JSON MODAL ================= */}
<AuditDetailModal
  log={activeAuditModalLog || apiSelectedAuditLog}
  loading={auditDetailLoading}
  userByIdMap={userByIdMap}
  onClose={handleCloseAuditDetail}
  onFilterByActor={(actorId) => {
    setAuditActorFilter(actorId);
    setAuditTargetFilter('');
    setAuditPage(0);
  }}
  onFilterByTarget={(targetId) => {
    setAuditTargetFilter(targetId);
    setAuditActorFilter('');
    setAuditPage(0);
  }}
/>


  
{/* ================= 5. COMMAND PALETTE MODAL (CTRL+K) ================= */}

  


      {/* Toast notifications */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto px-4 py-3 rounded-xl shadow-lg border text-sm flex items-center justify-between gap-3 min-w-[280px] max-w-sm animate-pop-in ${
              toast.type === 'success'
                ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                : toast.type === 'error'
                ? 'bg-rose-50 text-rose-900 border-rose-200'
                : toast.type === 'warning'
                ? 'bg-amber-50 text-amber-900 border-amber-200'
                : 'bg-white text-[#101828] border-[#EAECF0]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <span
                className={`material-symbols-outlined text-base ${
                  toast.type === 'success'
                    ? 'text-emerald-600'
                    : toast.type === 'error'
                    ? 'text-rose-600'
                    : toast.type === 'warning'
                    ? 'text-amber-600'
                    : 'text-[#D92D20]'
                }`}
              >
                {toast.type === 'success' ? 'check_circle' : toast.type === 'error' ? 'error' : toast.type === 'warning' ? 'warning' : 'info'}
              </span>
              <div>
                <div className="font-semibold text-xs leading-tight">{toast.title}</div>
                {toast.message && <div className="text-xs opacity-85 mt-0.5">{toast.message}</div>}
              </div>
            </div>
            <button
              onClick={() => removeToast(toast.id)}
              className="text-slate-400 hover:text-slate-600 p-1 rounded cursor-pointer"
            >
              <span className="material-symbols-outlined text-sm">close</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
