import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import '../../styles/admin-console.css';
import { useAuth, useAdminUsers, useAuditLogs, useInternalMetrics } from '../../hooks';
import { tokenStorage } from '../../api/axiosClientApi';
import ProfileModal from '../../components/common/ProfileModal';
import NotificationCenter from '../../components/common/NotificationCenter';
import RoleSwitcher from '../../components/common/RoleSwitcher';
import AuditDetailModal from '../../components/admin/AuditDetailModal';
import DateRangePicker from '../../components/admin/DateRangePicker';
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

const ROLE_META = {
  ROLE_ADMIN: { label: 'QUẢN TRỊ VIÊN', shortLabel: 'Quản trị viên', badgeClass: 'badge-amber' },
  ROLE_INSTRUCTOR: { label: 'GIẢNG VIÊN', shortLabel: 'Giảng viên', badgeClass: 'badge-red' },
  ROLE_STUDENT: { label: 'HỌC VIÊN', shortLabel: 'Học viên', badgeClass: 'badge-navy' }
};

const STATUS_META = {
  ACTIVE: { label: 'HOẠT ĐỘNG', badgeClass: 'badge-green', isLocked: false },
  LOCKED: { label: 'ĐÃ BỊ KHÓA', badgeClass: 'badge-red', isLocked: true },
  BANNED: { label: 'ĐÃ BỊ KHÓA', badgeClass: 'badge-red', isLocked: true },
  PENDING_VERIFICATION: { label: 'CHỜ XÁC MINH', badgeClass: 'badge-amber', isLocked: false }
};

const DEMO_USERS_INITIAL = [
  { userId: 'demo-u-1', fullName: 'Lê Quốc Bảo', email: 'bao.le@techcorp.vn', roles: ['ROLE_STUDENT'], status: 'ACTIVE', coursesLabel: '4 khóa học', createdAt: '2026-08-12' },
  { userId: 'demo-u-2', fullName: 'TS. Nguyễn Hoàng Nam', email: 'nam.nguyen@archlab.edu.vn', roles: ['ROLE_INSTRUCTOR'], status: 'ACTIVE', coursesLabel: '3 khóa giảng dạy', createdAt: '2026-05-01' },
  { userId: 'demo-u-3', fullName: 'Vũ Trọng Đức', email: 'duc.vu@spammer.org', roles: ['ROLE_STUDENT'], status: 'LOCKED', coursesLabel: '1 khóa học', createdAt: '2026-07-04' },
  { userId: 'demo-u-4', fullName: 'Đỗ Thu Trang', email: 'trang.do@fintechviet.io', roles: ['ROLE_STUDENT'], status: 'ACTIVE', coursesLabel: '6 khóa học', createdAt: '2026-06-15' },
  { userId: 'demo-u-5', fullName: 'ThS. Trần Đình Trọng', email: 'trong.tran@cloudexperts.vn', roles: ['ROLE_INSTRUCTOR'], status: 'ACTIVE', coursesLabel: '5 khóa giảng dạy', createdAt: '2026-03-20' },
  { userId: 'demo-u-6', fullName: 'Nguyễn Minh Khang', email: 'khang.nguyen@securityhub.com', roles: ['ROLE_ADMIN'], status: 'ACTIVE', coursesLabel: '12 quyền hạn', createdAt: '2026-01-10' },
  { userId: 'demo-u-7', fullName: 'Phạm Thu Uyên', email: 'uyen.pham@datastat.edu.vn', roles: ['ROLE_STUDENT'], status: 'ACTIVE', coursesLabel: '2 khóa học', createdAt: '2026-08-28' },
  { userId: 'demo-u-8', fullName: 'Hoàng Minh Tuấn', email: 'tuan.hoang@cryptoshadow.net', roles: ['ROLE_STUDENT'], status: 'LOCKED', coursesLabel: '0 khóa học', createdAt: '2026-09-02' }
];

const getUserId = (u) => u?.userId ?? u?.id;

const normalizeRoleCode = (role) => {
  const r = String(role || '').trim().toUpperCase();
  if (r === 'ADMIN' || r === 'ROLE_ADMIN' || r === 'QUẢN TRỊ VIÊN') return 'ROLE_ADMIN';
  if (r === 'INSTRUCTOR' || r === 'ROLE_INSTRUCTOR' || r === 'GIẢNG VIÊN') return 'ROLE_INSTRUCTOR';
  return 'ROLE_STUDENT';
};

const getUserRolesList = (u) => {
  const raw = Array.isArray(u?.roles) ? u.roles : u?.role ? [u.role] : ['ROLE_STUDENT'];
  const normalized = Array.from(new Set(raw.map(normalizeRoleCode)));
  return normalized.length > 0 ? normalized : ['ROLE_STUDENT'];
};

const getPrimaryRole = (u) => {
  const list = getUserRolesList(u);
  if (list.includes('ROLE_ADMIN')) return 'ROLE_ADMIN';
  if (list.includes('ROLE_INSTRUCTOR')) return 'ROLE_INSTRUCTOR';
  return 'ROLE_STUDENT';
};

const formatDateShort = (val) => {
  if (!val) return '—';
  const str = String(val);
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
  const d = new Date(str);
  return Number.isNaN(d.getTime()) ? str : d.toISOString().slice(0, 10);
};

export default function AdminConsolePage() {
  const navigate = useNavigate();

  // Hook thông tin Quản trị viên
  const { user, fetchMe, logout } = useAuth();
  const isDemo = Boolean(user?.isDemo);

  // Hook Quản trị Người dùng & Phân quyền (AdminController: GET /api/v1/admin/users, PUT roles, PATCH status, DELETE)
  const {
    users,
    loading: usersLoading,
    error: usersError,
    fetchUsers,
    createUser,
    updateUserRoles,
    updateUserStatus,
    deleteUser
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

  // Hook Giao tiếp Nội bộ & Số liệu Thống kê Hệ thống (UserMetricsController & NotificationMetricsController)
  const { metrics, notificationMetrics, fetchMetrics, fetchNotificationMetrics } = useInternalMetrics();

  // State quản lý bảng Người dùng & Phân quyền
  const [demoUsers, setDemoUsers] = useState(DEMO_USERS_INITIAL);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('ALL');
  const [userStatusFilter, setUserStatusFilter] = useState('ALL');
  const [userPage, setUserPage] = useState(1);
  const userPageSize = 5;
  const [busyUserId, setBusyUserId] = useState(null);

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
  const auditPageSize = 10;
  const [activeAuditModalLog, setActiveAuditModalLog] = useState(null);

  // Bắt buộc xác thực & Phân quyền ROLE_ADMIN (đọc trực tiếp từ JWT token)
  useEffect(() => {
    const token = tokenStorage.getAccessToken();
    if (!token) {
      if (window.showToast) {
        window.showToast('Yêu cầu xác thực', 'Vui lòng đăng nhập bằng tài khoản Quản trị viên để truy cập Admin Console.', 'warning');
      }
      navigate('/login', { replace: true });
      return;
    }
    const currentRoles = extractRolesFromToken(token, user || tokenStorage.getCurrentUser());
    if (currentRoles.length > 0 && !hasRequiredRole(currentRoles, [SYSTEM_ROLES.ADMIN])) {
      if (window.showToast) {
        window.showToast('Từ chối quyền hạn', 'Tài khoản của bạn không có vai trò ROLE_ADMIN.', 'error');
      }
      navigate(getRoleRedirectPath(currentRoles), { replace: true });
    }
  }, [user, navigate]);

  const buildAuditQueryParams = useCallback(
    (overrides = {}) => {
      const targetPage = overrides.page !== undefined ? overrides.page : auditPage;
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
        size: auditPageSize,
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
      auditActionFilter,
      auditResourceFilter,
      auditActorFilter,
      auditTargetFilter,
      auditFromDate,
      auditToDate
    ]
  );

  // Tải thông tin Admin & danh sách dữ liệu khi vào trang
  useEffect(() => {
    if (!tokenStorage.getAccessToken()) return;
    fetchMe();
    if (!isDemo) {
      fetchUsers().catch(() => {});
      fetchMetrics().catch(() => {});
      fetchNotificationMetrics().catch(() => {});
    }
  }, [isDemo, fetchMe, fetchUsers, fetchMetrics, fetchNotificationMetrics]);

  // Đồng bộ Nhật ký Kiểm toán qua GET /api/v1/admin/audit-logs khi bộ lọc / phân trang thay đổi
  useEffect(() => {
    if (isDemo || !tokenStorage.getAccessToken()) return;
    fetchAuditLogs(buildAuditQueryParams()).catch(() => {});
  }, [isDemo, fetchAuditLogs, buildAuditQueryParams]);

  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [profileModalTab, setProfileModalTab] = useState('info');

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
      if (window.showToast) {
        window.showToast('Phân quyền thành công', `Tài khoản ${roleTargetUser.fullName} đã được cấp vai trò mới: ${roleLabel}.`, 'success');
      }
      return;
    }

    try {
      setRoleModalError('');
      await updateUserRoles(targetId, nextRoles);
      setIsRoleModalOpen(false);
      setRoleTargetUser(null);
      if (window.showToast) {
        window.showToast('Phân quyền thành công', `Tài khoản ${roleTargetUser.fullName || roleTargetUser.email} đã được cập nhật vai trò: ${roleLabel}.`, 'success');
      }
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Cập nhật vai trò thất bại.';
      setRoleModalError(msg);
      if (window.showToast) {
        window.showToast('Phân quyền thất bại', msg, 'error');
      }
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
      if (window.showToast) {
        window.showToast('Không thể thực hiện', 'Bạn không thể tự khóa tài khoản Quản trị viên đang đăng nhập.', 'warning');
      }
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
      if (window.showToast) {
        window.showToast('Thao tác thất bại', msg, 'error');
      }
    } finally {
      setBusyUserId(null);
    }
  };

  const handleRequestDeleteUser = (targetUser) => {
    const targetId = getUserId(targetUser);
    if (getUserId(user) && targetId === getUserId(user)) {
      if (window.showToast) {
        window.showToast('Không thể thực hiện', 'Bạn không thể xóa chính tài khoản đang đăng nhập.', 'warning');
      }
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
      if (window.showToast) {
        window.showToast('Đã xóa người dùng', `Tài khoản ${displayName} đã được xóa khỏi danh sách mẫu.`, 'success');
      }
      return;
    }

    try {
      setBusyUserId(targetId);
      await deleteUser(targetId);
      setUserToDelete(null);
      if (window.showToast) {
        window.showToast('Đã xóa người dùng', `Đã xóa tài khoản ${displayName} khỏi hệ thống.`, 'success');
      }
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Không thể xóa người dùng.';
      if (window.showToast) {
        window.showToast('Xóa thất bại', msg, 'error');
      }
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
      setUserPage(1);
      setIsCreateUserModalOpen(false);
      if (window.showToast) {
        window.showToast('Tạo tài khoản thành công', `Người dùng "${fullName}" đã được tạo với vai trò ${ROLE_META[role]?.shortLabel || role}.`, 'success');
      }
      return;
    }

    try {
      const { roleWarning } = await createUser({
        fullName,
        email,
        password,
        roles: [role]
      });
      setUserPage(1);
      setIsCreateUserModalOpen(false);
      if (window.showToast) {
        window.showToast(
          'Tạo tài khoản thành công',
          `Đã tạo tài khoản "${fullName}" (${email}) qua API.`,
          'success'
        );
        if (roleWarning) {
          window.showToast('Lưu ý phân quyền', roleWarning, 'warning');
        }
      }
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Không thể tạo tài khoản người dùng.';
      setCreateUserError(msg);
      if (window.showToast) {
        window.showToast('Tạo tài khoản thất bại', msg, 'error');
      }
    }
  };

  const handleRefreshUsers = async () => {
    if (isDemo) {
      if (window.showToast) {
        window.showToast('Chế độ Demo', 'Đang hiển thị danh sách tài khoản mẫu.', 'info');
      }
      return;
    }
    try {
      await fetchUsers();
      fetchMetrics().catch(() => {});
      if (window.showToast) {
        window.showToast('Đã đồng bộ', 'Danh sách người dùng đã được tải mới từ máy chủ.', 'success');
      }
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Không thể tải danh sách người dùng.';
      if (window.showToast) {
        window.showToast('Lỗi đồng bộ', msg, 'error');
      }
    }
  };

  const displayUsers = isDemo ? demoUsers : users;

  const filteredUsers = useMemo(() => {
    const searchLower = userSearch.trim().toLowerCase();
    return displayUsers.filter((u) => {
      const name = (u.fullName || u.name || '').toLowerCase();
      const email = (u.email || '').toLowerCase();
      const userRoles = getUserRolesList(u);
      const userStatus = String(u.status || 'ACTIVE').toUpperCase();

      const matchSearch = !searchLower || name.includes(searchLower) || email.includes(searchLower);
      const matchRole = userRoleFilter === 'ALL' || userRoles.includes(userRoleFilter);
      const matchStatus =
        userStatusFilter === 'ALL' ||
        userStatus === userStatusFilter ||
        (userStatusFilter === 'LOCKED' && userStatus === 'BANNED');

      return matchSearch && matchRole && matchStatus;
    });
  }, [displayUsers, userSearch, userRoleFilter, userStatusFilter]);

  const totalUserPages = Math.max(1, Math.ceil(filteredUsers.length / userPageSize));
  const safeUserPage = Math.min(userPage, totalUserPages);
  const paginatedUsers = useMemo(() => {
    const start = (safeUserPage - 1) * userPageSize;
    return filteredUsers.slice(start, start + userPageSize);
  }, [filteredUsers, safeUserPage]);

  const userStartIdx = filteredUsers.length === 0 ? 0 : (safeUserPage - 1) * userPageSize + 1;
  const userEndIdx = Math.min(safeUserPage * userPageSize, filteredUsers.length);

  const totalMembersCount = isDemo
    ? '2,450'
    : (metrics?.totalUsers ?? metrics?.total ?? displayUsers.length);
  const activeMembersCount = isDemo
    ? '1,842 đang trực tuyến'
    : `${metrics?.activeUsers ?? metrics?.active ?? displayUsers.filter((u) => String(u.status || '').toUpperCase() === 'ACTIVE').length} đang hoạt động`;

  const userByIdMap = useMemo(() => {
    const map = new Map();
    if (user && getUserId(user)) {
      map.set(getUserId(user), user);
    }
    for (const u of displayUsers) {
      const id = getUserId(u);
      if (id) map.set(id, u);
    }
    return map;
  }, [displayUsers, user]);

  const filteredDemoAuditLogs = useMemo(() => {
    const searchLower = auditSearch.trim().toLowerCase();
    return DEMO_AUDIT_LOGS_INITIAL.filter((item) => {
      const actionMeta = getAuditActionMeta(item);
      const actor = resolveAuditActorDisplay(item, userByIdMap);
      const target = resolveAuditTargetDisplay(item, userByIdMap);
      const summary = buildAuditSummary(item, userByIdMap);
      const matchAction = auditActionFilter === 'ALL' || item.action === auditActionFilter;
      const matchResource =
        auditResourceFilter === 'ALL' ||
        String(item.resourceType || '').toUpperCase() === auditResourceFilter;
      const matchActor = !auditActorFilter || item.actorUserId === auditActorFilter;
      const matchTarget = !auditTargetFilter || item.targetUserId === auditTargetFilter;
      const itemDate = toLocalCalendarDateIso(item.createdAt);
      const matchFrom = !auditFromDate || (itemDate && itemDate >= auditFromDate);
      const matchTo = !auditToDate || (itemDate && itemDate <= auditToDate);
      const matchSearch =
        !searchLower ||
        actor.label.toLowerCase().includes(searchLower) ||
        target.label.toLowerCase().includes(searchLower) ||
        String(item.ipAddress || '').toLowerCase().includes(searchLower) ||
        String(item.action || '').toLowerCase().includes(searchLower) ||
        actionMeta.label.toLowerCase().includes(searchLower) ||
        summary.toLowerCase().includes(searchLower);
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
    auditSearch,
    auditActionFilter,
    auditResourceFilter,
    auditActorFilter,
    auditTargetFilter,
    auditFromDate,
    auditToDate,
    userByIdMap
  ]);

  const filteredRealAuditLogs = useMemo(() => {
    const searchLower = auditSearch.trim().toLowerCase();
    if (!searchLower) return auditLogs;
    return auditLogs.filter((item) => {
      const actionMeta = getAuditActionMeta(item);
      const actor = resolveAuditActorDisplay(item, userByIdMap);
      const target = resolveAuditTargetDisplay(item, userByIdMap);
      const summary = buildAuditSummary(item, userByIdMap);
      return (
        String(item.auditLogId || '').toLowerCase().includes(searchLower) ||
        String(item.actorUserId || '').toLowerCase().includes(searchLower) ||
        String(item.targetUserId || '').toLowerCase().includes(searchLower) ||
        actor.label.toLowerCase().includes(searchLower) ||
        actor.subLabel.toLowerCase().includes(searchLower) ||
        target.label.toLowerCase().includes(searchLower) ||
        target.subLabel.toLowerCase().includes(searchLower) ||
        String(item.ipAddress || '').toLowerCase().includes(searchLower) ||
        String(item.resourceId || '').toLowerCase().includes(searchLower) ||
        String(item.action || '').toLowerCase().includes(searchLower) ||
        actionMeta.label.toLowerCase().includes(searchLower) ||
        summary.toLowerCase().includes(searchLower)
      );
    });
  }, [auditLogs, auditSearch, userByIdMap]);

  const matchedAuditSearchUser = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    if (!q || isDemo) return null;
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(q)) {
      return { userId: q, label: q };
    }
    const found = displayUsers.find(
      (u) =>
        (u.email || '').toLowerCase() === q ||
        (u.fullName || '').toLowerCase() === q
    );
    return found
      ? { userId: getUserId(found), label: found.fullName || found.email }
      : null;
  }, [auditSearch, displayUsers, isDemo]);

  const demoAuditPageSize = 5;
  const totalAuditPages = isDemo
    ? Math.max(1, Math.ceil(filteredDemoAuditLogs.length / demoAuditPageSize))
    : Math.max(1, auditPageInfo.totalPages || 1);
  const safeAuditPage = Math.min(auditPage, totalAuditPages - 1);
  const displayedAuditRows = useMemo(() => {
    if (isDemo) {
      const start = safeAuditPage * demoAuditPageSize;
      return filteredDemoAuditLogs.slice(start, start + demoAuditPageSize);
    }
    return filteredRealAuditLogs;
  }, [isDemo, filteredDemoAuditLogs, filteredRealAuditLogs, safeAuditPage]);

  const totalAuditElements = isDemo
    ? filteredDemoAuditLogs.length
    : auditSearch.trim()
      ? filteredRealAuditLogs.length
      : (auditPageInfo.totalElements ?? filteredRealAuditLogs.length);
  const effectiveAuditSize = isDemo ? demoAuditPageSize : auditPageSize;
  const auditStartIdx =
    displayedAuditRows.length === 0 ? 0 : safeAuditPage * effectiveAuditSize + 1;
  const auditEndIdx =
    displayedAuditRows.length === 0 ? 0 : auditStartIdx + displayedAuditRows.length - 1;

  const auditPageNumbers = useMemo(() => {
    const maxButtons = 5;
    const half = Math.floor(maxButtons / 2);
    let start = Math.max(0, safeAuditPage - half);
    const end = Math.min(totalAuditPages - 1, start + maxButtons - 1);
    start = Math.max(0, end - maxButtons + 1);
    const pages = [];
    for (let i = start; i <= end; i++) pages.push(i);
    return pages;
  }, [safeAuditPage, totalAuditPages]);

  const handleRefreshAuditLogs = useCallback(async () => {
    if (isDemo) {
      if (window.showToast) {
        window.showToast('Chế độ Demo', 'Đang hiển thị nhật ký kiểm toán mẫu.', 'info');
      }
      return;
    }
    try {
      await fetchAuditLogs(buildAuditQueryParams());
      if (window.showToast) {
        window.showToast('Đã đồng bộ', 'Nhật ký kiểm toán đã được tải mới từ máy chủ.', 'success');
      }
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Không thể tải nhật ký kiểm toán.';
      if (window.showToast) {
        window.showToast('Lỗi đồng bộ', msg, 'error');
      }
    }
  }, [isDemo, fetchAuditLogs, buildAuditQueryParams]);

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
    const rowsToExport = isDemo ? filteredDemoAuditLogs : filteredRealAuditLogs;
    if (rowsToExport.length === 0) {
      if (window.showToast) {
        window.showToast('Không có dữ liệu', 'Không có bản ghi nhật ký kiểm toán nào để xuất CSV.', 'warning');
      }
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
  }, [isDemo, filteredDemoAuditLogs, filteredRealAuditLogs, userByIdMap]);

  const adminName = user?.fullName || 'Quản trị viên';
  const adminEmail = user?.email || 'admin@brainzone.vn';
  const adminCode = user?.userId ? '#' + user.userId.slice(0, 8).toUpperCase() : '#ADM-ROOT';
  const adminInitials = adminName.split(' ').filter(Boolean).map(w => w[0]).slice(-2).join('').toUpperCase() || 'AD';

  useEffect(() => {
    window.__reactUsersManaged = true;
    window.__reactAuditManaged = true;
    window.openCreateUserModal = handleOpenCreateUserModal;
    window.__exportReactAuditLogsCSV = handleExportAuditCsv;
    window.__onReactAuditTabOpen = () => {
      if (!isDemo && tokenStorage.getAccessToken()) {
        fetchAuditLogs(buildAuditQueryParams()).catch(() => {});
      }
    };
    window.__openReactProfileModal = (tab = 'info') => {
      setProfileModalTab(tab);
      setIsProfileModalOpen(true);
    };
    window.openProfileModal = window.__openReactProfileModal;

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

    return () => {
      window.__reactUsersManaged = false;
      window.__reactAuditManaged = false;
      window.openCreateUserModal = null;
      window.__exportReactAuditLogsCSV = null;
      window.__onReactAuditTabOpen = null;
      window.__openReactProfileModal = null;
      window.openProfileModal = null;
      window.removeEventListener('keydown', handleEsc);
    };
  }, [
    handleOpenCreateUserModal,
    handleExportAuditCsv,
    isDemo,
    fetchAuditLogs,
    buildAuditQueryParams,
    setApiSelectedAuditLog
  ]);

  useEffect(() => {
    const scriptEl = document.createElement('script');
    scriptEl.src = '/scripts/AdminConsolePage.js';
    document.body.appendChild(scriptEl);
    return () => {
      scriptEl.remove();
    };
  }, []);

  return (
    <div className="adminconsolepage-wrapper h-[100dvh] max-h-[100dvh] bg-[#F8FAFC] flex flex-col font-sans antialiased text-[#17171C] overflow-hidden">
      {/* React Profile & Security Settings Modal */}
      <ProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        initialTab={profileModalTab}
      />

{/* ================= TOP GLOBAL NAVIGATION HEADER (full-bleed, rigid pinned) ================= */}

<header className="shrink-0 h-20 bg-white/95 backdrop-blur border-b border-[#ECECF1] shadow-xs flex items-center justify-between px-4 sm:px-6 lg:px-8 gap-3 sm:gap-4 z-50 w-full">

    {/* Left: Mobile Menu Toggle & Brand Logo (Không dùng đường phân cách) */}
    <div className="flex items-center gap-3 sm:gap-4 min-w-0">
      {/* Mobile Sidebar Toggle */}
      <button onClick={(e) => { try { (new Function('event', 'e', "toggleMobileSidebar()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="lg:hidden p-2 rounded-xl border border-[#ECECF1] text-slate-600 hover:bg-slate-100 cursor-pointer" aria-label="Mở menu">
        <span className="material-symbols-outlined text-xl">menu</span>
      </button>

      {/* Brand Logo (Giữ kích thước chuẩn logo lớn như student-dashboard.html & instructor-studio.html) */}
      <a href="index.html" className="flex items-center shrink-0" aria-label="StudioLMS">
        <img src="https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/icon-header.png" alt="StudioLMS" className="h-12 sm:h-14 w-auto object-contain" onError={(e) => { try { (new Function('event', 'e', "this.style.display='none';this.nextElementSibling.style.display='block'")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} />
        <span style={{"display":"none"}} className="font-mono font-bold text-2xl text-navy-900">STUDIO<span className="text-brand-500">.LMS</span></span>
      </a>

      {/* Hidden span for JS backward compatibility */}
      <span id="breadcrumbCurrent" className="hidden">Kiểm duyệt khóa mới</span>
    </div>

    {/* Center/Right: Quick Search & Utilities */}
    <div className="flex items-center gap-2 sm:gap-3 shrink-0">

      {/* Global Quick Search with Real-time Search Dropdown (Enlarged) */}
      <div className="relative w-64 sm:w-72 md:w-80 lg:w-96" id="globalSearchContainer">
        <div className="flex items-center relative">
          <span className="material-symbols-outlined absolute left-3 text-[#6E6E7A] text-lg pointer-events-none">search</span>
          <input type="text" id="globalSearchInput" onInput={(e) => { try { (new Function('event', 'e', "handleGlobalHeaderSearch(this.value)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} onKeydown={(e) => { try { (new Function('event', 'e', "if(event.key==='Enter') executeGlobalHeaderSearch(this.value)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} placeholder="Tìm kiếm khóa học, người dùng, audit..." className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#ECECF1] text-sm bg-white hover:border-[#E5382E]/40 focus:bg-white focus:border-[#E5382E] focus:outline-none transition-all shadow-2xs" />
        </div>

        {/* Live Global Search Dropdown Results */}
        <div id="globalSearchDropdown" className="hidden absolute left-0 right-0 mt-2 bg-white rounded-xl border border-[#ECECF1] shadow-2xl overflow-hidden z-50 text-xs animate-pop-in max-h-96 overflow-y-auto">
          <div className="p-2.5 border-b border-slate-100 flex items-center justify-between bg-slate-50 text-xs text-[#6E6E7A]">
            <span className="font-bold text-[#0E1424]">Kết Quả Tìm Kiếm Toàn Sàn</span>
            <button onClick={(e) => { try { (new Function('event', 'e', "closeGlobalSearchDropdown()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-slate-400 hover:text-slate-600">
              <span className="material-symbols-outlined text-sm">close</span>
            </button>
          </div>
          <div id="globalSearchResultsContainer" className="p-1 space-y-1">
            {/* Populated dynamically by handleGlobalHeaderSearch() */}
          </div>
        </div>
      </div>

      {/* Server Telemetry Badge */}
      <div className="hidden xl:flex items-center gap-2 text-xs font-mono bg-white px-3 py-2 rounded-xl border border-[#ECECF1] text-[#3F3F49] shadow-2xs">
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
        <span>Cụm: PROD-VN01</span>
        <span className="text-slate-300">|</span>
        <span className="text-emerald-700 font-semibold">Uptime 99.98%</span>
      </div>

      {/* In-app Notification Bell (Notification Service) */}
      <NotificationCenter
        variant="admin"
        allowDelete={false}
        onNavigateTab={(tabId) => {
          if (typeof window.switchAdminTab === 'function') {
            window.switchAdminTab(tabId);
          }
        }}
        buttonClassName="tactile-btn relative p-2.5 rounded-xl border border-[#ECECF1] bg-white hover:bg-slate-50 text-[#17171C] transition-colors cursor-pointer flex items-center justify-center shadow-2xs"
        iconClassName="text-xl text-[#6E6E7A]"
        badgeSizeClassName="min-w-[18px] h-[18px] text-[10px]"
      />

      {/* Role Switching Dropdown */}
      <RoleSwitcher
        currentRole={SYSTEM_ROLES.ADMIN}
        buttonLabel="Quản trị viên"
        onLogout={() => {
          logout();
          navigate('/login');
        }}
        logoutLabel="Đăng xuất Quản trị viên"
      />

      {/* Admin Profile Button (Xem Thông Tin Cá Nhân) */}
      <button onClick={(e) => { try { (new Function('event', 'e', "openAdminProfileModal()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} id="adminProfileBtn" className="tactile-btn flex items-center gap-2 p-1.5 sm:px-3 sm:py-2 rounded-xl border border-[#ECECF1] bg-white hover:bg-slate-50 text-[#0E1424] cursor-pointer transition-colors shadow-2xs" title="Xem và chỉnh sửa thông tin cá nhân">
        <div className="w-8 h-8 rounded-full bg-[#E5382E] text-white flex items-center justify-center font-bold text-xs shadow-xs shrink-0">
          {adminInitials}
        </div>
        <div className="hidden sm:flex flex-col text-left min-w-0">
          <span className="text-sm font-bold text-[#0E1424] truncate leading-tight">{adminName}</span>
          <span className="text-[11px] text-[#6E6E7A] font-medium leading-none">{adminCode}</span>
        </div>
        <span className="material-symbols-outlined text-xs text-[#6E6E7A] hidden md:inline">keyboard_arrow_down</span>
      </button>

    </div>
  </header>


  
{/* ================= WORKSPACE WRAPPER (SIDEBAR + MAIN CONTENT) ================= */}

<div className="flex-1 flex w-full min-h-0 overflow-hidden relative">

    {/* BACKDROP FOR MOBILE SIDEBAR */}
    <div id="sidebarBackdrop" onClick={(e) => { try { (new Function('event', 'e', "toggleMobileSidebar()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="hidden fixed inset-0 bg-slate-900/50 z-40 lg:hidden backdrop-blur-xs transition-opacity"></div>

    {/* ================= LEFT COLLAPSIBLE VERTICAL SIDEBAR (Cố định cứng vị trí, không di chuyển khi cuộn) ================= */}
    <aside id="adminSidebar" className="fixed inset-y-0 left-0 z-50 w-60 xl:w-64 bg-white border-r border-[#ECECF1] flex flex-col justify-between shrink-0 transform -translate-x-full lg:translate-x-0 lg:static lg:h-full transition-transform duration-200 ease-in-out shadow-lg lg:shadow-none overflow-y-auto custom-scrollbar">

      {/* 1. Thông Tin Quản Trị Viên (tương tự instructor-studio.html) */}
      <div className="p-3.5 sm:p-4 flex items-center justify-between gap-2.5 border-b border-[#ECECF1] bg-white">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 shrink-0 rounded-xl bg-[#E5382E] text-white flex items-center justify-center font-bold text-xs shadow-2xs">
            AD
          </div>
          <div className="min-w-0">
            <div className="text-lg font-bold text-[#0E1424] truncate">Quản Trị Viên Trưởng</div>
            <div className="text-[12px] text-[#6E6E7A] truncate">System Administrator</div>
            <div className="text-[11px] text-[#A6A6B0] font-mono truncate">#ADM-001 • root@lms.vn</div>
          </div>
        </div>
        <button onClick={(e) => { try { (new Function('event', 'e', "toggleMobileSidebar()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="lg:hidden p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer" title="Đóng menu">
          <span className="material-symbols-outlined text-lg">close</span>
        </button>
      </div>

      {/* 2. Navigation Categories & Tabs */}
      <nav className="flex-1 p-3 space-y-4 overflow-y-auto custom-scrollbar">

        {/* Group 0: TỔNG QUAN HỆ THỐNG */}
        <div>
          <div className="px-2.5 pb-1 text-[11px] font-bold uppercase tracking-wider text-[#6E6E7A] font-mono">
            Tổng Quan Hệ Thống
          </div>
          <div className="space-y-1">
            <button onClick={(e) => { try { (new Function('event', 'e', "switchAdminTab('home')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} id="navTabHome" className="w-full text-left px-3.5 py-2.5 text-xs font-bold rounded-xl text-white bg-[#A8241D] border border-[#A8241D] transition-all flex items-center justify-between group cursor-pointer shadow-xs">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-lg">dashboard</span>
                <span>Trang chủ Dashboard</span>
              </div>
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" title="Trực tuyến"></span>
            </button>
          </div>
        </div>

        {/* Group 1: VÒNG ĐỜI KHÓA HỌC */}
        <div>
          <div className="px-2.5 pb-1 text-[11px] font-bold uppercase tracking-wider text-[#6E6E7A] font-mono">
            Vòng Đời Khóa Học
          </div>
          <div className="space-y-1">
            <button onClick={(e) => { try { (new Function('event', 'e', "switchAdminTab('approvalNew')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} id="navTabApprovalNew" className="w-full text-left px-3.5 py-2.5 text-xs font-semibold rounded-xl text-[#6E6E7A] hover:text-[#0E1424] hover:bg-slate-50 border border-transparent transition-all flex items-center justify-between group cursor-pointer">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-lg">fact_check</span>
                <span>Kiểm duyệt khóa mới</span>
              </div>
              <span className="px-1.5 py-0.5 text-xs font-mono font-bold rounded-md bg-[#E5382E] text-white">2</span>
            </button>

            <button onClick={(e) => { try { (new Function('event', 'e', "switchAdminTab('approvalUpdate')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} id="navTabApprovalUpdate" className="w-full text-left px-3.5 py-2.5 text-xs font-semibold rounded-xl text-[#6E6E7A] hover:text-[#0E1424] hover:bg-slate-50 border border-transparent transition-all flex items-center justify-between group cursor-pointer">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-lg">difference</span>
                <span>Duyệt bản cập nhật</span>
              </div>
              <span className="px-1.5 py-0.5 text-xs font-mono font-semibold rounded-md bg-amber-100 text-amber-800">2</span>
            </button>

            <button onClick={(e) => { try { (new Function('event', 'e', "switchAdminTab('violations')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} id="navTabViolations" className="w-full text-left px-3.5 py-2.5 text-xs font-semibold rounded-xl text-[#6E6E7A] hover:text-[#0E1424] hover:bg-slate-50 border border-transparent transition-all flex items-center justify-between group cursor-pointer">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-lg">gavel</span>
                <span>Khóa học vi phạm</span>
              </div>
              <span className="px-1.5 py-0.5 text-xs font-mono font-semibold rounded-md bg-rose-100 text-[#E5382E]">1</span>
            </button>

            <button onClick={(e) => { try { (new Function('event', 'e', "switchAdminTab('categories')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} id="navTabCategories" className="w-full text-left px-3.5 py-2.5 text-xs font-semibold rounded-xl text-[#6E6E7A] hover:text-[#0E1424] hover:bg-slate-50 border border-transparent transition-all flex items-center gap-2.5 group cursor-pointer">
              <span className="material-symbols-outlined text-lg">category</span>
              <span>Danh mục &amp; Chủ đề</span>
            </button>
          </div>
        </div>

        {/* Group 2: NGƯỜI DÙNG & AN NINH */}
        <div>
          <div className="px-2.5 pb-1 text-[11px] font-bold uppercase tracking-wider text-[#6E6E7A] font-mono">
            Người Dùng &amp; An Ninh
          </div>
          <div className="space-y-1">
            <button onClick={(e) => { try { (new Function('event', 'e', "switchAdminTab('users')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} id="navTabUsers" className="w-full text-left px-3.5 py-2.5 text-xs font-semibold rounded-xl text-[#6E6E7A] hover:text-[#0E1424] hover:bg-slate-50 border border-transparent transition-all flex items-center gap-2.5 group cursor-pointer">
              <span className="material-symbols-outlined text-lg">group</span>
              <span>Người dùng &amp; Phân quyền</span>
            </button>

            <button onClick={(e) => { try { (new Function('event', 'e', "switchAdminTab('audit')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} id="navTabAudit" className="w-full text-left px-3.5 py-2.5 text-xs font-semibold rounded-xl text-[#6E6E7A] hover:text-[#0E1424] hover:bg-slate-50 border border-transparent transition-all flex items-center gap-2.5 group cursor-pointer">
              <span className="material-symbols-outlined text-lg">history</span>
              <span>Nhật ký kiểm toán</span>
            </button>
          </div>
        </div>

        {/* Group 3: BÁO CÁO & HẠ TẦNG */}
        <div>
          <div className="px-2.5 pb-1 text-[11px] font-bold uppercase tracking-wider text-[#6E6E7A] font-mono">
            Báo Cáo &amp; Hạ Tầng
          </div>
          <div className="space-y-1">
            <button onClick={(e) => { try { (new Function('event', 'e', "switchAdminTab('dashboard')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} id="navTabDashboard" className="w-full text-left px-3.5 py-2.5 text-xs font-semibold rounded-xl text-[#6E6E7A] hover:text-[#0E1424] hover:bg-slate-50 border border-transparent transition-all flex items-center gap-2.5 group cursor-pointer">
              <span className="material-symbols-outlined text-lg">analytics</span>
              <span>Báo cáo toàn sàn</span>
            </button>

            <button onClick={(e) => { try { (new Function('event', 'e', "switchAdminTab('services')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} id="navTabServices" className="w-full text-left px-3.5 py-2.5 text-xs font-semibold rounded-xl text-[#6E6E7A] hover:text-[#0E1424] hover:bg-slate-50 border border-transparent transition-all flex items-center justify-between group cursor-pointer">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-lg">dns</span>
                <span>Giám sát Microservices</span>
              </div>
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" title="Tất cả dịch vụ đang chạy ổn định"></span>
            </button>
          </div>
        </div>

      </nav>

      {/* 3. Sidebar Footer (matching instructor-studio.html) */}
      <div className="p-3 border-t border-[#ECECF1] bg-white flex items-center justify-between text-xs">
        <a href="index.html" className="flex items-center gap-1.5 text-xs sm:text-sm text-[#6E6E7A] hover:text-[#E5382E] transition-colors py-1 px-2 rounded-lg hover:bg-slate-50" title="Trở về cổng chính">
          <span className="material-symbols-outlined text-base">arrow_back</span>
          <span className="font-medium">Về trang chủ</span>
        </a>
        <span className="text-[11px] text-[#A6A6B0] font-mono">v2.4 Console</span>
      </div>
    </aside>

    {/* ================= MAIN VIEWPORT AREA ================= */}
    <div className="flex-1 flex flex-col min-w-0">

      {/* ================= PAGE CONTEXT BAR ================= */}
      <div className="bg-white px-4 sm:px-6 lg:px-8 pt-3.5 pb-1 sm:pt-4 sm:pb-1.5 flex items-center justify-between gap-4">
        <div>
          <h1 id="pageTitle" className="text-lg sm:text-xl font-bold text-[#0E1424] tracking-tight">
            Bảng Điều Khiển Quản Trị Hệ Thống
          </h1>
          <p id="pageDescription" className="text-xs sm:text-sm text-[#6E6E7A] mt-0.5">
            Tổng quan tình trạng vận hành toàn sàn, các nhiệm vụ phê duyệt cần xử lý và cảnh báo hạ tầng quan trọng.
          </p>
        </div>

        <div className="hidden sm:flex items-center gap-2.5">
          <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-200 flex items-center gap-1.5 font-mono">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Cụm: PROD-VN01
          </span>
          <button onClick={(e) => { try { (new Function('event', 'e', "switchAdminTab('home')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-xs font-semibold text-[#6E6E7A] hover:text-[#E5382E] flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#ECECF1] hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer" title="Về Trang chủ Dashboard">
            <span className="material-symbols-outlined text-sm">dashboard</span>
            <span className="hidden md:inline">Dashboard</span>
          </button>
        </div>
      </div>

      {/* ================= MAIN CONTENT PANE CONTAINER (Vùng duy nhất cuộn nội dung) ================= */}
      <main className="flex-1 px-4 sm:px-6 lg:px-8 pt-3 sm:pt-4 pb-8 space-y-4 sm:space-y-5 overflow-y-auto custom-scrollbar h-full">

        {/* ================= PANE 0: TRANG CHỦ DASHBOARD ================= */}
        <section id="paneHome" className="space-y-5 sm:space-y-6">

          {/* 1. Top 4 Core KPI Cards (Clickable with direct tab navigation) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            
            {/* Card 1: Chờ Duyệt Mới */}
            <div onClick={(e) => { try { (new Function('event', 'e', "switchAdminTab('approvalNew')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="group bg-white rounded-2xl border border-[#ECECF1] p-5 shadow-xs hover:border-[#E5382E] hover:shadow-md transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-[#FDECEB] text-[#E5382E] flex items-center justify-center">
                  <span className="material-symbols-outlined text-xl">fact_check</span>
                </div>
                <span className="px-2 py-0.5 text-[11px] font-mono font-bold rounded-md bg-[#FDECEB] text-[#E5382E] border border-[#FBD8D6]">
                  ƯU TIÊN 24H
                </span>
              </div>
              <div className="mt-4">
                <div className="text-xs uppercase tracking-wider text-[#6E6E7A] font-semibold">Chờ Duyệt Mới</div>
                <div className="text-3xl font-extrabold font-mono text-[#E5382E] mt-1" id="homeStatPendingNew">02</div>
                <p className="text-xs text-[#6E6E7A] mt-1">Khóa học mới nộp thẩm định lần đầu</p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-[#E5382E] group-hover:translate-x-0.5 transition-transform">
                <span>Duyệt khóa học ngay</span>
                <span className="material-symbols-outlined text-base">arrow_forward</span>
              </div>
            </div>

            {/* Card 2: Chờ Cập Nhật */}
            <div onClick={(e) => { try { (new Function('event', 'e', "switchAdminTab('approvalUpdate')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="group bg-white rounded-2xl border border-[#ECECF1] p-5 shadow-xs hover:border-amber-400 hover:shadow-md transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <span className="material-symbols-outlined text-xl">difference</span>
                </div>
                <span className="px-2 py-0.5 text-[11px] font-mono font-bold rounded-md bg-amber-50 text-amber-700 border border-amber-200">
                  SHADOW DRAFT
                </span>
              </div>
              <div className="mt-4">
                <div className="text-xs uppercase tracking-wider text-[#6E6E7A] font-semibold">Chờ Cập Nhật</div>
                <div className="text-3xl font-extrabold font-mono text-amber-600 mt-1" id="homeStatPendingUpdate">02</div>
                <p className="text-xs text-[#6E6E7A] mt-1">Bản nháp sửa đổi song song v1.3</p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-amber-700 group-hover:translate-x-0.5 transition-transform">
                <span>Đối soát bản cập nhật</span>
                <span className="material-symbols-outlined text-base">arrow_forward</span>
              </div>
            </div>

            {/* Card 3: Dịch Vụ Sống */}
            <div onClick={(e) => { try { (new Function('event', 'e', "switchAdminTab('services')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="group bg-white rounded-2xl border border-[#ECECF1] p-5 shadow-xs hover:border-emerald-400 hover:shadow-md transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <span className="material-symbols-outlined text-xl">dns</span>
                </div>
                <span className="px-2 py-0.5 text-[11px] font-mono font-bold rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  100% HEALTHY
                </span>
              </div>
              <div className="mt-4">
                <div className="text-xs uppercase tracking-wider text-[#6E6E7A] font-semibold">Dịch Vụ Sống</div>
                <div className="text-3xl font-extrabold font-mono text-emerald-600 mt-1" id="homeStatHealthyServices">6 / 6</div>
                <p className="text-xs text-[#6E6E7A] mt-1">P99 Latency &lt; 45ms • Zero Downtime</p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-emerald-700 group-hover:translate-x-0.5 transition-transform">
                <span>Giám sát 6 Microservices</span>
                <span className="material-symbols-outlined text-base">arrow_forward</span>
              </div>
            </div>

            {/* Card 4: Học Viên Online */}
            <div onClick={(e) => { try { (new Function('event', 'e', "switchAdminTab('users')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="group bg-white rounded-2xl border border-[#ECECF1] p-5 shadow-xs hover:border-blue-400 hover:shadow-md transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <span className="material-symbols-outlined text-xl">group</span>
                </div>
                <span className="px-2 py-0.5 text-[11px] font-mono font-bold rounded-md bg-blue-50 text-blue-700 border border-blue-200">
                  REALTIME
                </span>
              </div>
              <div className="mt-4">
                <div className="text-xs uppercase tracking-wider text-[#6E6E7A] font-semibold">Học Viên Online</div>
                <div className="text-3xl font-extrabold font-mono text-[#0E1424] mt-1" id="homeStatOnlineUsers">1,842</div>
                <p className="text-xs text-[#6E6E7A] mt-1">+14.2% so với hôm qua • 418 đang thi Quiz</p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-blue-700 group-hover:translate-x-0.5 transition-transform">
                <span>Quản trị tài khoản &amp; quyền</span>
                <span className="material-symbols-outlined text-base">arrow_forward</span>
              </div>
            </div>

          </div>

          {/* 2. Biểu đồ Visual Analytics (Lưu lượng & Tỷ lệ phân bổ) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6">

            {/* Chart 1: Hoạt động học tập & Ghi danh 7 ngày (2 cols) */}
            <div className="lg:col-span-2 bg-white rounded-2xl border border-[#ECECF1] p-5 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-lg text-[#E5382E]">insights</span>
                    <h3 className="font-bold text-base text-[#0E1424]">Xu Hướng Hoạt Động Học Tập &amp; Ghi Danh (7 Ngày Qua)</h3>
                  </div>
                  <p className="text-xs text-[#6E6E7A] mt-0.5">Biểu đồ tổng hợp lượng người truy cập học bài giảng và số lượt ghi danh mới toàn hệ thống.</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-slate-50 border border-[#ECECF1] text-xs font-semibold text-[#0E1424] font-mono">
                    Đỉnh: 2,100 lượt
                  </span>
                  <button onClick={(e) => { try { (new Function('event', 'e', "switchAdminTab('dashboard')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-xs font-bold text-[#E5382E] hover:underline flex items-center gap-1 cursor-pointer">
                    Báo cáo chi tiết →
                  </button>
                </div>
              </div>
              <div className="h-64 sm:h-72 w-full relative">
                <canvas id="homeOverviewChart"></canvas>
              </div>
            </div>

            {/* Chart 2: Phân bổ trạng thái khóa học (1 col) */}
            <div className="bg-white rounded-2xl border border-[#ECECF1] p-5 shadow-xs space-y-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-lg text-indigo-600">pie_chart</span>
                    <h3 className="font-bold text-base text-[#0E1424]">Phân Bổ Khóa Học Toàn Sàn</h3>
                  </div>
                  <span className="text-xs font-mono font-bold text-[#6E6E7A]">23 Khóa</span>
                </div>
                <p className="text-xs text-[#6E6E7A] mt-0.5">Tỷ lệ theo trạng thái vòng đời xuất bản.</p>
                <div className="h-48 w-full relative mt-3 flex items-center justify-center">
                  <canvas id="homeDistributionChart"></canvas>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-xs font-mono">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                  <span className="text-slate-600 font-sans">Đang mở:</span>
                  <strong className="text-slate-900">18</strong>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#E5382E]"></span>
                  <span className="text-slate-600 font-sans">Chờ duyệt:</span>
                  <strong className="text-[#E5382E]">2</strong>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                  <span className="text-slate-600 font-sans">Cập nhật:</span>
                  <strong className="text-amber-700">2</strong>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                  <span className="text-slate-600 font-sans">Vi phạm:</span>
                  <strong className="text-rose-700">1</strong>
                </div>
              </div>
            </div>

          </div>

          {/* 3. Hàng Đợi Việc Gấp Cần Thẩm Định & Sức Khỏe Microservices */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6">

            {/* Cột trái: Hàng đợi việc cần xử lý gấp (2 cols) */}
            <div className="lg:col-span-2 bg-white rounded-2xl border border-[#ECECF1] p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-lg text-[#E5382E]">assignment_late</span>
                    <h3 className="font-bold text-base text-[#0E1424]">Hàng Đợi Cần Xử Lý Gấp (4 Nhiệm Vụ)</h3>
                  </div>
                  <p className="text-xs text-[#6E6E7A] mt-0.5">Các yêu cầu thẩm định nội dung và báo cáo vi phạm có mức ưu tiên cao.</p>
                </div>
                <button onClick={(e) => { try { (new Function('event', 'e', "switchAdminTab('approvalNew')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-xs font-bold text-[#E5382E] hover:underline flex items-center gap-1 cursor-pointer">
                  Xem tất cả hàng đợi →
                </button>
              </div>

              <div className="divide-y divide-slate-100">
                {/* Task 1 */}
                <div className="py-3 flex items-center justify-between gap-4 hover:bg-slate-50/70 p-2.5 rounded-xl transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[#FDECEB] text-[#E5382E] flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-lg">school</span>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-bold text-xs text-[#E5382E]">#CRS-8821</span>
                        <span className="badge badge-red font-mono text-[11px] font-bold px-1.5 py-0.2">DUYỆT MỚI</span>
                        <span className="text-xs text-slate-400">• TS. Nguyễn Nam</span>
                      </div>
                      <div className="text-sm font-bold text-[#0E1424] truncate mt-0.5">Thiết Kế Kiến Trúc Microservices Chịu Tải Cao</div>
                      <div className="text-xs text-[#6E6E7A] truncate">8 module • 42 bài học • 12 video 1080p • Gửi lúc 08:30</div>
                    </div>
                  </div>
                  <button onClick={(e) => { try { (new Function('event', 'e', "switchAdminTab('approvalNew')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-3 py-1.5 rounded-lg bg-[#E5382E] text-white font-bold text-xs shrink-0 hover:bg-[#CC2E25] cursor-pointer">
                    Thẩm định ngay
                  </button>
                </div>

                {/* Task 2 */}
                <div className="py-3 flex items-center justify-between gap-4 hover:bg-slate-50/70 p-2.5 rounded-xl transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-lg">difference</span>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-bold text-xs text-amber-700">#CRS-7719</span>
                        <span className="badge badge-amber font-mono text-[11px] font-bold px-1.5 py-0.2">BẢN CẬP NHẬT</span>
                        <span className="text-xs text-slate-400">• KS. Lê Minh Đức</span>
                      </div>
                      <div className="text-sm font-bold text-[#0E1424] truncate mt-0.5">Cloud-Native DevOps &amp; CI/CD Pipeline với Docker</div>
                      <div className="text-xs text-[#6E6E7A] truncate">Bản nháp song song v1.3 • Thay thế 3 video và đính kèm tài liệu YAML</div>
                    </div>
                  </div>
                  <button onClick={(e) => { try { (new Function('event', 'e', "switchAdminTab('approvalUpdate')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-3 py-1.5 rounded-lg bg-amber-600 text-white font-bold text-xs shrink-0 hover:bg-amber-700 cursor-pointer">
                    Đối soát Diff
                  </button>
                </div>

                {/* Task 3 */}
                <div className="py-3 flex items-center justify-between gap-4 hover:bg-slate-50/70 p-2.5 rounded-xl transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-lg">gavel</span>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-bold text-xs text-rose-700">#CRS-6520</span>
                        <span className="badge badge-red font-mono text-[11px] font-bold px-1.5 py-0.2">KHIẾU NẠI BẢN QUYỀN</span>
                        <span className="text-xs text-slate-400">• 3 Báo cáo</span>
                      </div>
                      <div className="text-sm font-bold text-[#0E1424] truncate mt-0.5">Khóa Học UI/UX Figma Design System Chuyên Sâu</div>
                      <div className="text-xs text-[#6E6E7A] truncate">Khiếu nại bản quyền assets trong bài học 3.2 • Cần xác minh gấp</div>
                    </div>
                  </div>
                  <button onClick={(e) => { try { (new Function('event', 'e', "switchAdminTab('violations')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold text-xs shrink-0 hover:bg-rose-700 cursor-pointer">
                    Xử lý vi phạm
                  </button>
                </div>
              </div>
            </div>

            {/* Cột phải: Trạng thái 6 Microservices tóm tắt (1 col) */}
            <div className="bg-white rounded-2xl border border-[#ECECF1] p-5 shadow-xs space-y-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-lg text-emerald-600">health_and_safety</span>
                    <h3 className="font-bold text-base text-[#0E1424]">Sức Khỏe Microservices</h3>
                  </div>
                  <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[11px] font-mono font-bold border border-emerald-200">
                    6 UP
                  </span>
                </div>
                <p className="text-xs text-[#6E6E7A] mt-0.5">Trạng thái phản hồi thực tế từ Actuator</p>

                <div className="space-y-2 mt-3 text-xs font-mono">
                  <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      <span className="font-sans font-semibold text-slate-800">Auth Service</span>
                    </div>
                    <span className="text-emerald-700 font-bold">28ms</span>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      <span className="font-sans font-semibold text-slate-800">Course Service</span>
                    </div>
                    <span className="text-emerald-700 font-bold">45ms</span>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      <span className="font-sans font-semibold text-slate-800">Media Service</span>
                    </div>
                    <span className="text-emerald-700 font-bold">62ms</span>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      <span className="font-sans font-semibold text-slate-800">Quiz Service</span>
                    </div>
                    <span className="text-emerald-700 font-bold">34ms</span>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      <span className="font-sans font-semibold text-slate-800">Notification Service</span>
                    </div>
                    <span className="text-emerald-700 font-bold">18ms</span>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      <span className="font-sans font-semibold text-slate-800">Analytics Service</span>
                    </div>
                    <span className="text-emerald-700 font-bold">55ms</span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100">
                <button onClick={(e) => { try { (new Function('event', 'e', "switchAdminTab('services')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="w-full tactile-btn py-2 px-3 rounded-xl border border-[#ECECF1] bg-white hover:bg-slate-50 text-xs font-semibold text-[#0E1424] flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-2xs">
                  <span className="material-symbols-outlined text-sm text-emerald-600">monitor_heart</span>
                  <span>Mở Trung Tâm Viễn Trắc Hạ Tầng →</span>
                </button>
              </div>
            </div>

          </div>

        </section>

        {/* ================= PANE 1: DUYỆT KHÓA HỌC MỚI ================= */}
        <section id="paneApprovalNew" className="hidden space-y-5">
          <div className="bg-white rounded-2xl border border-[#ECECF1] p-4 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xs">
            <div className="flex items-center gap-2 flex-wrap w-full md:w-auto">
              <span className="text-sm font-bold text-[#17171C] mr-1">Chủ đề:</span>
              <button onClick={(e) => { try { (new Function('event', 'e', "setApprovalNewCategory('ALL', this)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="approval-new-filter-btn px-3.5 py-2 rounded-xl bg-[#FDECEB] text-[#E5382E] font-bold text-sm border border-[#FBD8D6] transition-all cursor-pointer shadow-2xs">
                Tất cả (<span id="countApprovalNewAll">6</span>)
              </button>
              <button onClick={(e) => { try { (new Function('event', 'e', "setApprovalNewCategory('DevOps', this)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="approval-new-filter-btn px-3.5 py-2 rounded-xl bg-white text-[#6E6E7A] hover:text-[#17171C] font-semibold text-sm border border-[#ECECF1] transition-all cursor-pointer shadow-2xs">
                DevOps &amp; Cloud (2)
              </button>
              <button onClick={(e) => { try { (new Function('event', 'e', "setApprovalNewCategory('Backend', this)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="approval-new-filter-btn px-3.5 py-2 rounded-xl bg-white text-[#6E6E7A] hover:text-[#17171C] font-semibold text-sm border border-[#ECECF1] transition-all cursor-pointer shadow-2xs">
                Backend Architecture (3)
              </button>
              <button onClick={(e) => { try { (new Function('event', 'e', "setApprovalNewCategory('Di Động', this)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="approval-new-filter-btn px-3.5 py-2 rounded-xl bg-white text-[#6E6E7A] hover:text-[#17171C] font-semibold text-sm border border-[#ECECF1] transition-all cursor-pointer shadow-2xs">
                Di Động &amp; iOS (1)
              </button>
            </div>

            {/* Search input (Enlarged) */}
            <div className="relative w-full sm:w-80">
              <span className="material-symbols-outlined absolute left-3 top-2.5 text-[#6E6E7A] text-lg pointer-events-none">search</span>
              <input type="text" id="approvalNewSearchInput" onInput={(e) => { try { (new Function('event', 'e', "handleApprovalNewSearch(this.value)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} onKeydown={(e) => { try { (new Function('event', 'e', "if(event.key==='Enter') searchApprovalNew()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} placeholder="Tìm tên khóa học, giảng viên..." className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-[#ECECF1] text-sm bg-white focus:bg-white focus:border-[#E5382E] focus:outline-none transition-all shadow-2xs" />
              <button onClick={(e) => { try { (new Function('event', 'e', "clearApprovalNewSearch()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} id="approvalNewClearBtn" className="hidden absolute right-3 top-3 text-slate-400 hover:text-slate-600">
                <span className="material-symbols-outlined text-base">close</span>
              </button>
            </div>
          </div>

          {/* Pending New Course Items Container */}
          <div className="space-y-4" id="approvalNewContainer">

            {/* Item 1 */}
            <div className="approval-new-item bg-white rounded-2xl border border-[#ECECF1] shadow-xs p-5 hover:border-[#E5382E]/30 transition-all" data-title="Xây Dựng Distributed Tracing & Observability với OpenTelemetry và Grafana Mimir" data-instructor="ThS. Phạm Tuấn Anh" data-category="DevOps">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="badge badge-green font-mono">
                      <span className="material-symbols-outlined text-xs">add_circle</span>
                      KHÓA HỌC MỚI NỘP
                    </span>
                    <span className="badge badge-navy">Chờ thẩm định xuất bản</span>
                    <span className="text-xs text-[#6E6E7A] font-mono">Gửi lúc: 09:15 hôm nay</span>
                  </div>
                  <h3 className="text-base font-bold text-[#0E1424] hover:text-[#E5382E] transition-colors cursor-pointer">
                    Xây Dựng Distributed Tracing &amp; Observability với OpenTelemetry và Grafana Mimir
                  </h3>
                  <p className="text-xs text-[#6E6E7A] line-clamp-2">
                    Giáo trình gồm 6 Module, 28 bài học VOD đã chuyển mã video thành công, kèm ngân hàng 40 câu hỏi trắc nghiệm kiểm tra và tiêu chí qua môn 80%.
                  </p>
                  <div className="flex items-center gap-4 text-xs text-[#3F3F49] pt-1">
                    <div className="flex items-center gap-1.5">
                      <div className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px] font-bold">PT</div>
                      <span className="font-semibold">ThS. Phạm Tuấn Anh</span>
                    </div>
                    <span>•</span>
                    <span className="font-mono text-[#6E6E7A]">28 bài học • Danh mục: DevOps &amp; Cloud Native</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-[#ECECF1]">
                  <button onClick={(e) => { try { (new Function('event', 'e', "openCurriculumPreview('Xây Dựng Distributed Tracing & Observability với OpenTelemetry')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-3 py-2 rounded-lg border border-[#ECECF1] bg-[#F7F7F9] hover:bg-slate-200 text-[#17171C] font-semibold text-xs flex items-center gap-1 cursor-pointer">
                    <span className="material-symbols-outlined text-sm text-blue-600">menu_book</span>
                    <span>Xem Thử Đề Cương</span>
                  </button>
                  <button onClick={(e) => { try { (new Function('event', 'e', "openRejectModal('OpenTelemetry & Grafana Mimir')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-3 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-[#E5382E] font-bold text-xs flex items-center gap-1 cursor-pointer">
                    <span className="material-symbols-outlined text-sm">cancel</span>
                    <span>Từ Chối</span>
                  </button>
                  <button onClick={(e) => { try { (new Function('event', 'e', "approveCourse('OpenTelemetry & Grafana Mimir')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-4 py-2 rounded-lg bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs shadow-xs flex items-center gap-1 cursor-pointer">
                    <span className="material-symbols-outlined text-sm">verified</span>
                    <span>Phê Duyệt Xuất Bản</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Item 2 */}
            <div className="approval-new-item bg-white rounded-2xl border border-[#ECECF1] shadow-xs p-5 hover:border-[#E5382E]/30 transition-all" data-title="Phát Triển Ứng Dụng Real-time Với WebSocket, STOMP và Spring Boot 3" data-instructor="Lê Hoàng Huy" data-category="Backend">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="badge badge-green font-mono">
                      <span className="material-symbols-outlined text-xs">add_circle</span>
                      KHÓA HỌC MỚI NỘP
                    </span>
                    <span className="badge badge-navy">Chờ thẩm định xuất bản</span>
                    <span className="text-xs text-[#6E6E7A] font-mono">Gửi lúc: 16:40 hôm qua</span>
                  </div>
                  <h3 className="text-base font-bold text-[#0E1424] hover:text-[#E5382E] transition-colors cursor-pointer">
                    Phát Triển Ứng Dụng Real-time Với WebSocket, STOMP và Spring Boot 3
                  </h3>
                  <p className="text-xs text-[#6E6E7A] line-clamp-2">
                    Khóa học thực chiến về giao thức Full-Duplex, bảo vệ kết nối qua JWT Token, xây dựng hệ thống chat trực tuyến phân tán và bảng tin thông báo đẩy.
                  </p>
                  <div className="flex items-center gap-4 text-xs text-[#3F3F49] pt-1">
                    <div className="flex items-center gap-1.5">
                      <div className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold">LH</div>
                      <span className="font-semibold">Lê Hoàng Huy</span>
                    </div>
                    <span>•</span>
                    <span className="font-mono text-[#6E6E7A]">16 bài học • Danh mục: Backend Architecture</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-[#ECECF1]">
                  <button onClick={(e) => { try { (new Function('event', 'e', "openCurriculumPreview('Phát Triển Ứng Dụng Real-time Với WebSocket & STOMP')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-3 py-2 rounded-lg border border-[#ECECF1] bg-[#F7F7F9] hover:bg-slate-200 text-[#17171C] font-semibold text-xs flex items-center gap-1 cursor-pointer">
                    <span className="material-symbols-outlined text-sm text-blue-600">menu_book</span>
                    <span>Xem Thử Đề Cương</span>
                  </button>
                  <button onClick={(e) => { try { (new Function('event', 'e', "openRejectModal('Real-time WebSocket & STOMP')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-3 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-[#E5382E] font-bold text-xs flex items-center gap-1 cursor-pointer">
                    <span className="material-symbols-outlined text-sm">cancel</span>
                    <span>Từ Chối</span>
                  </button>
                  <button onClick={(e) => { try { (new Function('event', 'e', "approveCourse('Real-time WebSocket & STOMP')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-4 py-2 rounded-lg bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs shadow-xs flex items-center gap-1 cursor-pointer">
                    <span className="material-symbols-outlined text-sm">verified</span>
                    <span>Phê Duyệt Xuất Bản</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Item 3 */}
            <div className="approval-new-item bg-white rounded-2xl border border-[#ECECF1] shadow-xs p-5 hover:border-[#E5382E]/30 transition-all" data-title="Lập Trình iOS Swift UI & Combine Nâng Cao Cho Ứng Dụng Tài Chính" data-instructor="Võ Minh Trí" data-category="Di Động">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="badge badge-green font-mono">
                      <span className="material-symbols-outlined text-xs">add_circle</span>
                      KHÓA HỌC MỚI NỘP
                    </span>
                    <span className="badge badge-navy">Chờ thẩm định xuất bản</span>
                    <span className="text-xs text-[#6E6E7A] font-mono">Gửi lúc: 14:10 hôm qua</span>
                  </div>
                  <h3 className="text-base font-bold text-[#0E1424] hover:text-[#E5382E] transition-colors cursor-pointer">
                    Lập Trình iOS Swift UI &amp; Combine Nâng Cao Cho Ứng Dụng Tài Chính
                  </h3>
                  <p className="text-xs text-[#6E6E7A] line-clamp-2">
                    Xây dựng ứng dụng Fintech an toàn với Swift 6, kiến trúc TCA (The Composable Architecture), mã hóa lưu trữ Keychain và Biometric Auth.
                  </p>
                  <div className="flex items-center gap-4 text-xs text-[#3F3F49] pt-1">
                    <div className="flex items-center gap-1.5">
                      <div className="w-5 h-5 rounded-full bg-purple-600 text-white flex items-center justify-center text-[10px] font-bold">VT</div>
                      <span className="font-semibold">Võ Minh Trí</span>
                    </div>
                    <span>•</span>
                    <span className="font-mono text-[#6E6E7A]">22 bài học • Danh mục: Lập Trình Di Động</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-[#ECECF1]">
                  <button onClick={(e) => { try { (new Function('event', 'e', "openCurriculumPreview('Lập Trình iOS Swift UI & Combine Nâng Cao')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-3 py-2 rounded-lg border border-[#ECECF1] bg-[#F7F7F9] hover:bg-slate-200 text-[#17171C] font-semibold text-xs flex items-center gap-1 cursor-pointer">
                    <span className="material-symbols-outlined text-sm text-blue-600">menu_book</span>
                    <span>Xem Thử Đề Cương</span>
                  </button>
                  <button onClick={(e) => { try { (new Function('event', 'e', "openRejectModal('Lập Trình iOS Swift UI & Combine')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-3 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-[#E5382E] font-bold text-xs flex items-center gap-1 cursor-pointer">
                    <span className="material-symbols-outlined text-sm">cancel</span>
                    <span>Từ Chối</span>
                  </button>
                  <button onClick={(e) => { try { (new Function('event', 'e', "approveCourse('Lập Trình iOS Swift UI & Combine')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-4 py-2 rounded-lg bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs shadow-xs flex items-center gap-1 cursor-pointer">
                    <span className="material-symbols-outlined text-sm">verified</span>
                    <span>Phê Duyệt Xuất Bản</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Item 4 */}
            <div className="approval-new-item bg-white rounded-2xl border border-[#ECECF1] shadow-xs p-5 hover:border-[#E5382E]/30 transition-all" data-title="Triển Khai Apache Kafka Event Streaming Quy Mô Hàng Triệu Sự Kiện" data-instructor="Đặng Thanh Phong" data-category="Backend">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="badge badge-green font-mono">
                      <span className="material-symbols-outlined text-xs">add_circle</span>
                      KHÓA HỌC MỚI NỘP
                    </span>
                    <span className="badge badge-navy">Chờ thẩm định xuất bản</span>
                    <span className="text-xs text-[#6E6E7A] font-mono">Gửi lúc: 10:30 ngày 20/09</span>
                  </div>
                  <h3 className="text-base font-bold text-[#0E1424] hover:text-[#E5382E] transition-colors cursor-pointer">
                    Triển Khai Apache Kafka Event Streaming Quy Mô Hàng Triệu Sự Kiện
                  </h3>
                  <p className="text-xs text-[#6E6E7A] line-clamp-2">
                    Kiến trúc phân vùng Topic Partitioning, xử lý Producer Idempotence, Consumer Rebalance Protocol và quản trị Schema Registry với Avro.
                  </p>
                  <div className="flex items-center gap-4 text-xs text-[#3F3F49] pt-1">
                    <div className="flex items-center gap-1.5">
                      <div className="w-5 h-5 rounded-full bg-amber-600 text-white flex items-center justify-center text-[10px] font-bold">DP</div>
                      <span className="font-semibold">Đặng Thanh Phong</span>
                    </div>
                    <span>•</span>
                    <span className="font-mono text-[#6E6E7A]">32 bài học • Danh mục: Kiến Trúc Phân Tán</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-[#ECECF1]">
                  <button onClick={(e) => { try { (new Function('event', 'e', "openCurriculumPreview('Triển Khai Apache Kafka Event Streaming')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-3 py-2 rounded-lg border border-[#ECECF1] bg-[#F7F7F9] hover:bg-slate-200 text-[#17171C] font-semibold text-xs flex items-center gap-1 cursor-pointer">
                    <span className="material-symbols-outlined text-sm text-blue-600">menu_book</span>
                    <span>Xem Thử Đề Cương</span>
                  </button>
                  <button onClick={(e) => { try { (new Function('event', 'e', "openRejectModal('Apache Kafka Event Streaming')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-3 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-[#E5382E] font-bold text-xs flex items-center gap-1 cursor-pointer">
                    <span className="material-symbols-outlined text-sm">cancel</span>
                    <span>Từ Chối</span>
                  </button>
                  <button onClick={(e) => { try { (new Function('event', 'e', "approveCourse('Apache Kafka Event Streaming')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-4 py-2 rounded-lg bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs shadow-xs flex items-center gap-1 cursor-pointer">
                    <span className="material-symbols-outlined text-sm">verified</span>
                    <span>Phê Duyệt Xuất Bản</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Item 5 */}
            <div className="approval-new-item bg-white rounded-2xl border border-[#ECECF1] shadow-xs p-5 hover:border-[#E5382E]/30 transition-all" data-title="Thiết Kế Custom Kubernetes Operator với Golang và Kubebuilder" data-instructor="Nguyễn Hoàng Yến" data-category="DevOps">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="badge badge-green font-mono">
                      <span className="material-symbols-outlined text-xs">add_circle</span>
                      KHÓA HỌC MỚI NỘP
                    </span>
                    <span className="badge badge-navy">Chờ thẩm định xuất bản</span>
                    <span className="text-xs text-[#6E6E7A] font-mono">Gửi lúc: 08:20 ngày 20/09</span>
                  </div>
                  <h3 className="text-base font-bold text-[#0E1424] hover:text-[#E5382E] transition-colors cursor-pointer">
                    Thiết Kế Custom Kubernetes Operator với Golang và Kubebuilder
                  </h3>
                  <p className="text-xs text-[#6E6E7A] line-clamp-2">
                    Tự động hóa vận hành cơ sở dữ liệu trên K8s, viết Custom Resource Definition (CRD), Reconcile Loop và Admission Webhooks.
                  </p>
                  <div className="flex items-center gap-4 text-xs text-[#3F3F49] pt-1">
                    <div className="flex items-center gap-1.5">
                      <div className="w-5 h-5 rounded-full bg-teal-600 text-white flex items-center justify-center text-[10px] font-bold">NY</div>
                      <span className="font-semibold">Nguyễn Hoàng Yến</span>
                    </div>
                    <span>•</span>
                    <span className="font-mono text-[#6E6E7A]">20 bài học • Danh mục: DevOps &amp; Cloud Native</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-[#ECECF1]">
                  <button onClick={(e) => { try { (new Function('event', 'e', "openCurriculumPreview('Thiết Kế Custom Kubernetes Operator')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-3 py-2 rounded-lg border border-[#ECECF1] bg-[#F7F7F9] hover:bg-slate-200 text-[#17171C] font-semibold text-xs flex items-center gap-1 cursor-pointer">
                    <span className="material-symbols-outlined text-sm text-blue-600">menu_book</span>
                    <span>Xem Thử Đề Cương</span>
                  </button>
                  <button onClick={(e) => { try { (new Function('event', 'e', "openRejectModal('Custom Kubernetes Operator')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-3 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-[#E5382E] font-bold text-xs flex items-center gap-1 cursor-pointer">
                    <span className="material-symbols-outlined text-sm">cancel</span>
                    <span>Từ Chối</span>
                  </button>
                  <button onClick={(e) => { try { (new Function('event', 'e', "approveCourse('Custom Kubernetes Operator')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-4 py-2 rounded-lg bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs shadow-xs flex items-center gap-1 cursor-pointer">
                    <span className="material-symbols-outlined text-sm">verified</span>
                    <span>Phê Duyệt Xuất Bản</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Item 6 */}
            <div className="approval-new-item bg-white rounded-2xl border border-[#ECECF1] shadow-xs p-5 hover:border-[#E5382E]/30 transition-all" data-title="Tối Ưu Hóa Truy Vấn Cơ Sở Dữ Liệu PostgreSQL & B-Tree Indexing" data-instructor="Bùi Quốc Đạt" data-category="Backend">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="badge badge-green font-mono">
                      <span className="material-symbols-outlined text-xs">add_circle</span>
                      KHÓA HỌC MỚI NỘP
                    </span>
                    <span className="badge badge-navy">Chờ thẩm định xuất bản</span>
                    <span className="text-xs text-[#6E6E7A] font-mono">Gửi lúc: 17:00 ngày 19/09</span>
                  </div>
                  <h3 className="text-base font-bold text-[#0E1424] hover:text-[#E5382E] transition-colors cursor-pointer">
                    Tối Ưu Hóa Truy Vấn Cơ Sở Dữ Liệu PostgreSQL &amp; B-Tree Indexing
                  </h3>
                  <p className="text-xs text-[#6E6E7A] line-clamp-2">
                    Phân tích EXPLAIN ANALYZE, xử lý Locking &amp; Deadlocks, phân vùng bảng Table Partitioning và cấu hình PgBouncer connection pool.
                  </p>
                  <div className="flex items-center gap-4 text-xs text-[#3F3F49] pt-1">
                    <div className="flex items-center gap-1.5">
                      <div className="w-5 h-5 rounded-full bg-slate-700 text-white flex items-center justify-center text-[10px] font-bold">BĐ</div>
                      <span className="font-semibold">Bùi Quốc Đạt</span>
                    </div>
                    <span>•</span>
                    <span className="font-mono text-[#6E6E7A]">24 bài học • Danh mục: Cơ Sở Dữ Liệu</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-[#ECECF1]">
                  <button onClick={(e) => { try { (new Function('event', 'e', "openCurriculumPreview('Tối Ưu Hóa Truy Vấn Cơ Sở Dữ Liệu PostgreSQL')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-3 py-2 rounded-lg border border-[#ECECF1] bg-[#F7F7F9] hover:bg-slate-200 text-[#17171C] font-semibold text-xs flex items-center gap-1 cursor-pointer">
                    <span className="material-symbols-outlined text-sm text-blue-600">menu_book</span>
                    <span>Xem Thử Đề Cương</span>
                  </button>
                  <button onClick={(e) => { try { (new Function('event', 'e', "openRejectModal('PostgreSQL & B-Tree Indexing')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-3 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-[#E5382E] font-bold text-xs flex items-center gap-1 cursor-pointer">
                    <span className="material-symbols-outlined text-sm">cancel</span>
                    <span>Từ Chối</span>
                  </button>
                  <button onClick={(e) => { try { (new Function('event', 'e', "approveCourse('PostgreSQL & B-Tree Indexing')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-4 py-2 rounded-lg bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs shadow-xs flex items-center gap-1 cursor-pointer">
                    <span className="material-symbols-outlined text-sm">verified</span>
                    <span>Phê Duyệt Xuất Bản</span>
                  </button>
                </div>
              </div>
            </div>

          </div>

          {/* Pagination Bar for Pane 1 */}
          <div id="approvalNewPagination" className="bg-white rounded-xl border border-[#ECECF1] p-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="text-[#6E6E7A]" id="approvalNewPaginationInfo">
              Đang tải danh sách...
            </div>
            <div className="flex items-center gap-1.5" id="approvalNewPaginationControls">
              {/* Dynamically populated buttons */}
            </div>
          </div>
        </section>

        {/* ================= PANE 2: DUYỆT BẢN CẬP NHẬT (SHADOW DRAFT) ================= */}
        <section id="paneApprovalUpdate" className="hidden space-y-5">
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
            <span className="material-symbols-outlined text-amber-700 text-xl shrink-0 mt-0.5">info</span>
            <div className="text-xs text-amber-900 leading-relaxed">
              <span className="font-bold">Cơ chế Bản Nháp Song Song:</span> Giảng viên chỉnh sửa khóa học đã xuất bản mà không gây gián đoạn việc học của học viên hiện tại. Sau khi Quản trị viên phê duyệt, các thay đổi mới được hợp nhất vào bản đang chạy.
            </div>
          </div>

          {/* Search & Filter bar for Shadow Drafts */}
          <div className="bg-white rounded-2xl border border-[#ECECF1] p-4 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xs">
            <div className="text-base font-bold text-[#0E1424]">
              Danh Sách Yêu Cầu Cập Nhật Đang Chờ Duyệt (<span id="countApprovalUpdateTotal">5</span>)
            </div>
            <div className="relative w-full sm:w-80">
              <span className="material-symbols-outlined absolute left-3 top-2.5 text-[#6E6E7A] text-lg pointer-events-none">search</span>
              <input type="text" id="approvalUpdateSearchInput" onInput={(e) => { try { (new Function('event', 'e', "handleApprovalUpdateSearch(this.value)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} onKeydown={(e) => { try { (new Function('event', 'e', "if(event.key==='Enter') searchApprovalUpdate()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} placeholder="Tìm theo tên khóa học, giảng viên..." className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-[#ECECF1] text-sm bg-white focus:bg-white focus:border-[#E5382E] focus:outline-none transition-all shadow-2xs" />
              <button onClick={(e) => { try { (new Function('event', 'e', "clearApprovalUpdateSearch()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} id="approvalUpdateClearBtn" className="hidden absolute right-3 top-3 text-slate-400 hover:text-slate-600">
                <span className="material-symbols-outlined text-base">close</span>
              </button>
            </div>
          </div>

          {/* Shadow Draft Items Container */}
          <div className="space-y-4" id="approvalUpdateContainer">
            {/* Shadow Draft Item 1 */}
            <div className="approval-update-item bg-white rounded-2xl border border-amber-200 shadow-xs p-5 hover:border-amber-400 transition-all" data-title="Thiết Kế Kiến Trúc Microservices Chịu Tải Cao" data-instructor="TS. Nguyễn Hoàng Nam">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="badge badge-amber font-mono">
                      <span className="material-symbols-outlined text-xs">difference</span>
                      BẢN SỬA ĐỔI ĐỀ XUẤT (v1.3)
                    </span>
                    <span className="badge badge-navy">Bản gốc đang chạy (v1.2)</span>
                    <span className="text-xs text-[#6E6E7A] font-mono">Yêu cầu gửi: 14:30 hôm nay</span>
                  </div>
                  <h3 className="text-base font-bold text-[#0E1424] hover:text-[#E5382E] transition-colors cursor-pointer">
                    Thiết Kế Kiến Trúc Microservices Chịu Tải Cao (High-Throughput Distributed Architecture)
                  </h3>
                  <p className="text-xs text-[#6E6E7A] line-clamp-2">
                    Bản nháp cập nhật Module 3: Thêm 2 bài giảng mới về Saga Choreography và Outbox Pattern kết hợp Apache Kafka. Bản phát hành hiện tại đang có 1,420 học viên học tập ổn định.
                  </p>
                  <div className="flex items-center gap-4 text-xs text-[#3F3F49] pt-1">
                    <div className="flex items-center gap-1.5">
                      <div className="w-5 h-5 rounded-full bg-[#E5382E] text-white flex items-center justify-center text-[10px] font-bold">HN</div>
                      <span className="font-semibold">TS. Nguyễn Hoàng Nam</span>
                    </div>
                    <span>•</span>
                    <span className="font-mono text-[#6E6E7A]">+2 bài học mới, +45 phút video</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-[#ECECF1]">
                  <button onClick={(e) => { try { (new Function('event', 'e', "openDiffModal()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-3 py-2 rounded-lg border border-[#ECECF1] bg-[#F7F7F9] hover:bg-slate-200 text-[#17171C] font-semibold text-xs flex items-center gap-1 cursor-pointer">
                    <span className="material-symbols-outlined text-sm text-blue-600">compare</span>
                    <span>Xem So Sánh (Diff)</span>
                  </button>
                  <button onClick={(e) => { try { (new Function('event', 'e', "openRejectModal('Bản cập nhật v1.3 - Microservices')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-3 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-[#E5382E] font-bold text-xs flex items-center gap-1 cursor-pointer">
                    <span className="material-symbols-outlined text-sm">cancel</span>
                    <span>Từ Chối Cập Nhật</span>
                  </button>
                  <button onClick={(e) => { try { (new Function('event', 'e', "approveCourse('Thiết Kế Kiến Trúc Microservices v1.3')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-4 py-2 rounded-lg bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs shadow-xs flex items-center gap-1 cursor-pointer">
                    <span className="material-symbols-outlined text-sm">verified</span>
                    <span>Duyệt &amp; Hợp Nhất</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Shadow Draft Item 2 */}
            <div className="approval-update-item bg-white rounded-2xl border border-amber-200 shadow-xs p-5 hover:border-amber-400 transition-all" data-title="Lập Trình Flutter Đa Nền Tảng Chuyên Nghiệp từ Zero đến Production" data-instructor="Trần Minh Quân">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="badge badge-amber font-mono">
                      <span className="material-symbols-outlined text-xs">difference</span>
                      BẢN SỬA ĐỔI ĐỀ XUẤT (v2.1)
                    </span>
                    <span className="badge badge-navy">Bản gốc đang chạy (v2.0)</span>
                    <span className="text-xs text-[#6E6E7A] font-mono">Yêu cầu gửi: 11:20 sáng nay</span>
                  </div>
                  <h3 className="text-base font-bold text-[#0E1424] hover:text-[#E5382E] transition-colors cursor-pointer">
                    Lập Trình Flutter Đa Nền Tảng Chuyên Nghiệp từ Zero đến Production
                  </h3>
                  <p className="text-xs text-[#6E6E7A] line-clamp-2">
                    Cập nhật lại toàn bộ video bài giảng Module 5 theo phiên bản Flutter 3.24 mới nhất, thay thế thư viện quản lý trạng thái Provider bằng Bloc/Cubit.
                  </p>
                  <div className="flex items-center gap-4 text-xs text-[#3F3F49] pt-1">
                    <div className="flex items-center gap-1.5">
                      <div className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[10px] font-bold">TM</div>
                      <span className="font-semibold">Trần Minh Quân</span>
                    </div>
                    <span>•</span>
                    <span className="font-mono text-[#6E6E7A]">Thay thế 4 bài giảng, cập nhật tài liệu PDF</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-[#ECECF1]">
                  <button onClick={(e) => { try { (new Function('event', 'e', "openDiffModal()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-3 py-2 rounded-lg border border-[#ECECF1] bg-[#F7F7F9] hover:bg-slate-200 text-[#17171C] font-semibold text-xs flex items-center gap-1 cursor-pointer">
                    <span className="material-symbols-outlined text-sm text-blue-600">compare</span>
                    <span>Xem So Sánh (Diff)</span>
                  </button>
                  <button onClick={(e) => { try { (new Function('event', 'e', "openRejectModal('Bản cập nhật v2.1 - Flutter')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-3 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-[#E5382E] font-bold text-xs flex items-center gap-1 cursor-pointer">
                    <span className="material-symbols-outlined text-sm">cancel</span>
                    <span>Từ Chối Cập Nhật</span>
                  </button>
                  <button onClick={(e) => { try { (new Function('event', 'e', "approveCourse('Lập Trình Flutter v2.1')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-4 py-2 rounded-lg bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs shadow-xs flex items-center gap-1 cursor-pointer">
                    <span className="material-symbols-outlined text-sm">verified</span>
                    <span>Duyệt &amp; Hợp Nhất</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Shadow Draft Item 3 */}
            <div className="approval-update-item bg-white rounded-2xl border border-amber-200 shadow-xs p-5 hover:border-amber-400 transition-all" data-title="Kiến Trúc Clean Architecture trong Dự Án Lớn" data-instructor="Đỗ Tuấn Kiệt">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="badge badge-amber font-mono">
                      <span className="material-symbols-outlined text-xs">difference</span>
                      BẢN SỬA ĐỔI ĐỀ XUẤT (v1.1)
                    </span>
                    <span className="badge badge-navy">Bản gốc đang chạy (v1.0)</span>
                    <span className="text-xs text-[#6E6E7A] font-mono">Yêu cầu gửi: 16:15 hôm qua</span>
                  </div>
                  <h3 className="text-base font-bold text-[#0E1424] hover:text-[#E5382E] transition-colors cursor-pointer">
                    Kiến Trúc Clean Architecture trong Dự Án Lớn với Spring Boot &amp; NestJS
                  </h3>
                  <p className="text-xs text-[#6E6E7A] line-clamp-2">
                    Bổ sung Module kiểm thử tự động Test-Driven Development (TDD) và cấu hình Dependency Inversion Principle cho Core Domain Entities.
                  </p>
                  <div className="flex items-center gap-4 text-xs text-[#3F3F49] pt-1">
                    <div className="flex items-center gap-1.5">
                      <div className="w-5 h-5 rounded-full bg-slate-800 text-white flex items-center justify-center text-[10px] font-bold">ĐK</div>
                      <span className="font-semibold">Đỗ Tuấn Kiệt</span>
                    </div>
                    <span>•</span>
                    <span className="font-mono text-[#6E6E7A]">+3 bài học mới, +1 bộ mã nguồn thực hành</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-[#ECECF1]">
                  <button onClick={(e) => { try { (new Function('event', 'e', "openDiffModal()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-3 py-2 rounded-lg border border-[#ECECF1] bg-[#F7F7F9] hover:bg-slate-200 text-[#17171C] font-semibold text-xs flex items-center gap-1 cursor-pointer">
                    <span className="material-symbols-outlined text-sm text-blue-600">compare</span>
                    <span>Xem So Sánh (Diff)</span>
                  </button>
                  <button onClick={(e) => { try { (new Function('event', 'e', "openRejectModal('Bản cập nhật v1.1 - Clean Architecture')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-3 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-[#E5382E] font-bold text-xs flex items-center gap-1 cursor-pointer">
                    <span className="material-symbols-outlined text-sm">cancel</span>
                    <span>Từ Chối Cập Nhật</span>
                  </button>
                  <button onClick={(e) => { try { (new Function('event', 'e', "approveCourse('Clean Architecture v1.1')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-4 py-2 rounded-lg bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs shadow-xs flex items-center gap-1 cursor-pointer">
                    <span className="material-symbols-outlined text-sm">verified</span>
                    <span>Duyệt &amp; Hợp Nhất</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Shadow Draft Item 4 */}
            <div className="approval-update-item bg-white rounded-2xl border border-amber-200 shadow-xs p-5 hover:border-amber-400 transition-all" data-title="Chinh Phục Docker & Kubernetes Từ Cơ Bản Đến Nâng Cao" data-instructor="Nguyễn Hoàng Yến">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="badge badge-amber font-mono">
                      <span className="material-symbols-outlined text-xs">difference</span>
                      BẢN SỬA ĐỔI ĐỀ XUẤT (v3.0)
                    </span>
                    <span className="badge badge-navy">Bản gốc đang chạy (v2.5)</span>
                    <span className="text-xs text-[#6E6E7A] font-mono">Yêu cầu gửi: 09:00 ngày 21/09</span>
                  </div>
                  <h3 className="text-base font-bold text-[#0E1424] hover:text-[#E5382E] transition-colors cursor-pointer">
                    Chinh Phục Docker &amp; Kubernetes Từ Cơ Bản Đến Nâng Cao
                  </h3>
                  <p className="text-xs text-[#6E6E7A] line-clamp-2">
                    Cập nhật nội dung theo Kubernetes 1.30, tích hợp Gateway API mới thay thế Ingress Controller truyền thống và bài lab Helm Chart v3.
                  </p>
                  <div className="flex items-center gap-4 text-xs text-[#3F3F49] pt-1">
                    <div className="flex items-center gap-1.5">
                      <div className="w-5 h-5 rounded-full bg-teal-600 text-white flex items-center justify-center text-[10px] font-bold">NY</div>
                      <span className="font-semibold">Nguyễn Hoàng Yến</span>
                    </div>
                    <span>•</span>
                    <span className="font-mono text-[#6E6E7A]">Thay thế 6 bài giảng, cập nhật 2 bài lab</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-[#ECECF1]">
                  <button onClick={(e) => { try { (new Function('event', 'e', "openDiffModal()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-3 py-2 rounded-lg border border-[#ECECF1] bg-[#F7F7F9] hover:bg-slate-200 text-[#17171C] font-semibold text-xs flex items-center gap-1 cursor-pointer">
                    <span className="material-symbols-outlined text-sm text-blue-600">compare</span>
                    <span>Xem So Sánh (Diff)</span>
                  </button>
                  <button onClick={(e) => { try { (new Function('event', 'e', "openRejectModal('Bản cập nhật v3.0 - Docker K8s')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-3 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-[#E5382E] font-bold text-xs flex items-center gap-1 cursor-pointer">
                    <span className="material-symbols-outlined text-sm">cancel</span>
                    <span>Từ Chối Cập Nhật</span>
                  </button>
                  <button onClick={(e) => { try { (new Function('event', 'e', "approveCourse('Docker & K8s v3.0')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-4 py-2 rounded-lg bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs shadow-xs flex items-center gap-1 cursor-pointer">
                    <span className="material-symbols-outlined text-sm">verified</span>
                    <span>Duyệt &amp; Hợp Nhất</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Shadow Draft Item 5 */}
            <div className="approval-update-item bg-white rounded-2xl border border-amber-200 shadow-xs p-5 hover:border-amber-400 transition-all" data-title="Quản Trị Bộ Đệm Redis Nâng Cao & Redis Sentinel HA" data-instructor="Lê Quốc Bảo">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="badge badge-amber font-mono">
                      <span className="material-symbols-outlined text-xs">difference</span>
                      BẢN SỬA ĐỔI ĐỀ XUẤT (v2.2)
                    </span>
                    <span className="badge badge-navy">Bản gốc đang chạy (v2.0)</span>
                    <span className="text-xs text-[#6E6E7A] font-mono">Yêu cầu gửi: 13:45 ngày 20/09</span>
                  </div>
                  <h3 className="text-base font-bold text-[#0E1424] hover:text-[#E5382E] transition-colors cursor-pointer">
                    Quản Trị Bộ Đệm Redis Nâng Cao &amp; Redis Sentinel HA
                  </h3>
                  <p className="text-xs text-[#6E6E7A] line-clamp-2">
                    Thêm phần xử lý Cache Penetration, Cache Breakdown bằng Bloom Filter và giải pháp phân vùng Redis Cluster đa Master.
                  </p>
                  <div className="flex items-center gap-4 text-xs text-[#3F3F49] pt-1">
                    <div className="flex items-center gap-1.5">
                      <div className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px] font-bold">QB</div>
                      <span className="font-semibold">Lê Quốc Bảo</span>
                    </div>
                    <span>•</span>
                    <span className="font-mono text-[#6E6E7A]">+2 bài học mới, +1 bài trắc nghiệm</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-[#ECECF1]">
                  <button onClick={(e) => { try { (new Function('event', 'e', "openDiffModal()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-3 py-2 rounded-lg border border-[#ECECF1] bg-[#F7F7F9] hover:bg-slate-200 text-[#17171C] font-semibold text-xs flex items-center gap-1 cursor-pointer">
                    <span className="material-symbols-outlined text-sm text-blue-600">compare</span>
                    <span>Xem So Sánh (Diff)</span>
                  </button>
                  <button onClick={(e) => { try { (new Function('event', 'e', "openRejectModal('Bản cập nhật v2.2 - Redis')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-3 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-[#E5382E] font-bold text-xs flex items-center gap-1 cursor-pointer">
                    <span className="material-symbols-outlined text-sm">cancel</span>
                    <span>Từ Chối Cập Nhật</span>
                  </button>
                  <button onClick={(e) => { try { (new Function('event', 'e', "approveCourse('Redis Nâng Cao v2.2')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-4 py-2 rounded-lg bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs shadow-xs flex items-center gap-1 cursor-pointer">
                    <span className="material-symbols-outlined text-sm">verified</span>
                    <span>Duyệt &amp; Hợp Nhất</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Pagination Bar for Pane 2 */}
          <div id="approvalUpdatePagination" className="bg-white rounded-xl border border-[#ECECF1] p-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="text-[#6E6E7A]" id="approvalUpdatePaginationInfo">
              Đang tải danh sách...
            </div>
            <div className="flex items-center gap-1.5" id="approvalUpdatePaginationControls">
              {/* Dynamically populated buttons */}
            </div>
          </div>
        </section>

        {/* ================= PANE 3: XỬ LÝ KHÓA HỌC VI PHẠM ================= */}
        <section id="paneViolations" className="hidden space-y-5">
          <div className="bg-white rounded-2xl border border-[#ECECF1] p-4 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-bold text-[#17171C]">Danh Sách Giám Sát:</span>
              <span className="badge badge-red font-mono text-[11px] font-bold px-2 py-0.5">1 Báo Cáo Vi Phạm</span>
              <span className="text-xs text-[#6E6E7A] hidden sm:inline">• 6 khóa đang phát hành theo dõi</span>
            </div>
            <div className="flex items-center gap-2 flex-wrap w-full md:w-auto">
              <div className="relative w-full sm:w-72 lg:w-80">
                <span className="material-symbols-outlined absolute left-3 top-2.5 text-[#6E6E7A] text-lg pointer-events-none">search</span>
                <input type="text" id="violationSearchInput" onInput={(e) => { try { (new Function('event', 'e', "handleViolationSearch(this.value)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} onKeydown={(e) => { try { (new Function('event', 'e', "if(event.key==='Enter') searchViolationTable()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} placeholder="Tìm theo tên khóa học, giảng viên..." className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-[#ECECF1] text-sm bg-white focus:outline-none focus:border-[#E5382E] transition-all shadow-2xs" />
                <button onClick={(e) => { try { (new Function('event', 'e', "clearViolationSearch()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} id="violationClearBtn" className="hidden absolute right-3 top-3 text-slate-400 hover:text-slate-600">
                  <span className="material-symbols-outlined text-base">close</span>
                </button>
              </div>
              <select id="violationStatusFilter" onChange={(e) => { try { (new Function('event', 'e', "searchViolationTable()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-3.5 py-2.5 rounded-xl border border-[#ECECF1] text-sm bg-white focus:outline-none focus:border-[#E5382E] font-medium shadow-2xs">
                <option value="ALL">Tất cả trạng thái</option>
                <option value="PUBLISHED">Đang phát hành</option>
                <option value="REPORTED">Có báo cáo vi phạm</option>
                <option value="HIDDEN">Đã tạm ẩn</option>
              </select>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#ECECF1] overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm" id="violationTable">
                <thead className="bg-[#F8FAFC] border-b border-[#ECECF1] text-[#6E6E7A] uppercase tracking-wider font-mono text-xs">
                  <tr>
                    <th className="py-3 px-4">Khóa Học &amp; Giảng Viên</th>
                    <th className="py-3 px-4">Trạng Thái</th>
                    <th className="py-3 px-4">Báo Cáo Vi Phạm</th>
                    <th className="py-3 px-4">Học Viên Đã Đăng Ký</th>
                    <th className="py-3 px-4">Ngày Xuất Bản</th>
                    <th className="py-3 px-4 text-right">Hành Động Quản Trị</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECECF1] text-[#17171C]" id="violationTableBody">
                  {/* Row 1: Có cảnh báo vi phạm */}
                  <tr id="violationRow-1" className="bg-rose-50/30 violation-row" data-status="REPORTED">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-[#0E1424] course-title">Fullstack Web React &amp; Node.js Toàn Diện</div>
                      <div className="text-[11px] text-[#6E6E7A]">Giảng viên: Nguyễn Văn A • Danh mục: Frontend</div>
                    </td>
                    <td className="py-3.5 px-4 status-col">
                      <span className="badge badge-green">ĐANG PHÁT HÀNH</span>
                    </td>
                    <td className="py-3.5 px-4 report-col">
                      <span className="badge badge-red font-mono">
                        <span className="material-symbols-outlined text-xs">report</span>
                        3 báo cáo bản quyền
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold">824 học viên</td>
                    <td className="py-3.5 px-4 font-mono text-[#6E6E7A]">2026-06-15</td>
                    <td className="py-3.5 px-4 text-right action-col">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={(e) => { try { (new Function('event', 'e', "openViolationModal('Fullstack Web React & Node.js', 'violationRow-1')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-2.5 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-[#E5382E] font-bold text-xs hover:bg-rose-100 flex items-center gap-1 cursor-pointer">
                          <span className="material-symbols-outlined text-sm">block</span>
                          <span>Tạm Ẩn Khóa</span>
                        </button>
                      </div>
                    </td>
                  </tr>

                  {/* Row 2: Khóa học bình thường */}
                  <tr id="violationRow-2" className="violation-row" data-status="PUBLISHED">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-[#0E1424] course-title">Kiến Trúc Clean Architecture trong Dự Án Lớn</div>
                      <div className="text-[11px] text-[#6E6E7A]">Giảng viên: Đỗ Tuấn Kiệt • Danh mục: Kiến trúc phần mềm</div>
                    </td>
                    <td className="py-3.5 px-4 status-col">
                      <span className="badge badge-green">ĐANG PHÁT HÀNH</span>
                    </td>
                    <td className="py-3.5 px-4 report-col">
                      <span className="text-[#6E6E7A] font-mono">0 báo cáo</span>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold">1,210 học viên</td>
                    <td className="py-3.5 px-4 font-mono text-[#6E6E7A]">2026-05-10</td>
                    <td className="py-3.5 px-4 text-right action-col">
                      <button onClick={(e) => { try { (new Function('event', 'e', "openViolationModal('Kiến Trúc Clean Architecture', 'violationRow-2')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-[#6E6E7A] hover:text-[#E5382E] font-semibold text-xs p-1 cursor-pointer">
                        Xử lý vi phạm
                      </button>
                    </td>
                  </tr>

                  {/* Row 3: Khóa học đã bị tạm ẩn */}
                  <tr id="violationRow-3" className="bg-slate-50 violation-row" data-status="HIDDEN">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-[#6E6E7A] course-title">Kỹ Thuật Hack Não Tư Duy Lập Trình Siêu Tốc</div>
                      <div className="text-[11px] text-[#A6A6B0]">Giảng viên: Hoàng Văn B • Bị tạm ẩn do nội dung sai lệch</div>
                    </td>
                    <td className="py-3.5 px-4 status-col">
                      <span className="badge badge-amber">ĐÃ TẠM ẨN</span>
                    </td>
                    <td className="py-3.5 px-4 report-col">
                      <span className="text-[#6E6E7A] font-mono">12 khiếu nại</span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[#A6A6B0]">142 học viên</td>
                    <td className="py-3.5 px-4 font-mono text-[#A6A6B0]">2026-03-20</td>
                    <td className="py-3.5 px-4 text-right action-col">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={(e) => { try { (new Function('event', 'e', "restoreCourseViolation('violationRow-3')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-emerald-700 hover:text-emerald-900 font-bold text-xs cursor-pointer">
                          Mở lại
                        </button>
                        <span className="text-slate-300">|</span>
                        <button onClick={(e) => { try { (new Function('event', 'e', "deleteCourseViolation('violationRow-3')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-rose-600 hover:text-rose-800 font-bold text-xs cursor-pointer">
                          Gỡ vĩnh viễn
                        </button>
                      </div>
                    </td>
                  </tr>

                  {/* Row 4: Khóa học có khiếu nại chất lượng */}
                  <tr id="violationRow-4" className="bg-rose-50/20 violation-row" data-status="REPORTED">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-[#0E1424] course-title">Kiếm Tiền Affiliate Marketing Bằng Tool Tự Động</div>
                      <div className="text-[11px] text-[#6E6E7A]">Giảng viên: Lê Văn H • Báo cáo spam liên kết</div>
                    </td>
                    <td className="py-3.5 px-4 status-col">
                      <span className="badge badge-green">ĐANG PHÁT HÀNH</span>
                    </td>
                    <td className="py-3.5 px-4 report-col">
                      <span className="badge badge-red font-mono">
                        <span className="material-symbols-outlined text-xs">report</span>
                        7 khiếu nại
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold">310 học viên</td>
                    <td className="py-3.5 px-4 font-mono text-[#6E6E7A]">2026-07-08</td>
                    <td className="py-3.5 px-4 text-right action-col">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={(e) => { try { (new Function('event', 'e', "openViolationModal('Kiếm Tiền Affiliate Marketing', 'violationRow-4')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-2.5 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-[#E5382E] font-bold text-xs hover:bg-rose-100 flex items-center gap-1 cursor-pointer">
                          <span className="material-symbols-outlined text-sm">block</span>
                          <span>Tạm Ẩn Khóa</span>
                        </button>
                      </div>
                    </td>
                  </tr>

                  {/* Row 5: Khóa học bình thường khác */}
                  <tr id="violationRow-5" className="violation-row" data-status="PUBLISHED">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-[#0E1424] course-title">Nhập Môn Trí Tuệ Nhân Tạo &amp; Machine Learning với Python</div>
                      <div className="text-[11px] text-[#6E6E7A]">Giảng viên: TS. Nguyễn Trọng Hải • Danh mục: Trí Tuệ Nhân Tạo</div>
                    </td>
                    <td className="py-3.5 px-4 status-col">
                      <span className="badge badge-green">ĐANG PHÁT HÀNH</span>
                    </td>
                    <td className="py-3.5 px-4 report-col">
                      <span className="text-[#6E6E7A] font-mono">0 báo cáo</span>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold">1,890 học viên</td>
                    <td className="py-3.5 px-4 font-mono text-[#6E6E7A]">2026-04-12</td>
                    <td className="py-3.5 px-4 text-right action-col">
                      <button onClick={(e) => { try { (new Function('event', 'e', "openViolationModal('Nhập Môn Trí Tuệ Nhân Tạo', 'violationRow-5')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-[#6E6E7A] hover:text-[#E5382E] font-semibold text-xs p-1 cursor-pointer">
                        Xử lý vi phạm
                      </button>
                    </td>
                  </tr>

                  {/* Row 6: Khóa học đã tạm ẩn do vi phạm thương hiệu */}
                  <tr id="violationRow-6" className="bg-slate-50 violation-row" data-status="HIDDEN">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-[#6E6E7A] course-title">Luyện Thi Chứng Chỉ AWS Solutions Architect Tiết Kiệm</div>
                      <div className="text-[11px] text-[#A6A6B0]">Giảng viên: Phan Quốc Huy • Vi phạm nhãn hiệu AWS Logo</div>
                    </td>
                    <td className="py-3.5 px-4 status-col">
                      <span className="badge badge-amber">ĐÃ TẠM ẨN</span>
                    </td>
                    <td className="py-3.5 px-4 report-col">
                      <span className="text-[#6E6E7A] font-mono">2 yêu cầu bản quyền</span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[#A6A6B0]">88 học viên</td>
                    <td className="py-3.5 px-4 font-mono text-[#A6A6B0]">2026-02-14</td>
                    <td className="py-3.5 px-4 text-right action-col">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={(e) => { try { (new Function('event', 'e', "restoreCourseViolation('violationRow-6')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-emerald-700 hover:text-emerald-900 font-bold text-xs cursor-pointer">
                          Mở lại
                        </button>
                        <span className="text-slate-300">|</span>
                        <button onClick={(e) => { try { (new Function('event', 'e', "deleteCourseViolation('violationRow-6')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-rose-600 hover:text-rose-800 font-bold text-xs cursor-pointer">
                          Gỡ vĩnh viễn
                        </button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Pagination Bar for Pane 3 */}
            <div id="violationPagination" className="border-t border-[#ECECF1] p-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs bg-white">
              <div className="text-[#6E6E7A]" id="violationPaginationInfo">
                Đang tải danh sách...
              </div>
              <div className="flex items-center gap-1.5" id="violationPaginationControls">
                {/* Dynamically populated buttons */}
              </div>
            </div>
          </div>
        </section>

        {/* ================= PANE 4: QUẢN LÝ DANH MỤC & CHỦ ĐỀ ================= */}
        <section id="paneCategories" className="hidden space-y-5">
          <div className="bg-white rounded-2xl border border-[#ECECF1] p-4 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-bold text-[#17171C]">Cây Phân Cấp:</span>
              <span className="badge badge-navy font-mono text-[11px] font-bold px-2 py-0.5">8 Danh Mục Chính</span>
              <span className="text-xs text-[#6E6E7A] hidden sm:inline">• 24 chuyên đề đào tạo trực thuộc</span>
            </div>
            <div className="flex items-center gap-2 flex-wrap w-full md:w-auto">
              <div className="relative flex items-center w-full sm:w-64 lg:w-72">
                <span className="material-symbols-outlined absolute left-3 text-[#6E6E7A] text-lg pointer-events-none">search</span>
                <input type="text" id="categorySearchInput" onInput={(e) => { try { (new Function('event', 'e', "executeCategorySearch()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} onKeydown={(e) => { try { (new Function('event', 'e', "if(event.key==='Enter') executeCategorySearch()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} placeholder="Tìm danh mục, từ khóa..." className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-[#ECECF1] text-sm bg-white focus:outline-none focus:border-[#E5382E] shadow-2xs" />
              </div>
              <select id="categoryStatusFilter" onChange={(e) => { try { (new Function('event', 'e', "executeCategorySearch()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-3.5 py-2.5 rounded-xl border border-[#ECECF1] text-sm bg-white focus:outline-none focus:border-[#E5382E] font-medium shadow-2xs">
                <option value="ALL">Tất cả trạng thái</option>
                <option value="VISIBLE">Hiển thị công khai</option>
                <option value="HIDDEN">Tạm ẩn</option>
              </select>
              <button onClick={(e) => { try { (new Function('event', 'e', "openAddCategoryModal()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-4 py-2.5 rounded-xl bg-[#0E1424] text-white font-bold text-sm shadow-xs hover:bg-slate-800 flex items-center gap-1.5 cursor-pointer">
                <span className="material-symbols-outlined text-base">add</span>
                <span>Thêm Mới</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" id="categoryGrid">
            {/* Category Card 1 */}
            <div id="catCard-1" className="category-card bg-white rounded-2xl border border-[#ECECF1] p-5 shadow-xs space-y-3 cursor-pointer hover:border-[#E5382E] hover:shadow-md transition-all group" onClick={(e) => { try { (new Function('event', 'e', "openCategoryDetailModal('catCard-1')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} data-title="Kiến Trúc Phân Tán" data-desc="Microservices, Event-Driven, Saga Pattern, Outbox Pattern, Message Broker" data-status="VISIBLE">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-lg bg-red-50 text-[#E5382E] flex items-center justify-center font-bold">
                    <span className="material-symbols-outlined text-base">hub</span>
                  </span>
                  <span className="font-bold text-sm text-[#0E1424] cat-title">Kiến Trúc Phân Tán</span>
                </div>
                <span className="badge badge-red font-mono cat-count">14 khóa học</span>
              </div>
              <p className="text-xs text-[#6E6E7A] cat-desc">Chủ đề: Microservices, Event-Driven, Saga Pattern, Outbox Pattern, Message Broker.</p>
              <div className="flex items-center justify-between pt-2 border-t border-[#ECECF1] text-xs">
                <span className="cat-status text-emerald-600 font-semibold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Hiển thị công khai
                </span>
                <div className="flex items-center gap-2" onClick={(e) => { try { (new Function('event', 'e', "event.stopPropagation()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }}>
                  <button onClick={(e) => { try { (new Function('event', 'e', "openEditCategoryModal('catCard-1', 'Kiến Trúc Phân Tán', 'kien-truc-phan-tan', 'Chủ đề: Microservices, Event-Driven, Saga Pattern, Outbox Pattern, Message Broker.'); event.stopPropagation();")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-blue-600 font-bold hover:underline cursor-pointer">Sửa</button>
                  <button onClick={(e) => { try { (new Function('event', 'e', "toggleCategoryHide('catCard-1'); event.stopPropagation();")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="cat-hide-btn text-[#6E6E7A] font-semibold hover:text-[#17171C] cursor-pointer">Tạm ẩn</button>
                </div>
              </div>
              <div className="flex items-center justify-between pt-1 text-xs text-[#E5382E] font-bold group-hover:text-red-700 transition-colors">
                <span className="flex items-center gap-1">Xem chi tiết &amp; khóa học <span className="material-symbols-outlined text-sm group-hover:translate-x-1 transition-transform">arrow_forward</span></span>
                <span className="text-[11px] font-mono text-[#6E6E7A] font-normal">Nhấp để mở</span>
              </div>
            </div>

            {/* Category Card 2 */}
            <div id="catCard-2" className="category-card bg-white rounded-2xl border border-[#ECECF1] p-5 shadow-xs space-y-3 cursor-pointer hover:border-[#E5382E] hover:shadow-md transition-all group" onClick={(e) => { try { (new Function('event', 'e', "openCategoryDetailModal('catCard-2')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} data-title="DevOps & Cloud Native" data-desc="Kubernetes, Docker, OpenTelemetry, Grafana, Istio Mesh, CI/CD Pipeline" data-status="VISIBLE">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                    <span className="material-symbols-outlined text-base">cloud_sync</span>
                  </span>
                  <span className="font-bold text-sm text-[#0E1424] cat-title">DevOps &amp; Cloud Native</span>
                </div>
                <span className="badge badge-navy font-mono cat-count">10 khóa học</span>
              </div>
              <p className="text-xs text-[#6E6E7A] cat-desc">Chủ đề: Kubernetes, Docker, OpenTelemetry, Grafana, Istio Mesh, CI/CD Pipeline.</p>
              <div className="flex items-center justify-between pt-2 border-t border-[#ECECF1] text-xs">
                <span className="cat-status text-emerald-600 font-semibold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Hiển thị công khai
                </span>
                <div className="flex items-center gap-2" onClick={(e) => { try { (new Function('event', 'e', "event.stopPropagation()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }}>
                  <button onClick={(e) => { try { (new Function('event', 'e', "openEditCategoryModal('catCard-2', 'DevOps & Cloud Native', 'devops-cloud-native', 'Chủ đề: Kubernetes, Docker, OpenTelemetry, Grafana, Istio Mesh, CI/CD Pipeline.'); event.stopPropagation();")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-blue-600 font-bold hover:underline cursor-pointer">Sửa</button>
                  <button onClick={(e) => { try { (new Function('event', 'e', "toggleCategoryHide('catCard-2'); event.stopPropagation();")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="cat-hide-btn text-[#6E6E7A] font-semibold hover:text-[#17171C] cursor-pointer">Tạm ẩn</button>
                </div>
              </div>
              <div className="flex items-center justify-between pt-1 text-xs text-[#E5382E] font-bold group-hover:text-red-700 transition-colors">
                <span className="flex items-center gap-1">Xem chi tiết &amp; khóa học <span className="material-symbols-outlined text-sm group-hover:translate-x-1 transition-transform">arrow_forward</span></span>
                <span className="text-[11px] font-mono text-[#6E6E7A] font-normal">Nhấp để mở</span>
              </div>
            </div>

            {/* Category Card 3 */}
            <div id="catCard-3" className="category-card bg-white rounded-2xl border border-[#ECECF1] p-5 shadow-xs space-y-3 cursor-pointer hover:border-[#E5382E] hover:shadow-md transition-all group" onClick={(e) => { try { (new Function('event', 'e', "openCategoryDetailModal('catCard-3')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} data-title="Lập Trình Di Động" data-desc="Flutter, React Native, Swift iOS, Kotlin Android, Offline-First Sync" data-status="VISIBLE">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                    <span className="material-symbols-outlined text-base">devices</span>
                  </span>
                  <span className="font-bold text-sm text-[#0E1424] cat-title">Lập Trình Di Động</span>
                </div>
                <span className="badge badge-navy font-mono cat-count">8 khóa học</span>
              </div>
              <p className="text-xs text-[#6E6E7A] cat-desc">Chủ đề: Flutter, React Native, Swift iOS, Kotlin Android, Offline-First Sync.</p>
              <div className="flex items-center justify-between pt-2 border-t border-[#ECECF1] text-xs">
                <span className="cat-status text-emerald-600 font-semibold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Hiển thị công khai
                </span>
                <div className="flex items-center gap-2" onClick={(e) => { try { (new Function('event', 'e', "event.stopPropagation()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }}>
                  <button onClick={(e) => { try { (new Function('event', 'e', "openEditCategoryModal('catCard-3', 'Lập Trình Di Động', 'lap-trinh-di-dong', 'Chủ đề: Flutter, React Native, Swift iOS, Kotlin Android, Offline-First Sync.'); event.stopPropagation();")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-blue-600 font-bold hover:underline cursor-pointer">Sửa</button>
                  <button onClick={(e) => { try { (new Function('event', 'e', "toggleCategoryHide('catCard-3'); event.stopPropagation();")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="cat-hide-btn text-[#6E6E7A] font-semibold hover:text-[#17171C] cursor-pointer">Tạm ẩn</button>
                </div>
              </div>
              <div className="flex items-center justify-between pt-1 text-xs text-[#E5382E] font-bold group-hover:text-red-700 transition-colors">
                <span className="flex items-center gap-1">Xem chi tiết &amp; khóa học <span className="material-symbols-outlined text-sm group-hover:translate-x-1 transition-transform">arrow_forward</span></span>
                <span className="text-[11px] font-mono text-[#6E6E7A] font-normal">Nhấp để mở</span>
              </div>
            </div>

            {/* Category Card 4 */}
            <div id="catCard-4" className="category-card bg-white rounded-2xl border border-[#ECECF1] p-5 shadow-xs space-y-3 cursor-pointer hover:border-[#E5382E] hover:shadow-md transition-all group" onClick={(e) => { try { (new Function('event', 'e', "openCategoryDetailModal('catCard-4')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} data-title="Trí Tuệ Nhân Tạo & GenAI" data-desc="Machine Learning, Deep Learning, LLM, RAG, PyTorch, LangChain" data-status="VISIBLE">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
                    <span className="material-symbols-outlined text-base">psychology</span>
                  </span>
                  <span className="font-bold text-sm text-[#0E1424] cat-title">Trí Tuệ Nhân Tạo &amp; GenAI</span>
                </div>
                <span className="badge badge-red font-mono cat-count">18 khóa học</span>
              </div>
              <p className="text-xs text-[#6E6E7A] cat-desc">Chủ đề: Machine Learning, Deep Learning, LLM, RAG, PyTorch, LangChain.</p>
              <div className="flex items-center justify-between pt-2 border-t border-[#ECECF1] text-xs">
                <span className="cat-status text-emerald-600 font-semibold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Hiển thị công khai
                </span>
                <div className="flex items-center gap-2" onClick={(e) => { try { (new Function('event', 'e', "event.stopPropagation()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }}>
                  <button onClick={(e) => { try { (new Function('event', 'e', "openEditCategoryModal('catCard-4', 'Trí Tuệ Nhân Tạo & GenAI', 'tri-tue-nhan-tao-genai', 'Chủ đề: Machine Learning, Deep Learning, LLM, RAG, PyTorch, LangChain.'); event.stopPropagation();")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-blue-600 font-bold hover:underline cursor-pointer">Sửa</button>
                  <button onClick={(e) => { try { (new Function('event', 'e', "toggleCategoryHide('catCard-4'); event.stopPropagation();")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="cat-hide-btn text-[#6E6E7A] font-semibold hover:text-[#17171C] cursor-pointer">Tạm ẩn</button>
                </div>
              </div>
              <div className="flex items-center justify-between pt-1 text-xs text-[#E5382E] font-bold group-hover:text-red-700 transition-colors">
                <span className="flex items-center gap-1">Xem chi tiết &amp; khóa học <span className="material-symbols-outlined text-sm group-hover:translate-x-1 transition-transform">arrow_forward</span></span>
                <span className="text-[11px] font-mono text-[#6E6E7A] font-normal">Nhấp để mở</span>
              </div>
            </div>

            {/* Category Card 5 */}
            <div id="catCard-5" className="category-card bg-white rounded-2xl border border-[#ECECF1] p-5 shadow-xs space-y-3 cursor-pointer hover:border-[#E5382E] hover:shadow-md transition-all group" onClick={(e) => { try { (new Function('event', 'e', "openCategoryDetailModal('catCard-5')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} data-title="An Ninh Mạng & DevSecOps" data-desc="OWASP Top 10, DevSecOps, Penetration Testing, Zero Trust, Cryptography" data-status="VISIBLE">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
                    <span className="material-symbols-outlined text-base">security</span>
                  </span>
                  <span className="font-bold text-sm text-[#0E1424] cat-title">An Ninh Mạng &amp; DevSecOps</span>
                </div>
                <span className="badge badge-navy font-mono cat-count">9 khóa học</span>
              </div>
              <p className="text-xs text-[#6E6E7A] cat-desc">Chủ đề: OWASP Top 10, DevSecOps, Penetration Testing, Zero Trust, Cryptography.</p>
              <div className="flex items-center justify-between pt-2 border-t border-[#ECECF1] text-xs">
                <span className="cat-status text-emerald-600 font-semibold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Hiển thị công khai
                </span>
                <div className="flex items-center gap-2" onClick={(e) => { try { (new Function('event', 'e', "event.stopPropagation()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }}>
                  <button onClick={(e) => { try { (new Function('event', 'e', "openEditCategoryModal('catCard-5', 'An Ninh Mạng & DevSecOps', 'an-ninh-mang-devsecops', 'Chủ đề: OWASP Top 10, DevSecOps, Penetration Testing, Zero Trust, Cryptography.'); event.stopPropagation();")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-blue-600 font-bold hover:underline cursor-pointer">Sửa</button>
                  <button onClick={(e) => { try { (new Function('event', 'e', "toggleCategoryHide('catCard-5'); event.stopPropagation();")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="cat-hide-btn text-[#6E6E7A] font-semibold hover:text-[#17171C] cursor-pointer">Tạm ẩn</button>
                </div>
              </div>
              <div className="flex items-center justify-between pt-1 text-xs text-[#E5382E] font-bold group-hover:text-red-700 transition-colors">
                <span className="flex items-center gap-1">Xem chi tiết &amp; khóa học <span className="material-symbols-outlined text-sm group-hover:translate-x-1 transition-transform">arrow_forward</span></span>
                <span className="text-[11px] font-mono text-[#6E6E7A] font-normal">Nhấp để mở</span>
              </div>
            </div>

            {/* Category Card 6 */}
            <div id="catCard-6" className="category-card bg-white rounded-2xl border border-[#ECECF1] p-5 shadow-xs space-y-3 cursor-pointer hover:border-[#E5382E] hover:shadow-md transition-all group" onClick={(e) => { try { (new Function('event', 'e', "openCategoryDetailModal('catCard-6')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} data-title="Kỹ Thuật Dữ Liệu & Big Data" data-desc="Apache Spark, Kafka, Snowflake, Data Lakehouse, dbt, Airflow" data-status="VISIBLE">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center font-bold">
                    <span className="material-symbols-outlined text-base">database</span>
                  </span>
                  <span className="font-bold text-sm text-[#0E1424] cat-title">Kỹ Thuật Dữ Liệu &amp; Big Data</span>
                </div>
                <span className="badge badge-navy font-mono cat-count">12 khóa học</span>
              </div>
              <p className="text-xs text-[#6E6E7A] cat-desc">Chủ đề: Apache Spark, Kafka, Snowflake, Data Lakehouse, dbt, Airflow.</p>
              <div className="flex items-center justify-between pt-2 border-t border-[#ECECF1] text-xs">
                <span className="cat-status text-emerald-600 font-semibold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Hiển thị công khai
                </span>
                <div className="flex items-center gap-2" onClick={(e) => { try { (new Function('event', 'e', "event.stopPropagation()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }}>
                  <button onClick={(e) => { try { (new Function('event', 'e', "openEditCategoryModal('catCard-6', 'Kỹ Thuật Dữ Liệu & Big Data', 'ky-thuat-du-lieu-big-data', 'Chủ đề: Apache Spark, Kafka, Snowflake, Data Lakehouse, dbt, Airflow.'); event.stopPropagation();")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-blue-600 font-bold hover:underline cursor-pointer">Sửa</button>
                  <button onClick={(e) => { try { (new Function('event', 'e', "toggleCategoryHide('catCard-6'); event.stopPropagation();")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="cat-hide-btn text-[#6E6E7A] font-semibold hover:text-[#17171C] cursor-pointer">Tạm ẩn</button>
                </div>
              </div>
              <div className="flex items-center justify-between pt-1 text-xs text-[#E5382E] font-bold group-hover:text-red-700 transition-colors">
                <span className="flex items-center gap-1">Xem chi tiết &amp; khóa học <span className="material-symbols-outlined text-sm group-hover:translate-x-1 transition-transform">arrow_forward</span></span>
                <span className="text-[11px] font-mono text-[#6E6E7A] font-normal">Nhấp để mở</span>
              </div>
            </div>

            {/* Category Card 7 */}
            <div id="catCard-7" className="category-card bg-white rounded-2xl border border-[#ECECF1] p-5 shadow-xs space-y-3 cursor-pointer hover:border-[#E5382E] hover:shadow-md transition-all group" onClick={(e) => { try { (new Function('event', 'e', "openCategoryDetailModal('catCard-7')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} data-title="Frontend Hiện Đại & Web Performance" data-desc="Next.js, React 19, WebAssembly, Core Web Vitals, Tailwind CSS" data-status="VISIBLE">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                    <span className="material-symbols-outlined text-base">web</span>
                  </span>
                  <span className="font-bold text-sm text-[#0E1424] cat-title">Frontend Hiện Đại &amp; Web Performance</span>
                </div>
                <span className="badge badge-red font-mono cat-count">15 khóa học</span>
              </div>
              <p className="text-xs text-[#6E6E7A] cat-desc">Chủ đề: Next.js, React 19, WebAssembly, Core Web Vitals, Tailwind CSS.</p>
              <div className="flex items-center justify-between pt-2 border-t border-[#ECECF1] text-xs">
                <span className="cat-status text-emerald-600 font-semibold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Hiển thị công khai
                </span>
                <div className="flex items-center gap-2" onClick={(e) => { try { (new Function('event', 'e', "event.stopPropagation()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }}>
                  <button onClick={(e) => { try { (new Function('event', 'e', "openEditCategoryModal('catCard-7', 'Frontend Hiện Đại & Web Performance', 'frontend-hien-dai', 'Chủ đề: Next.js, React 19, WebAssembly, Core Web Vitals, Tailwind CSS.'); event.stopPropagation();")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-blue-600 font-bold hover:underline cursor-pointer">Sửa</button>
                  <button onClick={(e) => { try { (new Function('event', 'e', "toggleCategoryHide('catCard-7'); event.stopPropagation();")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="cat-hide-btn text-[#6E6E7A] font-semibold hover:text-[#17171C] cursor-pointer">Tạm ẩn</button>
                </div>
              </div>
              <div className="flex items-center justify-between pt-1 text-xs text-[#E5382E] font-bold group-hover:text-red-700 transition-colors">
                <span className="flex items-center gap-1">Xem chi tiết &amp; khóa học <span className="material-symbols-outlined text-sm group-hover:translate-x-1 transition-transform">arrow_forward</span></span>
                <span className="text-[11px] font-mono text-[#6E6E7A] font-normal">Nhấp để mở</span>
              </div>
            </div>

            {/* Category Card 8 */}
            <div id="catCard-8" className="category-card bg-slate-50/70 rounded-2xl border border-[#ECECF1] p-5 shadow-xs space-y-3 cursor-pointer hover:border-[#E5382E] hover:shadow-md transition-all group" onClick={(e) => { try { (new Function('event', 'e', "openCategoryDetailModal('catCard-8')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} data-title="Cơ Sở Dữ Liệu Chuyên Sâu" data-desc="PostgreSQL Internals, Redis Clustering, MongoDB Sharding, Database Tuning" data-status="HIDDEN">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-lg bg-slate-200 text-slate-600 flex items-center justify-center font-bold">
                    <span className="material-symbols-outlined text-base">storage</span>
                  </span>
                  <span className="font-bold text-sm text-[#6E6E7A] cat-title">Cơ Sở Dữ Liệu Chuyên Sâu</span>
                </div>
                <span className="badge badge-amber font-mono cat-count">7 khóa học</span>
              </div>
              <p className="text-xs text-[#A6A6B0] cat-desc">Chủ đề: PostgreSQL Internals, Redis Clustering, MongoDB Sharding, Database Tuning.</p>
              <div className="flex items-center justify-between pt-2 border-t border-[#ECECF1] text-xs">
                <span className="cat-status text-amber-600 font-semibold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span> Đang tạm ẩn
                </span>
                <div className="flex items-center gap-2" onClick={(e) => { try { (new Function('event', 'e', "event.stopPropagation()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }}>
                  <button onClick={(e) => { try { (new Function('event', 'e', "openEditCategoryModal('catCard-8', 'Cơ Sở Dữ Liệu Chuyên Sâu', 'co-so-du-lieu-chuyen-sau', 'Chủ đề: PostgreSQL Internals, Redis Clustering, MongoDB Sharding, Database Tuning.'); event.stopPropagation();")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-blue-600 font-bold hover:underline cursor-pointer">Sửa</button>
                  <button onClick={(e) => { try { (new Function('event', 'e', "toggleCategoryHide('catCard-8'); event.stopPropagation();")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="cat-hide-btn text-emerald-700 font-semibold hover:text-emerald-900 cursor-pointer">Mở lại</button>
                </div>
              </div>
              <div className="flex items-center justify-between pt-1 text-xs text-[#E5382E] font-bold group-hover:text-red-700 transition-colors">
                <span className="flex items-center gap-1">Xem chi tiết &amp; khóa học <span className="material-symbols-outlined text-sm group-hover:translate-x-1 transition-transform">arrow_forward</span></span>
                <span className="text-[11px] font-mono text-[#6E6E7A] font-normal">Nhấp để mở</span>
              </div>
            </div>
          </div>

          {/* Pagination Bar for Pane 4 */}
          <div id="categoryPagination" className="border border-[#ECECF1] rounded-2xl p-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs bg-white shadow-xs">
            <div className="text-[#6E6E7A]" id="categoryPaginationInfo">
              Đang tải danh mục...
            </div>
            <div className="flex items-center gap-1.5" id="categoryPaginationControls">
              {/* Dynamically populated buttons */}
            </div>
          </div>
        </section>

        {/* ================= PANE 5: NGƯỜI DÙNG & PHÂN QUYỀN ================= */}
        <section id="paneUsers" className="hidden space-y-5">
          <div className="bg-white rounded-2xl border border-[#ECECF1] p-4 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-bold text-[#17171C]">Tài Khoản Toàn Sàn:</span>
              <span className="badge badge-green font-mono text-[11px] font-bold px-2 py-0.5">{totalMembersCount} Thành Viên</span>
              <span className="text-xs text-[#6E6E7A] hidden sm:inline">• {activeMembersCount}</span>
            </div>
            <div className="flex items-center gap-2 flex-wrap w-full md:w-auto">
              <div className="relative flex items-center w-full sm:w-60 lg:w-64">
                <span className="material-symbols-outlined absolute left-3 text-[#6E6E7A] text-lg pointer-events-none">search</span>
                <input
                  type="text"
                  id="userSearchInput"
                  value={userSearch}
                  onChange={(e) => {
                    setUserSearch(e.target.value);
                    setUserPage(1);
                  }}
                  placeholder="Tìm theo họ tên, email..."
                  className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-[#ECECF1] text-sm bg-white focus:outline-none focus:border-[#E5382E] shadow-2xs"
                />
              </div>
              <select
                id="userRoleFilter"
                value={userRoleFilter}
                onChange={(e) => {
                  setUserRoleFilter(e.target.value);
                  setUserPage(1);
                }}
                className="px-3.5 py-2.5 rounded-xl border border-[#ECECF1] text-sm bg-white focus:outline-none focus:border-[#E5382E] font-medium shadow-2xs"
              >
                <option value="ALL">Tất cả vai trò</option>
                <option value="ROLE_STUDENT">Học viên</option>
                <option value="ROLE_INSTRUCTOR">Giảng viên</option>
                <option value="ROLE_ADMIN">Quản trị viên</option>
              </select>
              <select
                id="userStatusFilter"
                value={userStatusFilter}
                onChange={(e) => {
                  setUserStatusFilter(e.target.value);
                  setUserPage(1);
                }}
                className="px-3.5 py-2.5 rounded-xl border border-[#ECECF1] text-sm bg-white focus:outline-none focus:border-[#E5382E] font-medium shadow-2xs"
              >
                <option value="ALL">Tất cả trạng thái</option>
                <option value="ACTIVE">Đang hoạt động</option>
                <option value="LOCKED">Đã bị khóa</option>
                <option value="PENDING_VERIFICATION">Chờ xác minh</option>
              </select>
              <button
                type="button"
                onClick={handleRefreshUsers}
                disabled={usersLoading}
                className="tactile-btn px-3 py-2.5 rounded-xl border border-[#ECECF1] bg-white text-[#17171C] font-semibold text-sm shadow-2xs hover:bg-slate-50 flex items-center gap-1 cursor-pointer disabled:opacity-50"
                title="Làm mới danh sách từ GET /api/v1/admin/users"
              >
                <span className={`material-symbols-outlined text-base ${usersLoading ? 'animate-spin' : ''}`}>refresh</span>
              </button>
              <button
                type="button"
                onClick={handleOpenCreateUserModal}
                className="tactile-btn px-4 py-2.5 rounded-xl bg-[#0E1424] text-white font-bold text-sm shadow-xs hover:bg-slate-800 flex items-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-base">person_add</span>
                <span>Thêm Mới</span>
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#ECECF1] overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm" id="userTable">
                <thead className="bg-[#F8FAFC] border-b border-[#ECECF1] text-[#6E6E7A] uppercase tracking-wider font-mono text-xs">
                  <tr>
                    <th className="py-3 px-4">Họ Tên &amp; Email</th>
                    <th className="py-3 px-4">Vai Trò Hệ Thống</th>
                    <th className="py-3 px-4">Trạng Thái</th>
                    <th className="py-3 px-4">Khóa Học Đang Tham Gia</th>
                    <th className="py-3 px-4">Ngày Đăng Ký</th>
                    <th className="py-3 px-4 text-right">Thao Tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECECF1] text-[#17171C]" id="userTableBody">
                  {!isDemo && usersLoading && displayUsers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 px-4 text-center text-xs text-[#6E6E7A]">
                        <div className="inline-flex items-center gap-2">
                          <span className="material-symbols-outlined animate-spin text-base text-[#E5382E]">sync</span>
                          <span>Đang tải danh sách người dùng từ GET /api/v1/admin/users...</span>
                        </div>
                      </td>
                    </tr>
                  ) : !isDemo && usersError && displayUsers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 px-4 text-center text-xs text-rose-600 space-y-2">
                        <div className="font-semibold">{usersError}</div>
                        <button
                          type="button"
                          onClick={handleRefreshUsers}
                          className="px-3 py-1.5 rounded-lg bg-[#FDECEB] text-[#E5382E] font-bold hover:bg-rose-100 cursor-pointer"
                        >
                          Thử tải lại
                        </button>
                      </td>
                    </tr>
                  ) : paginatedUsers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 px-4 text-center text-xs text-[#6E6E7A] space-y-2">
                        <div>Không tìm thấy người dùng phù hợp với bộ lọc hiện tại.</div>
                        {(userSearch || userRoleFilter !== 'ALL' || userStatusFilter !== 'ALL') && (
                          <button
                            type="button"
                            onClick={() => {
                              setUserSearch('');
                              setUserRoleFilter('ALL');
                              setUserStatusFilter('ALL');
                              setUserPage(1);
                            }}
                            className="px-3 py-1.5 rounded-lg border border-[#ECECF1] bg-[#F8FAFC] text-[#17171C] font-semibold hover:bg-slate-100 cursor-pointer"
                          >
                            Đặt lại bộ lọc
                          </button>
                        )}
                      </td>
                    </tr>
                  ) : (
                    paginatedUsers.map((u) => {
                      const uId = getUserId(u);
                      const uName = u.fullName || u.name || 'Người dùng';
                      const uEmail = u.email || '—';
                      const uRoles = getUserRolesList(u);
                      const primaryRoleMeta = ROLE_META[getPrimaryRole(u)] || ROLE_META.ROLE_STUDENT;
                      const uStatus = String(u.status || 'ACTIVE').toUpperCase();
                      const statusMeta = STATUS_META[uStatus] || { label: uStatus, badgeClass: 'badge-navy', isLocked: false };
                      const isRowBusy = busyUserId === uId;
                      const activityLabel =
                        u.coursesLabel ||
                        (typeof u.coursesCount === 'number'
                          ? `${u.coursesCount} khóa học`
                          : u.lastLoginAt
                            ? `Đăng nhập: ${formatDateShort(u.lastLoginAt)}`
                            : '—');

                      return (
                        <tr
                          key={uId}
                          id={`userRow-${uId}`}
                          className={`user-row transition-colors ${
                            statusMeta.isLocked
                              ? 'bg-rose-50/20 hover:bg-rose-50/40'
                              : 'hover:bg-slate-50/70'
                          }`}
                          data-name={uName}
                          data-email={uEmail}
                          data-role={primaryRoleMeta.label}
                          data-status={uStatus}
                        >
                          <td className="py-3.5 px-4">
                            <div className={`font-bold user-name ${statusMeta.isLocked ? 'text-[#6E6E7A]' : 'text-[#0E1424]'}`}>
                              {uName}
                            </div>
                            <div className={`text-[11px] font-mono user-email ${statusMeta.isLocked ? 'text-[#A6A6B0]' : 'text-[#6E6E7A]'}`}>
                              {uEmail}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 user-role-col">
                            <div className="flex flex-wrap gap-1">
                              {uRoles.map((r) => {
                                const meta = ROLE_META[r] || { label: r, badgeClass: 'badge-navy' };
                                return (
                                  <span key={r} className={`badge ${meta.badgeClass}`}>
                                    {meta.label}
                                  </span>
                                );
                              })}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 user-status-col">
                            <span className={`badge ${statusMeta.badgeClass}`}>{statusMeta.label}</span>
                          </td>
                          <td className={`py-3.5 px-4 font-mono ${statusMeta.isLocked ? 'text-[#A6A6B0]' : ''}`}>
                            {activityLabel}
                          </td>
                          <td className="py-3.5 px-4 font-mono text-[#6E6E7A]">
                            {formatDateShort(u.createdAt)}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                disabled={isRowBusy}
                                onClick={() => handleOpenRoleModal(u)}
                                className="text-blue-600 hover:text-blue-800 font-bold cursor-pointer disabled:opacity-50"
                              >
                                Phân quyền
                              </button>
                              <span className="text-slate-300">|</span>
                              <button
                                type="button"
                                disabled={isRowBusy}
                                onClick={() => handleToggleUserStatus(u)}
                                className={`user-ban-btn font-bold cursor-pointer disabled:opacity-50 ${
                                  statusMeta.isLocked
                                    ? 'text-emerald-700 hover:text-emerald-900'
                                    : 'text-rose-600 hover:text-rose-800'
                                }`}
                              >
                                {isRowBusy ? 'Đang xử lý...' : statusMeta.isLocked ? 'Mở khóa' : 'Khóa'}
                              </button>
                              <span className="text-slate-300">|</span>
                              <button
                                type="button"
                                disabled={isRowBusy}
                                onClick={() => handleRequestDeleteUser(u)}
                                className="text-slate-500 hover:text-rose-700 font-bold cursor-pointer disabled:opacity-50"
                              >
                                Xóa
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Bar for Pane 5 */}
            <div id="userPagination" className="border-t border-[#ECECF1] p-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs bg-white">
              <div className="text-[#6E6E7A]" id="userPaginationInfo">
                {filteredUsers.length === 0 ? (
                  <span className="text-rose-600 font-semibold inline-flex items-center gap-1">
                    <span className="material-symbols-outlined text-xs">search_off</span>
                    Không tìm thấy kết quả phù hợp
                  </span>
                ) : (
                  <>
                    Hiển thị <span className="font-bold text-[#0E1424] font-mono">{userStartIdx}-{userEndIdx}</span> trên tổng số{' '}
                    <span className="font-bold text-[#0E1424] font-mono">{filteredUsers.length}</span> bản ghi
                  </>
                )}
              </div>
              {filteredUsers.length > 0 && (
                <div className="flex items-center gap-1.5" id="userPaginationControls">
                  <button
                    type="button"
                    disabled={safeUserPage <= 1}
                    onClick={() => setUserPage((p) => Math.max(1, p - 1))}
                    className={`px-2.5 py-1 rounded-lg border border-[#ECECF1] text-xs font-semibold flex items-center gap-0.5 ${
                      safeUserPage <= 1
                        ? 'opacity-40 cursor-not-allowed text-[#A6A6B0]'
                        : 'hover:bg-slate-100 text-[#17171C] cursor-pointer'
                    }`}
                  >
                    <span className="material-symbols-outlined text-sm">chevron_left</span>
                    <span>Trước</span>
                  </button>
                  {Array.from({ length: totalUserPages }, (_, idx) => idx + 1).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setUserPage(p)}
                      className={`w-7 h-7 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        p === safeUserPage
                          ? 'bg-[#E5382E] text-white shadow-xs'
                          : 'border border-[#ECECF1] hover:bg-slate-100 text-[#17171C]'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={safeUserPage >= totalUserPages}
                    onClick={() => setUserPage((p) => Math.min(totalUserPages, p + 1))}
                    className={`px-2.5 py-1 rounded-lg border border-[#ECECF1] text-xs font-semibold flex items-center gap-0.5 ${
                      safeUserPage >= totalUserPages
                        ? 'opacity-40 cursor-not-allowed text-[#A6A6B0]'
                        : 'hover:bg-slate-100 text-[#17171C] cursor-pointer'
                    }`}
                  >
                    <span>Sau</span>
                    <span className="material-symbols-outlined text-sm">chevron_right</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ================= PANE 6: NHẬT KÝ KIỂM TOÁN ================= */}
        <section id="paneAudit" className="hidden space-y-5">
          <div className="bg-white rounded-2xl border border-[#ECECF1] p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4 shadow-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-bold text-[#17171C]">Nhật Ký Kiểm Toán:</span>
              <span className="badge badge-navy font-mono text-[11px] font-bold px-2 py-0.5">BẤT BIẾN</span>
              <span className="text-xs text-[#6E6E7A] hidden sm:inline">• Lưu trữ đối soát bảo mật hệ thống</span>
            </div>
            <div className="flex items-center gap-2 flex-wrap w-full xl:w-auto">
              <div className="relative flex items-center w-full sm:w-56 lg:w-60">
                <span className="material-symbols-outlined absolute left-3 text-[#6E6E7A] text-lg pointer-events-none">search</span>
                <input
                  type="text"
                  id="auditSearchInput"
                  value={auditSearch}
                  onChange={(e) => {
                    setAuditSearch(e.target.value);
                    if (isDemo) setAuditPage(0);
                  }}
                  placeholder="Tìm tác nhân, email, IP, UUID..."
                  className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-[#ECECF1] text-sm bg-white focus:outline-none focus:border-[#E5382E] shadow-2xs"
                />
              </div>
              <select
                id="auditActionFilter"
                value={auditActionFilter}
                onChange={(e) => {
                  setAuditActionFilter(e.target.value);
                  setAuditPage(0);
                }}
                className="px-3.5 py-2.5 rounded-xl border border-[#ECECF1] text-sm bg-white focus:outline-none focus:border-[#E5382E] font-medium shadow-2xs max-w-[220px]"
              >
                <option value="ALL">Tất cả hành động</option>
                {BACKEND_AUDIT_ACTION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <select
                id="auditResourceFilter"
                value={auditResourceFilter}
                onChange={(e) => {
                  setAuditResourceFilter(e.target.value);
                  setAuditPage(0);
                }}
                className="px-3 py-2.5 rounded-xl border border-[#ECECF1] text-sm bg-white focus:outline-none focus:border-[#E5382E] font-medium shadow-2xs"
              >
                <option value="ALL">Tất cả tài nguyên</option>
                <option value="AUTH">AUTH (Xác thực)</option>
                <option value="USER">USER (Người dùng)</option>
              </select>
              <DateRangePicker
                id="auditDateRange"
                fromDate={auditFromDate}
                toDate={auditToDate}
                onChange={(nextFrom, nextTo) => {
                  setAuditFromDate(nextFrom);
                  setAuditToDate(nextTo);
                  setAuditPage(0);
                }}
              />
              <button
                type="button"
                onClick={handleRefreshAuditLogs}
                disabled={auditLoading}
                className="tactile-btn px-3 py-2.5 rounded-xl border border-[#ECECF1] bg-white hover:bg-slate-50 text-sm font-semibold flex items-center gap-1 shadow-2xs cursor-pointer disabled:opacity-50"
                title="Làm mới nhật ký từ GET /api/v1/admin/audit-logs"
              >
                <span className={`material-symbols-outlined text-base ${auditLoading ? 'animate-spin' : ''}`}>refresh</span>
              </button>
              <button
                type="button"
                onClick={handleExportAuditCsv}
                className="tactile-btn px-4 py-2.5 rounded-xl border border-[#ECECF1] bg-white hover:bg-slate-50 text-sm font-semibold flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <span className="material-symbols-outlined text-base text-[#E5382E]">download</span>
                <span>Xuất CSV</span>
              </button>
            </div>
          </div>

          {(auditActorFilter || auditTargetFilter || matchedAuditSearchUser) && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {auditActorFilter && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-[#E5382E] font-semibold">
                  <span>Actor UUID: {userByIdMap.get(auditActorFilter)?.email || auditActorFilter}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setAuditActorFilter('');
                      setAuditPage(0);
                    }}
                    className="hover:text-rose-800 cursor-pointer font-bold"
                  >
                    ×
                  </button>
                </span>
              )}
              {auditTargetFilter && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 font-semibold">
                  <span>Target UUID: {userByIdMap.get(auditTargetFilter)?.email || auditTargetFilter}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setAuditTargetFilter('');
                      setAuditPage(0);
                    }}
                    className="hover:text-indigo-900 cursor-pointer font-bold"
                  >
                    ×
                  </button>
                </span>
              )}
              {matchedAuditSearchUser && !auditActorFilter && !auditTargetFilter && (
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-800">
                  <span>Tra cứu toàn hệ thống theo <strong>{matchedAuditSearchUser.label}</strong>:</span>
                  <button
                    type="button"
                    onClick={() => {
                      setAuditActorFilter(matchedAuditSearchUser.userId);
                      setAuditSearch('');
                      setAuditPage(0);
                    }}
                    className="font-bold underline hover:text-blue-950 cursor-pointer"
                  >
                    Là Tác nhân
                  </button>
                  <span>•</span>
                  <button
                    type="button"
                    onClick={() => {
                      setAuditTargetFilter(matchedAuditSearchUser.userId);
                      setAuditSearch('');
                      setAuditPage(0);
                    }}
                    className="font-bold underline hover:text-blue-950 cursor-pointer"
                  >
                    Là Mục tiêu
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="bg-white rounded-2xl border border-[#ECECF1] overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm font-mono" id="auditTable">
                <thead className="bg-[#F8FAFC] border-b border-[#ECECF1] text-[#6E6E7A] uppercase text-xs font-mono">
                  <tr>
                    <th className="py-3 px-4 font-sans">Thời Gian</th>
                    <th className="py-3 px-4 font-sans">Tác Nhân Thực Hiện</th>
                    <th className="py-3 px-4 font-sans">Loại Hành Động</th>
                    <th className="py-3 px-4 font-sans">Nội Dung Chi Tiết</th>
                    <th className="py-3 px-4 font-sans">Địa Chỉ IP</th>
                    <th className="py-3 px-4 font-sans">Kết Quả</th>
                    <th className="py-3 px-4 font-sans text-right">Chi Tiết</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECECF1]" id="auditTableBody">
                  {!isDemo && auditLoading && displayedAuditRows.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 px-4 text-center font-sans text-xs text-[#6E6E7A]">
                        <div className="inline-flex items-center gap-2">
                          <span className="material-symbols-outlined animate-spin text-base text-[#E5382E]">sync</span>
                          <span>Đang tải nhật ký kiểm toán từ GET /api/v1/admin/audit-logs...</span>
                        </div>
                      </td>
                    </tr>
                  ) : !isDemo && auditError && displayedAuditRows.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 px-4 text-center font-sans text-xs text-rose-600 space-y-2">
                        <div className="font-semibold">{auditError}</div>
                        <button
                          type="button"
                          onClick={handleRefreshAuditLogs}
                          className="px-3 py-1.5 rounded-lg bg-[#FDECEB] text-[#E5382E] font-bold hover:bg-rose-100 cursor-pointer"
                        >
                          Thử tải lại
                        </button>
                      </td>
                    </tr>
                  ) : displayedAuditRows.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 px-4 text-center font-sans text-xs text-[#6E6E7A] space-y-2">
                        <div>Không có bản ghi nhật ký kiểm toán phù hợp với bộ lọc hiện tại.</div>
                        {(auditSearch ||
                          auditActionFilter !== 'ALL' ||
                          auditResourceFilter !== 'ALL' ||
                          auditFromDate ||
                          auditToDate ||
                          auditActorFilter ||
                          auditTargetFilter) && (
                          <button
                            type="button"
                            onClick={handleResetAuditFilters}
                            className="px-3 py-1.5 rounded-lg border border-[#ECECF1] bg-[#F8FAFC] text-[#17171C] font-semibold hover:bg-slate-100 cursor-pointer"
                          >
                            Đặt lại bộ lọc
                          </button>
                        )}
                      </td>
                    </tr>
                  ) : (
                    displayedAuditRows.map((logItem, idx) => {
                      const rowId = logItem.auditLogId || logItem.id || `audit-${idx}`;
                      const timeStr = formatAuditDateTime(logItem.createdAt);
                      const actorDisplay = resolveAuditActorDisplay(logItem, userByIdMap);
                      const actionMeta = getAuditActionMeta(logItem);
                      const summaryText = buildAuditSummary(logItem, userByIdMap);
                      const ipText = logItem.ipAddress || '—';

                      return (
                        <tr
                          key={rowId}
                          onClick={() => handleOpenAuditDetail(logItem)}
                          className={`audit-row cursor-pointer transition-colors ${
                            actionMeta.isError ? 'bg-rose-50/20 hover:bg-rose-50/40' : 'hover:bg-slate-50'
                          }`}
                          data-trace={rowId}
                          data-time={timeStr}
                          data-actor={actorDisplay.label}
                          data-action={logItem.action || actionMeta.label}
                          data-detail={summaryText}
                          data-ip={ipText}
                          data-status={actionMeta.statusText}
                        >
                          <td className="py-3 px-4 text-[#6E6E7A] whitespace-nowrap">{timeStr}</td>
                          <td className="py-3 px-4 audit-actor">
                            <div className={`font-bold ${actionMeta.isError ? 'text-[#E5382E]' : 'text-[#0E1424]'}`}>
                              {actorDisplay.label}
                            </div>
                            {actorDisplay.subLabel && (
                              <div className="text-[11px] text-[#6E6E7A] truncate max-w-[180px]" title={actorDisplay.subLabel}>
                                {actorDisplay.subLabel}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4 audit-action whitespace-nowrap">
                            <span className={`badge ${actionMeta.badgeClass}`}>{actionMeta.label}</span>
                          </td>
                          <td className="py-3 px-4 font-sans audit-detail max-w-md">
                            <div className="line-clamp-2 text-[#17171C]">{summaryText}</div>
                          </td>
                          <td className={`py-3 px-4 audit-ip whitespace-nowrap ${actionMeta.isError ? 'text-rose-600 font-bold' : 'text-[#6E6E7A]'}`}>
                            {ipText}
                          </td>
                          <td className={`py-3 px-4 font-bold whitespace-nowrap ${actionMeta.isError ? 'text-rose-600' : 'text-emerald-600'}`}>
                            {actionMeta.statusText}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <span className="text-blue-600 font-sans font-semibold hover:underline">Xem Diff →</span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Bar for Pane 6 */}
            <div id="auditPagination" className="border-t border-[#ECECF1] p-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs bg-white">
              <div className="text-[#6E6E7A]" id="auditPaginationInfo">
                {displayedAuditRows.length === 0 ? (
                  <span className="text-rose-600 font-semibold inline-flex items-center gap-1">
                    <span className="material-symbols-outlined text-xs">search_off</span>
                    Không có bản ghi nào
                  </span>
                ) : (
                  <>
                    Hiển thị{' '}
                    <span className="font-bold text-[#0E1424] font-mono">
                      {auditStartIdx}-{auditEndIdx}
                    </span>{' '}
                    trên tổng số{' '}
                    <span className="font-bold text-[#0E1424] font-mono">{totalAuditElements}</span> bản ghi
                  </>
                )}
              </div>
              {totalAuditElements > 0 && (
                <div className="flex items-center gap-1.5" id="auditPaginationControls">
                  <button
                    type="button"
                    disabled={safeAuditPage <= 0 || auditLoading}
                    onClick={() => setAuditPage((p) => Math.max(0, p - 1))}
                    className={`px-2.5 py-1 rounded-lg border border-[#ECECF1] text-xs font-semibold flex items-center gap-0.5 ${
                      safeAuditPage <= 0 || auditLoading
                        ? 'opacity-40 cursor-not-allowed text-[#A6A6B0]'
                        : 'hover:bg-slate-100 text-[#17171C] cursor-pointer'
                    }`}
                  >
                    <span className="material-symbols-outlined text-sm">chevron_left</span>
                    <span>Trước</span>
                  </button>
                  {auditPageNumbers.map((p) => (
                    <button
                      key={p}
                      type="button"
                      disabled={auditLoading}
                      onClick={() => setAuditPage(p)}
                      className={`w-7 h-7 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        p === safeAuditPage
                          ? 'bg-[#E5382E] text-white shadow-xs'
                          : 'border border-[#ECECF1] hover:bg-slate-100 text-[#17171C]'
                      }`}
                    >
                      {p + 1}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={safeAuditPage >= totalAuditPages - 1 || auditLoading}
                    onClick={() => setAuditPage((p) => Math.min(totalAuditPages - 1, p + 1))}
                    className={`px-2.5 py-1 rounded-lg border border-[#ECECF1] text-xs font-semibold flex items-center gap-0.5 ${
                      safeAuditPage >= totalAuditPages - 1 || auditLoading
                        ? 'opacity-40 cursor-not-allowed text-[#A6A6B0]'
                        : 'hover:bg-slate-100 text-[#17171C] cursor-pointer'
                    }`}
                  >
                    <span>Sau</span>
                    <span className="material-symbols-outlined text-sm">chevron_right</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ================= PANE 7: BÁO CÁO TOÀN SÀN ================= */}
        <section id="paneDashboard" className="hidden space-y-6">
          <div className="bg-white rounded-2xl border border-[#ECECF1] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-bold text-[#17171C]">Chỉ Số Hoạt Động &amp; Tăng Trưởng:</span>
              <span className="text-xs text-[#6E6E7A]">Tổng hợp dữ liệu theo chu kỳ phân tích</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[#17171C]">Khoảng thời gian:</span>
              <select className="px-3.5 py-2 rounded-xl border border-[#ECECF1] text-xs bg-white font-medium focus:outline-none focus:border-[#E5382E] shadow-2xs">
                <option selected="">Hôm nay (22/09/2026)</option>
                <option>7 ngày gần nhất</option>
                <option>30 ngày gần nhất</option>
                <option>Quý này (Q3/2026)</option>
              </select>
            </div>
          </div>

          {/* 4 Core Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 font-mono">
            <div className="bg-white rounded-2xl border border-[#ECECF1] p-5 shadow-xs">
              <div className="text-xs text-[#6E6E7A] font-sans font-medium">TỔNG HỌC VIÊN MỚI</div>
              <div className="text-2xl font-bold text-[#0E1424] mt-2">+128</div>
              <div className="text-[11px] text-emerald-600 font-sans mt-1 flex items-center gap-1">
                <span className="material-symbols-outlined text-xs">trending_up</span>
                ↑ 14.2% so với hôm qua
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#ECECF1] p-5 shadow-xs">
              <div className="text-xs text-[#6E6E7A] font-sans font-medium">KHÓA HỌC ĐANG HOẠT ĐỘNG</div>
              <div className="text-2xl font-bold text-[#E5382E] mt-2">48</div>
              <div className="text-[11px] text-[#6E6E7A] font-sans mt-1">4 khóa đang chờ duyệt</div>
            </div>

            <div className="bg-white rounded-2xl border border-[#ECECF1] p-5 shadow-xs">
              <div className="text-xs text-[#6E6E7A] font-sans font-medium">LƯỢT GHI DANH MỚI</div>
              <div className="text-2xl font-bold text-[#0E1424] mt-2">342</div>
              <div className="text-[11px] text-emerald-600 font-sans mt-1 flex items-center gap-1">
                <span className="material-symbols-outlined text-xs">trending_up</span>
                ↑ 8.6% so với tuần trước
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#ECECF1] p-5 shadow-xs">
              <div className="text-xs text-[#6E6E7A] font-sans font-medium">TỶ LỆ HOÀN THÀNH KHÓA</div>
              <div className="text-2xl font-bold text-emerald-600 mt-2">68.4%</div>
              <div className="text-[11px] text-[#6E6E7A] font-sans mt-1">Mục tiêu quý: &gt; 65%</div>
            </div>
          </div>

          {/* ================= SƠ ĐỒ THEO THỜI GIAN (TIME-SERIES GROWTH CHART) ================= */}
          <div className="bg-white rounded-2xl border border-[#ECECF1] p-5 sm:p-6 shadow-xs space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#E5382E]"></span>
                  <h3 className="font-bold text-base text-[#0E1424]">Sơ Đồ Xu Hướng Tăng Trưởng Toàn Sàn Theo Thời Gian</h3>
                </div>
                <p className="text-xs text-[#6E6E7A] mt-0.5">Biểu đồ so sánh số lượng học viên ghi danh mới và người dùng học tập tích cực theo từng mốc thời gian.</p>
              </div>

              {/* Time Range Selector Buttons */}
              <div className="flex items-center gap-1 bg-[#F8FAFC] p-1 rounded-xl border border-[#ECECF1] shrink-0 self-start md:self-auto font-mono text-xs">
                <button onClick={(e) => { try { (new Function('event', 'e', "setTimeRange('24h')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} id="btnTime24h" className="time-filter-btn px-3 py-1.5 font-semibold rounded-lg text-[#6E6E7A] hover:text-[#17171C] transition-all cursor-pointer">
                  24 Giờ
                </button>
                <button onClick={(e) => { try { (new Function('event', 'e', "setTimeRange('7d')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} id="btnTime7d" className="time-filter-btn px-3 py-1.5 font-bold rounded-lg text-[#E5382E] bg-white shadow-xs border border-[#ECECF1] transition-all cursor-pointer">
                  7 Ngày
                </button>
                <button onClick={(e) => { try { (new Function('event', 'e', "setTimeRange('30d')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} id="btnTime30d" className="time-filter-btn px-3 py-1.5 font-semibold rounded-lg text-[#6E6E7A] hover:text-[#17171C] transition-all cursor-pointer">
                  30 Ngày
                </button>
                <button onClick={(e) => { try { (new Function('event', 'e', "setTimeRange('12m')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} id="btnTime12m" className="time-filter-btn px-3 py-1.5 font-semibold rounded-lg text-[#6E6E7A] hover:text-[#17171C] transition-all cursor-pointer">
                  12 Tháng
                </button>
              </div>
            </div>

            {/* KPI Metric Summary Bar for Time Series */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-[#F8FAFC] border border-[#ECECF1] text-xs">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-red-50 text-[#E5382E] flex items-center justify-center font-bold shrink-0">
                  <span className="material-symbols-outlined text-lg">trending_up</span>
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-[#6E6E7A] font-semibold">Đỉnh điểm chu kỳ</div>
                  <div id="chartMetricPeak" className="font-bold font-mono text-[#0E1424] text-sm">452 lượt / ngày</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold shrink-0">
                  <span className="material-symbols-outlined text-lg">speed</span>
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-[#6E6E7A] font-semibold">Trung bình chu kỳ</div>
                  <div id="chartMetricAvg" className="font-bold font-mono text-[#0E1424] text-sm">295 lượt / ngày</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold shrink-0">
                  <span className="material-symbols-outlined text-lg">check_circle</span>
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-[#6E6E7A] font-semibold">Tổng ghi danh chu kỳ</div>
                  <div id="chartMetricTotal" className="font-bold font-mono text-emerald-700 text-sm">2,067 lượt (+18.4%)</div>
                </div>
              </div>
            </div>

            {/* Chart Canvas Container */}
            <div className="relative w-full h-72 sm:h-80 pt-2">
              <canvas id="growthTimeChart"></canvas>
            </div>

            {/* Chart Legend & Indicator */}
            <div className="flex items-center justify-between pt-3 border-t border-[#ECECF1] text-xs text-[#6E6E7A] flex-wrap gap-2">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-md bg-[#E5382E]"></span>
                  <span className="font-semibold text-[#17171C]">Lượt ghi danh mới</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-md bg-[#0E1424]"></span>
                  <span className="font-semibold text-[#17171C]">Học viên tích cực trực tuyến</span>
                </div>
              </div>
              <span id="chartTimeSpanLabel" className="font-mono text-[11px] text-[#A6A6B0]">Dữ liệu từ 16/09/2026 - 22/09/2026</span>
            </div>
          </div>

          {/* Top Courses Performance Table */}
          <div className="bg-white rounded-2xl border border-[#ECECF1] p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-[#0E1424]">Top Khóa Học Có Lượng Học Viên Tích Cực Nhất</h3>
              <span className="text-xs text-[#6E6E7A]">Xếp hạng theo lượt học thực tế</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F8FAFC] border-b border-[#ECECF1] text-[#6E6E7A] uppercase tracking-wider font-mono">
                  <tr>
                    <th className="py-2.5 px-3">Tên Khóa Học</th>
                    <th className="py-2.5 px-3">Giảng Viên</th>
                    <th className="py-2.5 px-3">Lượt Ghi Danh</th>
                    <th className="py-2.5 px-3">Tỷ Lệ Đạt Quiz</th>
                    <th className="py-2.5 px-3">Đánh Giá</th>
                    <th className="py-2.5 px-3 text-right">Chi Tiết</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECECF1] text-[#17171C]">
                  <tr className="hover:bg-slate-50 cursor-pointer transition-colors" data-name="Thiết Kế Kiến Trúc Microservices Chịu Tải Cao" data-instructor="TS. Nguyễn Hoàng Nam" data-enrollments="1,420" data-completion="68.2%" data-quiz="84.2%" data-rating="4.9 (328 đánh giá)" data-revenue="1.240.000.000 VNĐ" data-category="Kiến Trúc Phân Tán" onClick={(e) => { try { (new Function('event', 'e', "openCourseAnalytics(this)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }}>
                    <td className="py-3 px-3 font-semibold text-[#0E1424]">
                      <div className="hover:text-[#E5382E] transition-colors">Thiết Kế Kiến Trúc Microservices Chịu Tải Cao</div>
                      <div className="text-[11px] text-[#6E6E7A] font-mono">Mã số: 8821 • 6 Module • 38 bài học</div>
                    </td>
                    <td className="py-3 px-3">TS. Nguyễn Hoàng Nam</td>
                    <td className="py-3 px-3 font-mono font-bold text-[#E5382E]">1,420</td>
                    <td className="py-3 px-3 font-mono text-emerald-600 font-bold">84.2%</td>
                    <td className="py-3 px-3">⭐ 4.9 (328)</td>
                    <td className="py-3 px-3 text-right">
                      <button className="text-blue-600 font-semibold hover:underline cursor-pointer">Xem chỉ số →</button>
                    </td>
                  </tr>
                  <tr className="hover:bg-slate-50 cursor-pointer transition-colors" data-name="Lập Trình Flutter Đa Nền Tảng Chuyên Nghiệp" data-instructor="Trần Minh Quân" data-enrollments="980" data-completion="71.5%" data-quiz="78.5%" data-rating="4.8 (192 đánh giá)" data-revenue="680.000.000 VNĐ" data-category="Lập Trình Di Động" onClick={(e) => { try { (new Function('event', 'e', "openCourseAnalytics(this)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }}>
                    <td className="py-3 px-3 font-semibold text-[#0E1424]">
                      <div className="hover:text-[#E5382E] transition-colors">Lập Trình Flutter Đa Nền Tảng Chuyên Nghiệp</div>
                      <div className="text-[11px] text-[#6E6E7A] font-mono">Mã số: 6419 • 8 Module • 45 bài học</div>
                    </td>
                    <td className="py-3 px-3">Trần Minh Quân</td>
                    <td className="py-3 px-3 font-mono font-bold text-[#E5382E]">980</td>
                    <td className="py-3 px-4 font-mono text-emerald-600 font-bold">78.5%</td>
                    <td className="py-3 px-3">⭐ 4.8 (192)</td>
                    <td className="py-3 px-3 text-right">
                      <button className="text-blue-600 font-semibold hover:underline cursor-pointer">Xem chỉ số →</button>
                    </td>
                  </tr>
                  <tr className="hover:bg-slate-50 cursor-pointer transition-colors" data-name="Kiến Trúc Clean Architecture trong Dự Án Lớn" data-instructor="Đỗ Tuấn Kiệt" data-enrollments="750" data-completion="64.0%" data-quiz="81.0%" data-rating="4.9 (145 đánh giá)" data-revenue="520.000.000 VNĐ" data-category="Kiến Trúc Phần Mềm" onClick={(e) => { try { (new Function('event', 'e', "openCourseAnalytics(this)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }}>
                    <td className="py-3 px-3 font-semibold text-[#0E1424]">
                      <div className="hover:text-[#E5382E] transition-colors">Kiến Trúc Clean Architecture trong Dự Án Lớn</div>
                      <div className="text-[11px] text-[#6E6E7A] font-mono">Mã số: 5102 • 5 Module • 26 bài học</div>
                    </td>
                    <td className="py-3 px-3">Đỗ Tuấn Kiệt</td>
                    <td className="py-3 px-3 font-mono font-bold text-[#E5382E]">750</td>
                    <td className="py-3 px-3 font-mono text-emerald-600 font-bold">81.0%</td>
                    <td className="py-3 px-3">⭐ 4.9 (145)</td>
                    <td className="py-3 px-3 text-right">
                      <button className="text-blue-600 font-semibold hover:underline cursor-pointer">Xem chỉ số →</button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* ================= PANE 8: GIÁM SÁT 6 MICROSERVICES ================= */}
        <section id="paneServices" className="hidden space-y-6">
          <div className="bg-white rounded-2xl border border-[#ECECF1] p-4 flex items-center justify-between gap-4 shadow-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-sm font-bold text-[#0E1424]">Cụm 6 Microservices Hoạt Động 100%</span>
              <span className="badge badge-green font-mono text-[11px] font-bold px-2 py-0.5">HEALTHY</span>
              <span className="text-xs text-[#6E6E7A] hidden sm:inline">• Giám sát độ trễ viễn trắc qua Spring Boot Actuator</span>
            </div>
            <button onClick={(e) => { try { (new Function('event', 'e', "refreshServicesTelemetry()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-4 py-2 rounded-xl border border-[#ECECF1] bg-white hover:bg-[#F7F7F9] text-xs font-semibold flex items-center gap-1.5 shadow-2xs cursor-pointer">
              <span className="material-symbols-outlined text-sm text-[#E5382E]">refresh</span>
              <span>Làm mới dữ liệu</span>
            </button>
          </div>

          {/* ================= SƠ ĐỒ ĐỘ TRỄ THEO THỜI GIAN (REAL-TIME LATENCY STREAM) ================= */}
          <div className="bg-white rounded-2xl border border-[#ECECF1] p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  <h3 className="font-bold text-base text-[#0E1424]">Sơ Đồ Viễn Trắc Độ Trễ Thời Gian Thực (P99 Latency Timeline - 60 Phút Qua)</h3>
                </div>
                <p className="text-xs text-[#6E6E7A] mt-0.5">Biểu đồ đo độ trễ phản hồi của 4 dịch vụ trọng yếu theo chu kỳ 10 phút để phát hiện sớm các điểm thắt cổ chai.</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 font-mono text-[11px] font-semibold border border-emerald-200 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                  Tự động đồng bộ mỗi 30s
                </span>
              </div>
            </div>

            <div className="relative w-full h-56 sm:h-64">
              <canvas id="latencyStreamChart"></canvas>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-[#ECECF1] text-xs text-[#6E6E7A] flex-wrap gap-2">
              <div className="flex items-center gap-4 flex-wrap">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
                  <span>Xác thực &amp; User (14ms)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#E5382E]"></span>
                  <span>Khóa học &amp; Nội dung (22ms)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-600"></span>
                  <span>Ghi danh &amp; Tiến độ (9ms)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                  <span>Media Transcoder (350ms)</span>
                </div>
              </div>
              <span className="font-mono text-[11px] text-[#A6A6B0]">Mốc thời gian: 10:00 - 11:00 (GMT+7)</span>
            </div>
          </div>

          {/* 6 Microservices Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">

            {/* Service 1: Identity & Auth */}
            <div className="bg-white rounded-2xl border border-[#ECECF1] p-5 shadow-xs space-y-3 hover:border-blue-400 transition-all cursor-pointer group" onClick={(e) => { try { (new Function('event', 'e', "openServiceDetail('Xác Thực & Người Dùng (Auth Service)', ':8081', 'UP', '14ms', '18% / 512MB', '24 / 200 luồng', '12 / 30 pool', 'Spring Boot 3.2, Redis JWT, PostgreSQL, Spring Security OAuth2')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span className="font-bold text-sm text-[#0E1424] group-hover:text-blue-600 transition-colors">Xác Thực &amp; Người Dùng</span>
                </div>
                <span className="badge badge-green font-mono text-[11px]">HOẠT ĐỘNG (UP)</span>
              </div>
              <div className="text-xs text-[#6E6E7A] flex items-center justify-between">
                <span>Auth Service • Cổng :8081</span>
                <span className="text-blue-600 font-semibold text-[11px] group-hover:underline">Chi tiết Actuator →</span>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#ECECF1] text-xs font-mono">
                <div>
                  <div className="text-[11px] text-[#A6A6B0]">ĐỘ TRỄ P99</div>
                  <div className="font-bold text-emerald-600">14ms</div>
                </div>
                <div>
                  <div className="text-[11px] text-[#A6A6B0]">LƯỢNG TẢI</div>
                  <div className="font-bold text-[#17171C]">480 req/s</div>
                </div>
                <div>
                  <div className="text-[11px] text-[#A6A6B0]">CPU / RAM</div>
                  <div className="font-bold text-[#17171C]">18% / 512M</div>
                </div>
              </div>
            </div>

            {/* Service 2: Course Catalog */}
            <div className="bg-white rounded-2xl border border-[#ECECF1] p-5 shadow-xs space-y-3 hover:border-red-400 transition-all cursor-pointer group" onClick={(e) => { try { (new Function('event', 'e', "openServiceDetail('Khóa Học & Nội Dung (Course Service)', ':8082', 'UP', '22ms', '24% / 780MB', '36 / 200 luồng', '18 / 30 pool', 'Spring Boot 3.2, Hibernate 6, MySQL 8, MinIO S3 Transcoder')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                  <span className="font-bold text-sm text-[#0E1424] group-hover:text-[#E5382E] transition-colors">Khóa Học &amp; Nội Dung</span>
                </div>
                <span className="badge badge-green font-mono text-[11px]">HOẠT ĐỘNG (UP)</span>
              </div>
              <div className="text-xs text-[#6E6E7A] flex items-center justify-between">
                <span>Course Service • Cổng :8082</span>
                <span className="text-blue-600 font-semibold text-[11px] group-hover:underline">Chi tiết Actuator →</span>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#ECECF1] text-xs font-mono">
                <div>
                  <div className="text-[11px] text-[#A6A6B0]">ĐỘ TRỄ P99</div>
                  <div className="font-bold text-emerald-600">22ms</div>
                </div>
                <div>
                  <div className="text-[11px] text-[#A6A6B0]">LƯỢNG TẢI</div>
                  <div className="font-bold text-[#17171C]">320 req/s</div>
                </div>
                <div>
                  <div className="text-[11px] text-[#A6A6B0]">CPU / RAM</div>
                  <div className="font-bold text-[#17171C]">24% / 780M</div>
                </div>
              </div>
            </div>

            {/* Service 3: Community & Forum */}
            <div className="bg-white rounded-2xl border border-[#ECECF1] p-5 shadow-xs space-y-3 hover:border-emerald-400 transition-all cursor-pointer group" onClick={(e) => { try { (new Function('event', 'e', "openServiceDetail('Cộng Đồng & Thảo Luận (Community Service)', ':8083', 'UP', '18ms', '12% / 410MB', '16 / 200 luồng', '8 / 30 pool', 'Spring Boot 3.2, STOMP over WebSocket, RabbitMQ, MongoDB')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                  <span className="font-bold text-sm text-[#0E1424] group-hover:text-emerald-600 transition-colors">Cộng Đồng &amp; Thảo Luận</span>
                </div>
                <span className="badge badge-green font-mono text-[11px]">HOẠT ĐỘNG (UP)</span>
              </div>
              <div className="text-xs text-[#6E6E7A] flex items-center justify-between">
                <span>Community Service • Cổng :8083</span>
                <span className="text-blue-600 font-semibold text-[11px] group-hover:underline">Chi tiết Actuator →</span>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#ECECF1] text-xs font-mono">
                <div>
                  <div className="text-[11px] text-[#A6A6B0]">ĐỘ TRỄ P99</div>
                  <div className="font-bold text-emerald-600">18ms</div>
                </div>
                <div>
                  <div className="text-[11px] text-[#A6A6B0]">KẾT NỐI WS</div>
                  <div className="font-bold text-[#17171C]">1,412 conn</div>
                </div>
                <div>
                  <div className="text-[11px] text-[#A6A6B0]">CPU / RAM</div>
                  <div className="font-bold text-[#17171C]">12% / 410M</div>
                </div>
              </div>
            </div>

            {/* Service 4: Enrollment & Progress */}
            <div className="bg-white rounded-2xl border border-[#ECECF1] p-5 shadow-xs space-y-3 hover:border-indigo-400 transition-all cursor-pointer group" onClick={(e) => { try { (new Function('event', 'e', "openServiceDetail('Ghi Danh & Tiến Độ (Enrollment Service)', ':8084', 'UP', '9ms', '29% / 640MB', '42 / 200 luồng', '22 / 30 pool', 'Spring Boot 3.2, Apache Kafka, PostgreSQL, Redis Event Stream')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                  <span className="font-bold text-sm text-[#0E1424] group-hover:text-indigo-600 transition-colors">Ghi Danh &amp; Tiến Độ</span>
                </div>
                <span className="badge badge-green font-mono text-[11px]">HOẠT ĐỘNG (UP)</span>
              </div>
              <div className="text-xs text-[#6E6E7A] flex items-center justify-between">
                <span>Enrollment Service • Cổng :8084</span>
                <span className="text-blue-600 font-semibold text-[11px] group-hover:underline">Chi tiết Actuator →</span>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#ECECF1] text-xs font-mono">
                <div>
                  <div className="text-[11px] text-[#A6A6B0]">ĐỘ TRỄ P99</div>
                  <div className="font-bold text-emerald-600">9ms</div>
                </div>
                <div>
                  <div className="text-[11px] text-[#A6A6B0]">SỰ KIỆN ĐỒNG BỘ</div>
                  <div className="font-bold text-[#17171C]">820 ev/s</div>
                </div>
                <div>
                  <div className="text-[11px] text-[#A6A6B0]">CPU / RAM</div>
                  <div className="font-bold text-[#17171C]">29% / 640M</div>
                </div>
              </div>
            </div>

            {/* Service 5: Assessment & Quiz */}
            <div className="bg-white rounded-2xl border border-[#ECECF1] p-5 shadow-xs space-y-3 hover:border-amber-400 transition-all cursor-pointer group" onClick={(e) => { try { (new Function('event', 'e', "openServiceDetail('Đánh Giá & Kiểm Tra (Assessment Service)', ':8085', 'UP', '31ms', '15% / 490MB', '20 / 200 luồng', '10 / 30 pool', 'Spring Boot 3.2, Redis RateLimiter, PostgreSQL, Flyway')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                  <span className="font-bold text-sm text-[#0E1424] group-hover:text-amber-600 transition-colors">Đánh Giá &amp; Kiểm Tra</span>
                </div>
                <span className="badge badge-green font-mono text-[11px]">HOẠT ĐỘNG (UP)</span>
              </div>
              <div className="text-xs text-[#6E6E7A] flex items-center justify-between">
                <span>Assessment Service • Cổng :8085</span>
                <span className="text-blue-600 font-semibold text-[11px] group-hover:underline">Chi tiết Actuator →</span>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#ECECF1] text-xs font-mono">
                <div>
                  <div className="text-[11px] text-[#A6A6B0]">ĐỘ TRỄ P99</div>
                  <div className="font-bold text-emerald-600">31ms</div>
                </div>
                <div>
                  <div className="text-[11px] text-[#A6A6B0]">BÀI THI LIVE</div>
                  <div className="font-bold text-[#17171C]">42 phiên</div>
                </div>
                <div>
                  <div className="text-[11px] text-[#A6A6B0]">CPU / RAM</div>
                  <div className="font-bold text-[#17171C]">15% / 490M</div>
                </div>
              </div>
            </div>

            {/* Service 6: Notification Service & Message Broker */}
            <div className="bg-white rounded-2xl border border-[#ECECF1] p-5 shadow-xs space-y-3 hover:border-purple-400 transition-all cursor-pointer group" onClick={(e) => { try { (new Function('event', 'e', "openServiceDetail('Thông Báo & Email (Notification Service)', ':8086', 'UP', '12ms', '10% / 320MB', '14 / 200 luồng', '6 / 30 pool', 'Spring Boot 3.2, RabbitMQ Consumer, SendGrid SMTP, Firebase Push')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                  <span className="font-bold text-sm text-[#0E1424] group-hover:text-purple-600 transition-colors">Thông Báo &amp; Email</span>
                </div>
                <span className="badge badge-green font-mono text-[11px]">HOẠT ĐỘNG (UP)</span>
              </div>
              <div className="text-xs text-[#6E6E7A] flex items-center justify-between">
                <span>Notification Service • RabbitMQ</span>
                <span className="text-blue-600 font-semibold text-[11px] group-hover:underline">Chi tiết Actuator →</span>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#ECECF1] text-xs font-mono">
                {!isDemo && notificationMetrics ? (
                  <>
                    <div>
                      <div className="text-[11px] text-[#A6A6B0]">IN-APP / EMAIL</div>
                      <div className="font-bold text-[#17171C]">
                        {notificationMetrics.totalInAppSent ?? 0} / {notificationMetrics.totalEmailSent ?? 0}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#A6A6B0]">EMAIL OK</div>
                      <div className="font-bold text-emerald-600">
                        {Number(notificationMetrics.emailSuccessRate ?? 0).toFixed(1)}%
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#A6A6B0]">CHƯA ĐỌC</div>
                      <div className="font-bold text-[#17171C]">
                        {Number(notificationMetrics.unreadRate ?? 0).toFixed(1)}%
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <div className="text-[11px] text-[#A6A6B0]">ĐỘ TRỄ P99</div>
                      <div className="font-bold text-emerald-600">12ms</div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#A6A6B0]">HÀNG ĐỢI EMAIL</div>
                      <div className="font-bold text-[#17171C]">0 tồn đọng</div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#A6A6B0]">CPU / RAM</div>
                      <div className="font-bold text-[#17171C]">10% / 320M</div>
                    </div>
                  </>
                )}
              </div>
            </div>

          </div>
        </section>

      </main>

      {/* ================= COMPACT ADMIN SYSTEM FOOTER ================= */}
      <footer className="mt-auto border-t border-[#ECECF1] bg-white py-4 px-4 sm:px-6 lg:px-8 text-xs text-[#6E6E7A]">
        <div className="flex flex-col md:flex-row items-center justify-between gap-3 text-center md:text-left">
          
          {/* Left: Version & Copyright */}
          <div className="flex items-center gap-2 flex-wrap justify-center">
            <span className="font-bold text-[#0E1424]">StudioLMS Enterprise</span>
            <span className="text-slate-300">|</span>
            <span className="font-mono text-[11px] text-[#E5382E] font-semibold">Phiên bản v1.2.4-prod</span>
            <span className="text-slate-300">|</span>
            <span>Bản quyền © 2026 StudioLMS Platform</span>
          </div>

          {/* Center: Infrastructure & Region */}
          <div className="flex items-center gap-2 font-mono text-[11px]">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>Cụm máy chủ: PROD-VN01 (Hà Nội DC)</span>
            <span className="text-slate-300">|</span>
            <span>Múi giờ: GMT+7 (Asia/Ho_Chi_Minh)</span>
          </div>

          {/* Right: System Links */}
          <div className="flex items-center gap-4">
            <a href="javascript:void(0)" onClick={(e) => { try { (new Function('event', 'e', "showToast('Tài liệu', 'Mở tài liệu OpenAPI / Swagger UI', 'info')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="hover:text-[#E5382E] transition-colors">Tài liệu API</a>
            <a href="javascript:void(0)" onClick={(e) => { try { (new Function('event', 'e', "showToast('Chính sách', 'Mở quy định tiêu chuẩn kiểm duyệt nội dung', 'info')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="hover:text-[#E5382E] transition-colors">Quy chế kiểm duyệt</a>
            <a href="javascript:void(0)" onClick={(e) => { try { (new Function('event', 'e', "showToast('Hỗ trợ', 'Đang kết nối trung tâm hỗ trợ kỹ thuật DevOps', 'info')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="hover:text-[#E5382E] transition-colors">Hỗ trợ kỹ thuật</a>
          </div>

        </div>
      </footer>

    </div>

  </div>


  
{/* ================= DIFF COMPARISON MODAL ================= */}

  
<div id="diffModal" className="lms-modal hidden fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
    <div className="bg-white rounded-2xl border border-[#ECECF1] shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-pop-in">
      <div className="p-4 border-b border-[#ECECF1] flex items-center justify-between bg-[#F8FAFC]">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[#E5382E]">difference</span>
          <span className="font-bold text-sm text-[#0E1424]">So Sánh Khác Biệt: Bản Đang Phát Hành ↔ Bản Nháp Mới Đề Xuất</span>
        </div>
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('diffModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-[#6E6E7A] hover:text-[#17171C]">
          <span className="material-symbols-outlined text-lg">close</span>
        </button>
      </div>

      <div className="p-6 overflow-y-auto space-y-4 text-xs">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
            <div className="font-bold text-[#6E6E7A] font-mono uppercase text-[11px]">Bản Đang Phát Hành (v1.2)</div>
            <div className="font-bold text-sm">Module 3: Giao Dịch Phân Tán (3 bài học)</div>
            <ul className="space-y-1.5 text-[#6E6E7A] list-disc list-inside">
              <li>Bài 3.1: Hạn chế của Two-Phase Commit (2PC)</li>
              <li>Bài 3.2: Saga Choreography vs Orchestration</li>
              <li>Bài 3.3: Bài Lab thực hành Saga</li>
            </ul>
          </div>
          <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/50 space-y-2">
            <div className="font-bold text-emerald-700 font-mono uppercase text-[11px]">Bản Nháp Mới Đề Xuất (v1.3)</div>
            <div className="font-bold text-sm text-emerald-900">Module 3: Giao Dịch Phân Tán (5 bài học)</div>
            <ul className="space-y-1.5 text-emerald-800 list-disc list-inside font-medium">
              <li>Bài 3.1: Hạn chế của Two-Phase Commit (2PC)</li>
              <li>Bài 3.2: Saga Choreography vs Orchestration</li>
              <li className="font-bold text-emerald-700 bg-emerald-100/60 px-1 rounded">[MỚI] Bài 3.3: Transactional Outbox Pattern với Debezium</li>
              <li className="font-bold text-emerald-700 bg-emerald-100/60 px-1 rounded">[MỚI] Bài 3.4: Idempotent Consumer trong Kafka</li>
              <li>Bài 3.5: Bài Lab thực hành hoàn chỉnh</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="p-4 border-t border-[#ECECF1] bg-[#F8FAFC] flex justify-end gap-2">
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('diffModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-4 py-2 rounded-lg border border-[#ECECF1] bg-white font-semibold text-xs text-[#6E6E7A]">Đóng</button>
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('diffModal'); approveCourse('Thiết Kế Kiến Trúc Microservices v1.3');")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-4 py-2 rounded-lg bg-[#E5382E] text-white font-bold text-xs shadow-xs">
          Duyệt &amp; Hợp Nhất Bản Live
        </button>
      </div>
    </div>
  </div>


  
{/* ================= REJECT APPROVAL MODAL ================= */}

  
<div id="rejectModal" className="lms-modal hidden fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
    <div className="bg-white rounded-2xl border border-rose-200 shadow-2xl w-full max-w-md p-6 space-y-4 animate-pop-in">
      <div className="flex items-center gap-2 text-[#E5382E]">
        <span className="material-symbols-outlined text-2xl">error</span>
        <h3 className="font-bold text-base text-[#0E1424]">Từ Chối Phê Duyệt Khóa Học</h3>
      </div>
      <p className="text-xs text-[#6E6E7A]" id="rejectTargetLabel">
        Vui lòng nhập lý do từ chối. Hệ thống sẽ phát hành thông báo chính thức gửi trực tiếp đến Giảng viên để điều chỉnh lại nội dung.
      </p>
      <div>
        <label className="block font-bold text-xs text-[#17171C] mb-1">Lý do từ chối chi tiết</label>
        <textarea id="rejectReasonInput" rows="3" className="w-full px-3 py-2 rounded-lg border border-[#ECECF1] text-xs bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E]" placeholder="Ví dụ: Video bài học 3.3 chất lượng âm thanh chưa đạt yêu cầu, thiếu tài liệu tham khảo đính kèm..."></textarea>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('rejectModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-3.5 py-2 rounded-lg border border-[#ECECF1] text-xs font-semibold text-[#6E6E7A]">Hủy bỏ</button>
        <button onClick={(e) => { try { (new Function('event', 'e', "confirmRejectCourse()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-4 py-2 rounded-lg bg-[#E5382E] text-white font-bold text-xs shadow-xs">Gửi Từ Chối</button>
      </div>
    </div>
  </div>


  
{/* ================= COURSE VIOLATION MODAL ================= */}

  
<div id="violationModal" className="lms-modal hidden fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
    <div className="bg-white rounded-2xl border border-rose-200 shadow-2xl w-full max-w-lg p-6 space-y-4 animate-pop-in">
      <div className="flex items-center gap-2 text-[#E5382E]">
        <span className="material-symbols-outlined text-2xl">shield_with_heart</span>
        <h3 className="font-bold text-base text-[#0E1424]">Xử Lý Khóa Học Vi Phạm Chính Sách</h3>
      </div>
      <p className="text-xs text-[#6E6E7A]" id="violationTargetLabel">
        Khóa học sẽ bị đưa ra khỏi danh mục tìm kiếm công khai. Học viên đã ghi danh từ trước vẫn được bảo lưu quyền truy cập nội dung.
      </p>

      <div className="space-y-3">
        <div>
          <label className="block font-bold text-xs text-[#17171C] mb-1">Hình thức xử lý</label>
          <div className="grid grid-cols-2 gap-2">
            <label className="flex items-center gap-2 p-2.5 rounded-lg border border-[#ECECF1] bg-[#F8FAFC] cursor-pointer hover:bg-slate-100">
              <input type="radio" name="violationType" value="suspend" checked="" className="text-[#E5382E] focus:ring-[#E5382E]" />
              <span className="text-xs font-semibold">Tạm ẩn khóa học</span>
            </label>
            <label className="flex items-center gap-2 p-2.5 rounded-lg border border-[#ECECF1] bg-[#F8FAFC] cursor-pointer hover:bg-slate-100">
              <input type="radio" name="violationType" value="unpublish" className="text-[#E5382E] focus:ring-[#E5382E]" />
              <span className="text-xs font-semibold text-rose-600">Gỡ bỏ vĩnh viễn</span>
            </label>
          </div>
        </div>

        <div>
          <label className="block font-bold text-xs text-[#17171C] mb-1">Lý do vi phạm</label>
          <select id="violationReasonSelect" className="w-full px-3 py-2 rounded-lg border border-[#ECECF1] text-xs bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E]">
            <option value="copyright">Vi phạm bản quyền tài liệu / video</option>
            <option value="quality">Nội dung chất lượng kém / sai lệch thực tế</option>
            <option value="policy">Vi phạm chính sách cộng đồng &amp; tiêu chuẩn đạo đức</option>
            <option value="complaints">Nhận nhiều khiếu nại chưa giải quyết từ học viên</option>
            <option value="other">Lý do khác</option>
          </select>
        </div>

        <div>
          <label className="block font-bold text-xs text-[#17171C] mb-1">Mô tả giải trình chi tiết (gửi tới giảng viên)</label>
          <textarea id="violationDetailInput" rows="3" className="w-full px-3 py-2 rounded-lg border border-[#ECECF1] text-xs bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E]" placeholder="Ghi rõ các bài giảng vi phạm hoặc yêu cầu cần điều chỉnh..."></textarea>
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('violationModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-3.5 py-2 rounded-lg border border-[#ECECF1] text-xs font-semibold text-[#6E6E7A]">Hủy</button>
        <button onClick={(e) => { try { (new Function('event', 'e', "confirmViolationAction()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-4 py-2 rounded-lg bg-[#E5382E] text-white font-bold text-xs shadow-xs">Xác Nhận Xử Lý</button>
      </div>
    </div>
  </div>


  
{/* ================= ADD CATEGORY MODAL ================= */}

  
<div id="addCategoryModal" className="lms-modal hidden fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
    <div className="bg-white rounded-2xl border border-[#ECECF1] shadow-2xl w-full max-w-md p-6 space-y-4 animate-pop-in">
      <div className="flex items-center gap-2 text-[#0E1424]">
        <span className="material-symbols-outlined text-2xl text-[#E5382E]">category</span>
        <h3 className="font-bold text-base">Thêm Danh Mục Khóa Học Mới</h3>
      </div>
      <div className="space-y-3">
        <div>
          <label className="block font-bold text-xs text-[#17171C] mb-1">Tên danh mục đào tạo</label>
          <input type="text" id="categoryNameInput" placeholder="Ví dụ: An Toàn Thông Tin & DevSecOps" className="w-full px-3 py-2 rounded-lg border border-[#ECECF1] text-xs bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E]" />
        </div>
        <div>
          <label className="block font-bold text-xs text-[#17171C] mb-1">Danh mục cấp cha</label>
          <select className="w-full px-3 py-2 rounded-lg border border-[#ECECF1] text-xs bg-[#F8FAFC]">
            <option>-- Là danh mục gốc (Cấp 1) --</option>
            <option>Kiến Trúc Phân Tán</option>
            <option>DevOps &amp; Cloud Native</option>
            <option>Lập Trình Di Động</option>
          </select>
        </div>
        <div>
          <label className="block font-bold text-xs text-[#17171C] mb-1">Mô tả ngắn</label>
          <textarea rows="2" placeholder="Tóm tắt nội dung các chủ đề trực thuộc..." className="w-full px-3 py-2 rounded-lg border border-[#ECECF1] text-xs bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E]"></textarea>
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('addCategoryModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-3.5 py-2 rounded-lg border border-[#ECECF1] text-xs font-semibold text-[#6E6E7A]">Hủy</button>
        <button onClick={(e) => { try { (new Function('event', 'e', "confirmAddCategory()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-4 py-2 rounded-lg bg-[#E5382E] text-white font-bold text-xs shadow-xs">Tạo Danh Mục</button>
      </div>
    </div>
  </div>


  
{/* ================= CHANGE ROLE RBAC MODAL ================= */}
{isRoleModalOpen && roleTargetUser && (
  <div id="roleModal" className="lms-modal fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
    <form onSubmit={handleConfirmRoleChange} className="bg-white rounded-2xl border border-[#ECECF1] shadow-2xl w-full max-w-md p-6 space-y-4 animate-pop-in">
      <div className="flex items-center gap-2 text-[#0E1424]">
        <span className="material-symbols-outlined text-2xl text-blue-600">manage_accounts</span>
        <h3 className="font-bold text-base">Phân Quyền Vai Trò Người Dùng</h3>
      </div>
      <p className="text-xs text-[#6E6E7A]" id="roleModalUserLabel">
        Điều chỉnh vai trò cho <strong className="text-[#17171C]">{roleTargetUser.fullName || roleTargetUser.email}</strong> ({roleTargetUser.email}) — hiện tại:{' '}
        <span className="font-semibold text-[#17171C]">
          {(ROLE_META[getPrimaryRole(roleTargetUser)] || ROLE_META.ROLE_STUDENT).label}
        </span>. Quyền hạn mới sẽ có hiệu lực ngay trong phiên làm việc tiếp theo.
      </p>
      {roleModalError && (
        <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
          {roleModalError}
        </div>
      )}
      <div>
        <label htmlFor="userRoleSelect" className="block font-bold text-xs text-[#17171C] mb-1">Chọn vai trò mới</label>
        <select
          id="userRoleSelect"
          value={selectedRole}
          onChange={(e) => setSelectedRole(e.target.value)}
          disabled={usersLoading}
          className="w-full px-3 py-2 rounded-lg border border-[#ECECF1] text-xs bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E]"
        >
          <option value="ROLE_STUDENT">Học viên (Quyền truy cập học liệu và thi quiz)</option>
          <option value="ROLE_INSTRUCTOR">Giảng viên (Quyền tạo khóa học, soạn đề thi và trả lời Q&amp;A)</option>
          <option value="ROLE_ADMIN">Quản trị viên (Quyền quản trị toàn sàn và giám sát hệ thống)</option>
        </select>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={() => { setIsRoleModalOpen(false); setRoleTargetUser(null); }}
          disabled={usersLoading}
          className="px-3.5 py-2 rounded-lg border border-[#ECECF1] text-xs font-semibold text-[#6E6E7A] disabled:opacity-50"
        >
          Hủy
        </button>
        <button
          type="submit"
          disabled={usersLoading}
          className="tactile-btn px-4 py-2 rounded-lg bg-[#E5382E] text-white font-bold text-xs shadow-xs disabled:opacity-50"
        >
          {usersLoading ? 'Đang lưu...' : 'Lưu Thay Đổi'}
        </button>
      </div>
    </form>
  </div>
)}


  
{/* ================= 1. CURRICULUM PREVIEW MODAL ================= */}

  
<div id="curriculumPreviewModal" className="lms-modal hidden fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
    <div className="bg-white rounded-2xl border border-[#ECECF1] shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden animate-pop-in">
      <div className="p-4 border-b border-[#ECECF1] flex items-center justify-between bg-[#F8FAFC]">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[#E5382E]">menu_book</span>
          <div>
            <h3 className="font-bold text-base text-[#0E1424]">Thẩm Định Đề Cương &amp; Nội Dung Bài Giảng</h3>
            <p className="text-[11px] text-[#6E6E7A] line-clamp-1" id="curriculumPreviewTitle">Khóa học</p>
          </div>
        </div>
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('curriculumPreviewModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-[#6E6E7A] hover:text-[#17171C]">
          <span className="material-symbols-outlined text-lg">close</span>
        </button>
      </div>

      <div className="p-5 overflow-y-auto space-y-4 text-xs">
        <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-xl flex items-center justify-between text-blue-900">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-blue-600 text-lg">verified</span>
            <span className="font-semibold">Tiêu chuẩn phát hành:</span> 100% video đã qua transcode 1080p • Có bài kiểm tra cuối khóa • Tiêu chí qua môn ≥ 80%
          </div>
          <span className="badge badge-green font-mono">ĐẠT CHUẨN</span>
        </div>

        {/* Modules Accordion Preview */}
        <div className="space-y-3 font-sans">
          {/* Module 1 */}
          <div className="border border-[#ECECF1] rounded-xl overflow-hidden">
            <div className="bg-[#F8FAFC] px-4 py-2.5 font-bold text-[#0E1424] flex items-center justify-between">
              <span>Module 1: Tổng Quan &amp; Thiết Lập Môi Trường (3 bài học)</span>
              <span className="text-[11px] text-[#6E6E7A] font-mono">25 phút</span>
            </div>
            <div className="p-3 space-y-2 bg-white divide-y divide-[#ECECF1]">
              <div className="flex items-center justify-between pt-1">
                <span className="flex items-center gap-2 text-[#17171C]">
                  <span className="material-symbols-outlined text-sm text-emerald-600">play_circle</span>
                  1.1 Giới thiệu kiến trúc hệ thống và mục tiêu khóa học
                </span>
                <span className="badge badge-green font-mono text-[11px]">1080p HLS Ready</span>
              </div>
              <div className="flex items-center justify-between pt-2">
                <span className="flex items-center gap-2 text-[#17171C]">
                  <span className="material-symbols-outlined text-sm text-emerald-600">play_circle</span>
                  1.2 Cài đặt công cụ Docker compose và môi trường thực hành
                </span>
                <span className="badge badge-green font-mono text-[11px]">1080p HLS Ready</span>
              </div>
              <div className="flex items-center justify-between pt-2">
                <span className="flex items-center gap-2 text-[#17171C]">
                  <span className="material-symbols-outlined text-sm text-blue-600">description</span>
                  1.3 Tài liệu hướng dẫn cấu hình và file mã nguồn mẫu
                </span>
                <span className="text-[11px] text-[#6E6E7A] font-mono">Setup_Guide.pdf (2.4 MB)</span>
              </div>
            </div>
          </div>

          {/* Module 2 */}
          <div className="border border-[#ECECF1] rounded-xl overflow-hidden">
            <div className="bg-[#F8FAFC] px-4 py-2.5 font-bold text-[#0E1424] flex items-center justify-between">
              <span>Module 2: Thiết Kế Core Architecture &amp; Triển Khai Thực Tế (4 bài học)</span>
              <span className="text-[11px] text-[#6E6E7A] font-mono">54 phút</span>
            </div>
            <div className="p-3 space-y-2 bg-white divide-y divide-[#ECECF1]">
              <div className="flex items-center justify-between pt-1">
                <span className="flex items-center gap-2 text-[#17171C]">
                  <span className="material-symbols-outlined text-sm text-emerald-600">play_circle</span>
                  2.1 Cấu trúc mã nguồn theo Clean Architecture
                </span>
                <span className="badge badge-green font-mono text-[11px]">1080p HLS Ready</span>
              </div>
              <div className="flex items-center justify-between pt-2">
                <span className="flex items-center gap-2 text-[#17171C]">
                  <span className="material-symbols-outlined text-sm text-emerald-600">play_circle</span>
                  2.2 Tích hợp Service Discovery và API Gateway
                </span>
                <span className="badge badge-green font-mono text-[11px]">1080p HLS Ready</span>
              </div>
              <div className="flex items-center justify-between pt-2">
                <span className="flex items-center gap-2 text-[#17171C]">
                  <span className="material-symbols-outlined text-sm text-emerald-600">play_circle</span>
                  2.3 Xử lý Distributed Caching với Redis Cluster
                </span>
                <span className="badge badge-green font-mono text-[11px]">1080p HLS Ready</span>
              </div>
              <div className="flex items-center justify-between pt-2">
                <span className="flex items-center gap-2 text-[#17171C]">
                  <span className="material-symbols-outlined text-sm text-purple-600">quiz</span>
                  2.4 Bài quiz ôn tập Module 2 (10 câu trắc nghiệm)
                </span>
                <span className="text-[11px] text-emerald-600 font-mono font-bold">Qua môn: 80%</span>
              </div>
            </div>
          </div>

          {/* Module 3: Exam Final */}
          <div className="border border-[#ECECF1] rounded-xl overflow-hidden">
            <div className="bg-[#F8FAFC] px-4 py-2.5 font-bold text-[#0E1424] flex items-center justify-between">
              <span>Module Đánh Giá: Kỳ Thi Trắc Nghiệm Tổng Hợp Cuối Khóa</span>
              <span className="badge badge-red font-mono">BẮT BUỘC</span>
            </div>
            <div className="p-3 bg-white space-y-1">
              <div className="text-[#3F3F49]">Ngân hàng 40 câu hỏi trắc nghiệm xáo trộn ngẫu nhiên • Thời gian làm bài 45 phút • Tiêu chuẩn cấp chứng chỉ hoàn thành: Đạt tối thiểu 80% điểm số.</div>
            </div>
          </div>
        </div>
      </div>

      <div className="p-4 border-t border-[#ECECF1] bg-[#F8FAFC] flex justify-end gap-2">
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('curriculumPreviewModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-4 py-2 rounded-lg border border-[#ECECF1] bg-white font-semibold text-xs text-[#6E6E7A]">Đóng</button>
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('curriculumPreviewModal'); openRejectModal(document.getElementById('curriculumPreviewTitle').innerText);")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-4 py-2 rounded-lg border border-rose-200 bg-rose-50 text-[#E5382E] font-bold text-xs">Từ Chối</button>
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('curriculumPreviewModal'); approveCourse(document.getElementById('curriculumPreviewTitle').innerText);")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-4 py-2 rounded-lg bg-[#E5382E] text-white font-bold text-xs shadow-xs">
          Phê Duyệt Xuất Bản Ngay
        </button>
      </div>
    </div>
  </div>


  
{/* ================= 2. EDIT CATEGORY MODAL ================= */}

  
<div id="editCategoryModal" className="lms-modal hidden fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
    <div className="bg-white rounded-2xl border border-[#ECECF1] shadow-2xl w-full max-w-md p-6 space-y-4 animate-pop-in">
      <div className="flex items-center gap-2 text-[#0E1424]">
        <span className="material-symbols-outlined text-2xl text-blue-600">edit_note</span>
        <h3 className="font-bold text-base">Chỉnh Sửa Danh Mục Đào Tạo</h3>
      </div>
      <input type="hidden" id="editCatCardId" />
      <div className="space-y-3">
        <div>
          <label className="block font-bold text-xs text-[#17171C] mb-1">Tên danh mục đào tạo</label>
          <input type="text" id="editCatName" className="w-full px-3 py-2 rounded-lg border border-[#ECECF1] text-xs bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E]" />
        </div>
        <div>
          <label className="block font-bold text-xs text-[#17171C] mb-1">Đường dẫn URL (Slug)</label>
          <input type="text" id="editCatSlug" className="w-full px-3 py-2 rounded-lg border border-[#ECECF1] text-xs bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E] font-mono" />
        </div>
        <div>
          <label className="block font-bold text-xs text-[#17171C] mb-1">Mô tả chủ đề trực thuộc</label>
          <textarea id="editCatDesc" rows="3" className="w-full px-3 py-2 rounded-lg border border-[#ECECF1] text-xs bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E]"></textarea>
        </div>
      </div>
      <div className="flex items-center justify-between pt-2">
        <button onClick={(e) => { try { (new Function('event', 'e', "confirmDeleteCategory()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-rose-600 hover:text-rose-800 font-bold text-xs flex items-center gap-1 cursor-pointer">
          <span className="material-symbols-outlined text-sm">delete</span>
          <span>Xóa Danh Mục</span>
        </button>
        <div className="flex items-center gap-2">
          <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('editCategoryModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-3.5 py-2 rounded-lg border border-[#ECECF1] text-xs font-semibold text-[#6E6E7A]">Hủy</button>
          <button onClick={(e) => { try { (new Function('event', 'e', "saveEditCategory()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-4 py-2 rounded-lg bg-[#E5382E] text-white font-bold text-xs shadow-xs">Lưu Thay Đổi</button>
        </div>
      </div>
    </div>
  </div>


  
{/* ================= 2B. CATEGORY DETAIL & DRILLDOWN MODAL ================= */}

  
<div id="categoryDetailModal" className="lms-modal hidden fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
    <div className="bg-white rounded-2xl border border-[#ECECF1] shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-pop-in">
      {/* Modal Header */}
      <div className="p-6 border-b border-[#ECECF1] bg-[#F8FAFC] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span id="detailCatIconBg" className="w-10 h-10 rounded-xl bg-red-50 text-[#E5382E] flex items-center justify-center font-bold">
            <span id="detailCatIcon" className="material-symbols-outlined text-xl">hub</span>
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h3 id="detailCatTitle" className="font-bold text-lg text-[#0E1424]">Kiến Trúc Phân Tán</h3>
              <span id="detailCatStatusBadge" className="badge badge-green font-mono text-[11px]">Hiển thị công khai</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-[#6E6E7A] mt-0.5">
              <span>Đường dẫn: <code id="detailCatSlug" className="font-mono bg-white px-1.5 py-0.5 rounded border border-[#ECECF1] text-[#0E1424]">/kien-truc-phan-tan</code></span>
              <span>•</span>
              <span>Danh mục cha: <strong id="detailCatParent" className="text-[#17171C]">Công Nghệ &amp; Kỹ Thuật Phần Mềm</strong></span>
            </div>
          </div>
        </div>
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('categoryDetailModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="w-8 h-8 rounded-lg hover:bg-slate-200/60 flex items-center justify-center text-[#6E6E7A] cursor-pointer">
          <span className="material-symbols-outlined text-lg">close</span>
        </button>
      </div>

      {/* Modal Body (Scrollable) */}
      <div className="p-6 overflow-y-auto space-y-6 flex-1 text-xs">
        {/* KPI Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3 rounded-xl border border-[#ECECF1] bg-[#FDFDFE]">
            <div className="text-[11px] text-[#6E6E7A] font-medium">Khóa học trực thuộc</div>
            <div id="detailCatCoursesCount" className="text-xl font-bold font-mono text-[#0E1424] mt-1">14</div>
            <div className="text-[11px] text-emerald-600 mt-0.5 font-medium">Tất cả đang xuất bản</div>
          </div>
          <div className="p-3 rounded-xl border border-[#ECECF1] bg-[#FDFDFE]">
            <div className="text-[11px] text-[#6E6E7A] font-medium">Lượt học viên đăng ký</div>
            <div id="detailCatStudentsCount" className="text-xl font-bold font-mono text-[#0E1424] mt-1">8,420</div>
            <div className="text-[11px] text-blue-600 mt-0.5 font-medium">Tăng trưởng +18% tháng này</div>
          </div>
          <div className="p-3 rounded-xl border border-[#ECECF1] bg-[#FDFDFE]">
            <div className="text-[11px] text-[#6E6E7A] font-medium">Đánh giá trung bình</div>
            <div className="flex items-center gap-1 mt-1">
              <span id="detailCatRating" className="text-xl font-bold font-mono text-[#0E1424]">4.89</span>
              <span className="text-amber-500 material-symbols-outlined text-base">star</span>
            </div>
            <div className="text-[11px] text-[#6E6E7A] mt-0.5 font-medium">Dựa trên phản hồi học viên</div>
          </div>
          <div className="p-3 rounded-xl border border-[#ECECF1] bg-[#FDFDFE]">
            <div className="text-[11px] text-[#6E6E7A] font-medium">Chủ đề con (Topics)</div>
            <div id="detailCatTopicsCount" className="text-xl font-bold font-mono text-[#0E1424] mt-1">6</div>
            <div className="text-[11px] text-purple-600 mt-0.5 font-medium">Tags phân loại tìm kiếm</div>
          </div>
        </div>

        {/* Section: Chủ Đề Trực Thuộc (Topics / Tags) */}
        <div className="border border-[#ECECF1] rounded-xl p-4 bg-white space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-bold text-sm text-[#0E1424] flex items-center gap-1.5">
                <span className="material-symbols-outlined text-base text-purple-600">label</span>
                <span>Cây Chủ Đề Con &amp; Từ Khóa Phân Ngành (Topics)</span>
              </h4>
              <p className="text-[11px] text-[#6E6E7A]">Hỗ trợ điều hướng, khám phá và tìm kiếm khóa học trên toàn hệ thống</p>
            </div>
          </div>
          {/* Tags list container */}
          <div id="detailCatTopicsContainer" className="flex flex-wrap gap-2 pt-1">
            {/* Dynamic topic pills rendered via JS */}
          </div>
          {/* Add topic input */}
          <div className="flex items-center gap-2 pt-2 border-t border-[#F0F0F4]">
            <input type="text" id="newTopicInput" placeholder="Nhập tên chủ đề con mới (ví dụ: Apache Pulsar, Service Mesh)..." className="flex-1 px-3 py-1.5 rounded-lg border border-[#ECECF1] text-xs bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E]" onKeydown={(e) => { try { (new Function('event', 'e', "if(event.key === 'Enter') addNewTopicToCategory()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} />
            <button onClick={(e) => { try { (new Function('event', 'e', "addNewTopicToCategory()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-3 py-1.5 rounded-lg bg-[#0E1424] text-white font-bold text-xs flex items-center gap-1 cursor-pointer hover:bg-slate-800">
              <span className="material-symbols-outlined text-sm">add</span>
              <span>Thêm Chủ Đề</span>
            </button>
          </div>
        </div>

        {/* Section: Danh Sách Khóa Học Trong Danh Mục */}
        <div className="border border-[#ECECF1] rounded-xl overflow-hidden bg-white">
          <div className="p-3.5 bg-[#F8FAFC] border-b border-[#ECECF1] flex items-center justify-between">
            <h4 className="font-bold text-sm text-[#0E1424] flex items-center gap-1.5">
              <span className="material-symbols-outlined text-base text-[#E5382E]">school</span>
              <span>Danh Sách Khóa Học Trực Thuộc Danh Mục</span>
            </h4>
            <span className="text-[11px] text-[#6E6E7A]">Bấm "Chuyển" để điều chuyển khóa học sang danh mục khác</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#ECECF1] text-[#6E6E7A] text-[11px] font-bold bg-[#FAFAFC]">
                  <th className="py-2.5 px-4">MÃ &amp; TÊN KHÓA HỌC</th>
                  <th className="py-2.5 px-4">GIẢNG VIÊN</th>
                  <th className="py-2.5 px-4">CẤP ĐỘ / BÀI HỌC</th>
                  <th className="py-2.5 px-4">HỌC VIÊN</th>
                  <th className="py-2.5 px-4">TRẠNG THÁI</th>
                  <th className="py-2.5 px-4 text-right">THAO TÁC</th>
                </tr>
              </thead>
              <tbody id="detailCatCoursesTableBody" className="divide-y divide-[#ECECF1] text-xs">
                {/* Dynamic course rows rendered via JS */}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modal Footer */}
      <div className="p-4 border-t border-[#ECECF1] bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button onClick={(e) => { try { (new Function('event', 'e', "openCategoryTransferModal()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 font-bold text-xs flex items-center gap-1 hover:bg-amber-100 cursor-pointer">
            <span className="material-symbols-outlined text-sm">drive_file_move</span>
            <span>Chuyển Các Khóa Học Sang Danh Mục Khác</span>
          </button>
          <button onClick={(e) => { try { (new Function('event', 'e', "editCurrentCategoryFromDetail()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-3 py-1.5 rounded-lg border border-[#ECECF1] bg-white text-blue-600 font-bold text-xs flex items-center gap-1 hover:bg-blue-50 cursor-pointer">
            <span className="material-symbols-outlined text-sm">edit</span>
            <span>Chỉnh Sửa Danh Mục</span>
          </button>
        </div>
        <div className="flex items-center gap-2">
          <button id="detailCatToggleHideBtn" onClick={(e) => { try { (new Function('event', 'e', "toggleCurrentCategoryHide()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-3.5 py-1.5 rounded-lg border border-[#ECECF1] bg-white font-semibold text-xs text-[#6E6E7A] hover:text-[#17171C] cursor-pointer">Tạm ẩn</button>
          <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('categoryDetailModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-4 py-1.5 rounded-lg bg-[#0E1424] text-white font-bold text-xs hover:bg-slate-800 cursor-pointer">Đóng</button>
        </div>
      </div>
    </div>
  </div>


  
{/* ================= 2C. TRANSFER COURSE MODAL ================= */}

  
<div id="transferCourseModal" className="lms-modal hidden fixed inset-0 z-[110] modal-backdrop flex items-center justify-center p-4">
    <div className="bg-white rounded-2xl border border-[#ECECF1] shadow-2xl w-full max-w-md p-6 space-y-4 animate-pop-in">
      <div className="flex items-center gap-2 text-[#0E1424]">
        <span className="material-symbols-outlined text-2xl text-amber-600">drive_file_move</span>
        <h3 className="font-bold text-base">Chuyển Phân Loại Danh Mục Khóa Học</h3>
      </div>
      <p className="text-xs text-[#6E6E7A]">
        Thao tác này thay đổi danh mục cha của khóa học. Dữ liệu tiến độ của học viên và toàn bộ bài học được bảo toàn liên kết dữ liệu.
      </p>
      <input type="hidden" id="transferCourseId" />
      <div className="space-y-3">
        <div>
          <label className="block font-bold text-xs text-[#17171C] mb-1">Khóa học cần chuyển</label>
          <div id="transferCourseTitleDisplay" className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#ECECF1] text-xs font-semibold text-[#0E1424]">
            {/* Course name */}
          </div>
        </div>
        <div>
          <label className="block font-bold text-xs text-[#17171C] mb-1">Danh mục đích tiếp nhận</label>
          <select id="targetCategorySelect" className="w-full px-3 py-2 rounded-lg border border-[#ECECF1] text-xs bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E]">
            <option value="catCard-1">Kiến Trúc Phân Tán</option>
            <option value="catCard-2">DevOps &amp; Cloud Native</option>
            <option value="catCard-3">Lập Trình Di Động</option>
            <option value="catCard-4">Trí Tuệ Nhân Tạo &amp; GenAI</option>
            <option value="catCard-5">An Ninh Mạng &amp; DevSecOps</option>
            <option value="catCard-6">Kỹ Thuật Dữ Liệu &amp; Big Data</option>
            <option value="catCard-7">Frontend Hiện Đại &amp; Web Performance</option>
            <option value="catCard-8">Cơ Sở Dữ Liệu Chuyên Sâu</option>
          </select>
        </div>
        <div>
          <label className="block font-bold text-xs text-[#17171C] mb-1">Lý do điều chuyển danh mục</label>
          <textarea id="transferCourseReason" rows="2" placeholder="Ví dụ: Tái cơ cấu chương trình giảng dạy, nội dung phù hợp hơn với phân ngành mới..." className="w-full px-3 py-2 rounded-lg border border-[#ECECF1] text-xs bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E]"></textarea>
        </div>
      </div>
      <div className="flex items-center justify-end gap-2 pt-2">
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('transferCourseModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-3.5 py-2 rounded-lg border border-[#ECECF1] text-xs font-semibold text-[#6E6E7A]">Hủy Bỏ</button>
        <button onClick={(e) => { try { (new Function('event', 'e', "confirmTransferCourse()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-4 py-2 rounded-lg bg-[#E5382E] text-white font-bold text-xs shadow-xs">Xác Nhận Chuyển</button>
      </div>
    </div>
  </div>


  
{/* ================= 3. CREATE USER MODAL ================= */}
{isCreateUserModalOpen && (
  <div id="createUserModal" className="lms-modal fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
    <form onSubmit={handleConfirmCreateUser} className="bg-white rounded-2xl border border-[#ECECF1] shadow-2xl w-full max-w-md p-6 space-y-4 animate-pop-in">
      <div className="flex items-center gap-2 text-[#0E1424]">
        <span className="material-symbols-outlined text-2xl text-[#E5382E]">person_add</span>
        <h3 className="font-bold text-base">Thêm Mới Tài Khoản Người Dùng</h3>
      </div>
      {createUserError && (
        <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
          {createUserError}
        </div>
      )}
      <div className="space-y-3">
        <div>
          <label htmlFor="createUserName" className="block font-bold text-xs text-[#17171C] mb-1">Họ và tên</label>
          <input
            type="text"
            id="createUserName"
            placeholder="Ví dụ: Nguyễn Văn An"
            value={createUserForm.fullName}
            onChange={(e) => setCreateUserForm((prev) => ({ ...prev, fullName: e.target.value }))}
            disabled={usersLoading}
            className="w-full px-3 py-2 rounded-lg border border-[#ECECF1] text-xs bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E]"
          />
        </div>
        <div>
          <label htmlFor="createUserEmail" className="block font-bold text-xs text-[#17171C] mb-1">Địa chỉ Email</label>
          <input
            type="email"
            id="createUserEmail"
            placeholder="nguyenvanan@techcorp.vn"
            value={createUserForm.email}
            onChange={(e) => setCreateUserForm((prev) => ({ ...prev, email: e.target.value }))}
            disabled={usersLoading}
            className="w-full px-3 py-2 rounded-lg border border-[#ECECF1] text-xs bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E] font-mono"
          />
        </div>
        <div>
          <label htmlFor="createUserPassword" className="block font-bold text-xs text-[#17171C] mb-1">Mật khẩu khởi tạo</label>
          <input
            type="password"
            id="createUserPassword"
            value={createUserForm.password}
            onChange={(e) => setCreateUserForm((prev) => ({ ...prev, password: e.target.value }))}
            disabled={usersLoading}
            className="w-full px-3 py-2 rounded-lg border border-[#ECECF1] text-xs bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E] font-mono"
          />
          <p className="text-[11px] text-[#6E6E7A] mt-1">Người dùng sẽ được yêu cầu đổi mật khẩu ở lần đăng nhập đầu tiên.</p>
        </div>
        <div>
          <label htmlFor="createUserRole" className="block font-bold text-xs text-[#17171C] mb-1">Vai trò hệ thống</label>
          <select
            id="createUserRole"
            value={createUserForm.role}
            onChange={(e) => setCreateUserForm((prev) => ({ ...prev, role: e.target.value }))}
            disabled={usersLoading}
            className="w-full px-3 py-2 rounded-lg border border-[#ECECF1] text-xs bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E]"
          >
            <option value="ROLE_STUDENT">Học viên (STUDENT)</option>
            <option value="ROLE_INSTRUCTOR">Giảng viên (INSTRUCTOR)</option>
            <option value="ROLE_ADMIN">Quản trị viên (ADMIN)</option>
          </select>
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={() => setIsCreateUserModalOpen(false)}
          disabled={usersLoading}
          className="px-3.5 py-2 rounded-lg border border-[#ECECF1] text-xs font-semibold text-[#6E6E7A] disabled:opacity-50"
        >
          Hủy
        </button>
        <button
          type="submit"
          disabled={usersLoading}
          className="tactile-btn px-4 py-2 rounded-lg bg-[#E5382E] text-white font-bold text-xs shadow-xs disabled:opacity-50"
        >
          {usersLoading ? 'Đang tạo...' : 'Tạo Tài Khoản'}
        </button>
      </div>
    </form>
  </div>
)}

{/* ================= DELETE USER CONFIRMATION MODAL ================= */}
{userToDelete && (
  <div id="deleteUserModal" className="lms-modal fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
    <div className="bg-white rounded-2xl border border-[#ECECF1] shadow-2xl w-full max-w-md p-6 space-y-4 animate-pop-in">
      <div className="flex items-center gap-2 text-red-600">
        <span className="material-symbols-outlined text-2xl">delete_forever</span>
        <h3 className="font-bold text-base text-[#0E1424]">Xác Nhận Xóa Người Dùng</h3>
      </div>
      <p className="text-xs text-[#6E6E7A] leading-relaxed">
        Bạn có chắc chắn muốn xóa tài khoản{' '}
        <strong className="text-[#17171C]">{userToDelete.fullName || userToDelete.email}</strong>{' '}
        (<span className="font-mono">{userToDelete.email}</span>)? Thao tác này không thể hoàn tác.
      </p>
      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={() => setUserToDelete(null)}
          disabled={usersLoading || busyUserId === getUserId(userToDelete)}
          className="px-3.5 py-2 rounded-lg border border-[#ECECF1] text-xs font-semibold text-[#6E6E7A] disabled:opacity-50"
        >
          Hủy
        </button>
        <button
          type="button"
          onClick={handleConfirmDeleteUser}
          disabled={usersLoading || busyUserId === getUserId(userToDelete)}
          className="tactile-btn px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-xs disabled:opacity-50"
        >
          {usersLoading || busyUserId === getUserId(userToDelete) ? 'Đang xóa...' : 'Xác Nhận Xóa'}
        </button>
      </div>
    </div>
  </div>
)}


  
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

  
<div id="commandPaletteModal" className="lms-modal hidden fixed inset-0 z-[120] modal-backdrop flex items-start justify-center pt-20 p-4">
    <div className="bg-white rounded-2xl border border-[#ECECF1] shadow-2xl w-full max-w-xl flex flex-col overflow-hidden animate-pop-in">
      <div className="p-3 border-b border-[#ECECF1] flex items-center gap-2 bg-[#F8FAFC]">
        <span className="material-symbols-outlined text-slate-400 text-lg">search</span>
        <input type="text" id="commandPaletteInput" onInput={(e) => { try { (new Function('event', 'e', "filterCommandPalette(this.value)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} placeholder="Gõ lệnh hoặc điều hướng nhanh... (Ví dụ: duyệt, vi phạm, người dùng, microservices)" className="w-full bg-transparent text-xs text-[#0E1424] focus:outline-none font-medium" />
        <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-600 font-mono text-[11px]">ESC</span>
      </div>

      <div className="p-2 max-h-80 overflow-y-auto space-y-1 text-xs" id="commandPaletteList">
        <div onClick={(e) => { try { (new Function('event', 'e', "executeCommand('approvalNew')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="cmd-item p-2.5 rounded-xl hover:bg-[#F7F7F9] cursor-pointer flex items-center justify-between text-[#17171C]">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-sm text-[#E5382E]">add_circle</span>
            <span className="font-medium">Kiểm duyệt xuất bản khóa học mới</span>
          </div>
          <span className="text-[11px] text-[#6E6E7A] font-mono">Chuyển Tab</span>
        </div>
        <div onClick={(e) => { try { (new Function('event', 'e', "executeCommand('approvalUpdate')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="cmd-item p-2.5 rounded-xl hover:bg-[#F7F7F9] cursor-pointer flex items-center justify-between text-[#17171C]">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-sm text-amber-600">difference</span>
            <span className="font-medium">Kiểm duyệt bản cập nhật song song (Diff)</span>
          </div>
          <span className="text-[11px] text-[#6E6E7A] font-mono">Chuyển Tab</span>
        </div>
        <div onClick={(e) => { try { (new Function('event', 'e', "executeCommand('violations')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="cmd-item p-2.5 rounded-xl hover:bg-[#F7F7F9] cursor-pointer flex items-center justify-between text-[#17171C]">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-sm text-rose-600">shield_with_heart</span>
            <span className="font-medium">Giám sát &amp; Xử lý khóa học vi phạm</span>
          </div>
          <span className="text-[11px] text-[#6E6E7A] font-mono">Chuyển Tab</span>
        </div>
        <div onClick={(e) => { try { (new Function('event', 'e', "executeCommand('categories')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="cmd-item p-2.5 rounded-xl hover:bg-[#F7F7F9] cursor-pointer flex items-center justify-between text-[#17171C]">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-sm text-blue-600">category</span>
            <span className="font-medium">Quản trị danh mục &amp; chủ đề đào tạo</span>
          </div>
          <span className="text-[11px] text-[#6E6E7A] font-mono">Chuyển Tab</span>
        </div>
        <div onClick={(e) => { try { (new Function('event', 'e', "executeCommand('users')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="cmd-item p-2.5 rounded-xl hover:bg-[#F7F7F9] cursor-pointer flex items-center justify-between text-[#17171C]">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-sm text-purple-600">group</span>
            <span className="font-medium">Quản trị người dùng &amp; phân quyền</span>
          </div>
          <span className="text-[11px] text-[#6E6E7A] font-mono">Chuyển Tab</span>
        </div>
        <div onClick={(e) => { try { (new Function('event', 'e', "executeCommand('audit')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="cmd-item p-2.5 rounded-xl hover:bg-[#F7F7F9] cursor-pointer flex items-center justify-between text-[#17171C]">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-sm text-slate-700">history</span>
            <span className="font-medium">Nhật ký kiểm toán an ninh hệ thống</span>
          </div>
          <span className="text-[11px] text-[#6E6E7A] font-mono">Chuyển Tab</span>
        </div>
        <div onClick={(e) => { try { (new Function('event', 'e', "executeCommand('dashboard')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="cmd-item p-2.5 rounded-xl hover:bg-[#F7F7F9] cursor-pointer flex items-center justify-between text-[#17171C]">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-sm text-emerald-600">insights</span>
            <span className="font-medium">Báo cáo hoạt động &amp; sơ đồ tăng trưởng</span>
          </div>
          <span className="text-[11px] text-[#6E6E7A] font-mono">Chuyển Tab</span>
        </div>
        <div onClick={(e) => { try { (new Function('event', 'e', "executeCommand('services')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="cmd-item p-2.5 rounded-xl hover:bg-[#F7F7F9] cursor-pointer flex items-center justify-between text-[#17171C]">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-sm text-teal-600">dns</span>
            <span className="font-medium">Giám sát sức khỏe 6 Microservices</span>
          </div>
          <span className="text-[11px] text-[#6E6E7A] font-mono">Chuyển Tab</span>
        </div>
        <div
          onClick={() => {
            window.closeModal?.('commandPaletteModal');
            handleOpenCreateUserModal();
          }}
          className="cmd-item p-2.5 rounded-xl hover:bg-[#F7F7F9] cursor-pointer flex items-center justify-between text-[#17171C]"
        >
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-sm text-indigo-600">person_add</span>
            <span className="font-medium">Thêm mới tài khoản người dùng</span>
          </div>
          <span className="text-[11px] text-[#6E6E7A] font-mono">Thao Tác</span>
        </div>
        <div onClick={(e) => { try { (new Function('event', 'e', "closeModal('commandPaletteModal'); openAddCategoryModal();")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="cmd-item p-2.5 rounded-xl hover:bg-[#F7F7F9] cursor-pointer flex items-center justify-between text-[#17171C]">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-sm text-orange-600">create_new_folder</span>
            <span className="font-medium">Thêm mới danh mục đào tạo</span>
          </div>
          <span className="text-[11px] text-[#6E6E7A] font-mono">Thao Tác</span>
        </div>
        <div onClick={(e) => { try { (new Function('event', 'e', "closeModal('commandPaletteModal'); exportAuditLogsCSV();")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="cmd-item p-2.5 rounded-xl hover:bg-[#F7F7F9] cursor-pointer flex items-center justify-between text-[#17171C]">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-sm text-green-600">download</span>
            <span className="font-medium">Xuất file CSV nhật ký kiểm toán</span>
          </div>
          <span className="text-[11px] text-[#6E6E7A] font-mono">Xuất Dữ Liệu</span>
        </div>
      </div>
    </div>
  </div>


  
{/* ================= 6. ADMIN PROFILE MODAL ================= */}

  
<div id="adminProfileModal" className="lms-modal hidden fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
    <div className="bg-white rounded-2xl border border-[#ECECF1] shadow-2xl w-full max-w-md p-6 space-y-4 animate-pop-in">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-[#E5382E] text-white flex items-center justify-center font-bold text-lg shadow-sm">
          {adminInitials}
        </div>
        <div>
          <h3 className="font-bold text-base text-[#0E1424]">{adminName}</h3>
          <p className="text-xs text-[#6E6E7A] font-mono">{adminEmail}</p>
        </div>
      </div>

      <div className="space-y-3 pt-2 text-xs">
        <div className="p-3 bg-[#F8FAFC] border border-[#ECECF1] rounded-xl space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[#6E6E7A]">Vai trò quản trị:</span>
            <span className="badge badge-red font-mono">SUPER_ADMIN</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#6E6E7A]">Bảo mật 2FA:</span>
            <span className="text-emerald-600 font-bold flex items-center gap-1">
              <span className="material-symbols-outlined text-sm">lock</span>
              Đang hoạt động (TOTP)
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#6E6E7A]">Phiên hiện tại:</span>
            <span className="font-mono text-[11px] text-[#0E1424]">118.69.14.82 (Hà Nội, VN)</span>
          </div>
        </div>

        <div className="p-3 bg-amber-50/60 border border-amber-200 rounded-xl text-amber-900 text-[11px]">
          Tài khoản này có thẩm quyền cao nhất trên toàn bộ 6 Microservices và dữ liệu kiểm toán an ninh.
        </div>
      </div>

      <div className="space-y-2 pt-1">
        <button
          onClick={() => {
            const el = document.getElementById('adminProfileModal');
            if (el) el.classList.add('hidden');
            setProfileModalTab('info');
            setIsProfileModalOpen(true);
          }}
          className="tactile-btn w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 font-bold text-xs text-[#0E1424] cursor-pointer transition-colors"
        >
          <span className="material-symbols-outlined text-sm text-[#E5382E]">edit</span>
          <span>Chỉnh Sửa Hồ Sơ Cá Nhân &amp; Mật Khẩu</span>
        </button>

        <button
          onClick={() => {
            const el = document.getElementById('adminProfileModal');
            if (el) el.classList.add('hidden');
            logout();
            navigate('/login');
          }}
          className="tactile-btn w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold text-xs border border-rose-200 cursor-pointer transition-colors"
        >
          <span className="material-symbols-outlined text-sm">logout</span>
          <span>Đăng Xuất Khỏi Quản Trị Viên</span>
        </button>
      </div>

      <div className="flex items-center justify-between pt-1">
        <button onClick={(e) => { try { (new Function('event', 'e', "terminateOtherSessions()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-slate-500 hover:text-slate-700 font-semibold text-xs cursor-pointer">
          Đăng xuất thiết bị khác
        </button>
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('adminProfileModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-4 py-2 rounded-lg bg-[#0E1424] text-white font-bold text-xs cursor-pointer">
          Đóng
        </button>
      </div>
    </div>
  </div>


  
{/* ================= 7. MICROSERVICE ACTUATOR DETAIL MODAL ================= */}

  
<div id="serviceDetailModal" className="lms-modal hidden fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
    <div className="bg-white rounded-2xl border border-[#ECECF1] shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-pop-in">
      <div className="p-4 border-b border-[#ECECF1] flex items-center justify-between bg-[#F8FAFC]">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse"></span>
          <div>
            <h3 className="font-bold text-base text-[#0E1424]" id="serviceDetailName">Service Name</h3>
            <div className="text-[11px] text-[#6E6E7A] font-mono">
              Cổng nội bộ: <span id="serviceDetailPort" className="font-bold text-[#E5382E]">:8080</span> • Trạng thái: <span id="serviceDetailStatus" className="text-emerald-600 font-bold">UP</span>
            </div>
          </div>
        </div>
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('serviceDetailModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-[#6E6E7A] hover:text-[#17171C]">
          <span className="material-symbols-outlined text-lg">close</span>
        </button>
      </div>

      <div className="p-5 overflow-y-auto space-y-4 text-xs font-sans">
        {/* 4 Metric Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono">
          <div className="p-3 bg-[#F8FAFC] border border-[#ECECF1] rounded-xl">
            <div className="text-[11px] text-[#6E6E7A] uppercase font-sans">Độ trễ P99</div>
            <div id="serviceDetailLatency" className="text-base font-bold text-emerald-600 mt-1">14ms</div>
          </div>
          <div className="p-3 bg-[#F8FAFC] border border-[#ECECF1] rounded-xl">
            <div className="text-[11px] text-[#6E6E7A] uppercase font-sans">CPU / Heap RAM</div>
            <div id="serviceDetailResources" className="text-base font-bold text-[#0E1424] mt-1">18% / 512M</div>
          </div>
          <div className="p-3 bg-[#F8FAFC] border border-[#ECECF1] rounded-xl">
            <div className="text-[11px] text-[#6E6E7A] uppercase font-sans">Thread Pool</div>
            <div id="serviceDetailThreadPool" className="text-base font-bold text-blue-600 mt-1">24 / 200</div>
          </div>
          <div className="p-3 bg-[#F8FAFC] border border-[#ECECF1] rounded-xl">
            <div className="text-[11px] text-[#6E6E7A] uppercase font-sans">DB Conn Pool</div>
            <div id="serviceDetailDbPool" className="text-base font-bold text-indigo-600 mt-1">12 / 30</div>
          </div>
        </div>

        {/* Tech Stack */}
        <div>
          <label className="block font-bold text-xs text-[#17171C] mb-1">Công nghệ &amp; Thư viện cốt lõi</label>
          <div id="serviceDetailStack" className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg font-mono text-[11px] text-[#3F3F49]">
            Spring Boot 3.2, PostgreSQL, Redis, RabbitMQ
          </div>
        </div>

        {/* Spring Actuator Health Sub-components */}
        <div>
          <label className="block font-bold text-xs text-[#17171C] mb-1">Spring Boot Actuator Health Indicators</label>
          <div className="space-y-1.5 font-mono text-[11px]">
            <div className="p-2 bg-emerald-50/60 border border-emerald-200 rounded-lg flex items-center justify-between text-emerald-900">
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500"></span> db: HikariPool-1 (PostgreSQL Master)</span>
              <span className="font-bold">HEALTHY (0.8ms)</span>
            </div>
            <div className="p-2 bg-emerald-50/60 border border-emerald-200 rounded-lg flex items-center justify-between text-emerald-900">
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500"></span> redis: RedisStandaloneHealthIndicator</span>
              <span className="font-bold">HEALTHY (PONG)</span>
            </div>
            <div className="p-2 bg-emerald-50/60 border border-emerald-200 rounded-lg flex items-center justify-between text-emerald-900">
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500"></span> diskSpace: /data mount</span>
              <span className="font-bold">38.4 GB FREE / 100 GB</span>
            </div>
          </div>
        </div>
      </div>

      <div className="p-4 border-t border-[#ECECF1] bg-[#F8FAFC] flex justify-between items-center">
        <button onClick={(e) => { try { (new Function('event', 'e', "clearServiceCache()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 font-bold text-xs flex items-center gap-1 cursor-pointer">
          <span className="material-symbols-outlined text-sm">cleaning_services</span>
          <span>Xóa Cache Redis</span>
        </button>
        <div className="flex items-center gap-2">
          <button onClick={(e) => { try { (new Function('event', 'e', "restartMicroservice()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-3.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-[#E5382E] font-bold text-xs flex items-center gap-1 cursor-pointer">
            <span className="material-symbols-outlined text-sm">restart_alt</span>
            <span>Khởi Động Lại</span>
          </button>
          <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('serviceDetailModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-4 py-1.5 rounded-lg bg-[#0E1424] text-white font-bold text-xs">Đóng</button>
        </div>
      </div>
    </div>
  </div>


  
{/* ================= 8. COURSE PERFORMANCE ANALYTICS MODAL ================= */}

  
<div id="courseAnalyticsModal" className="lms-modal hidden fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
    <div className="bg-white rounded-2xl border border-[#ECECF1] shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-pop-in">
      <div className="p-4 border-b border-[#ECECF1] flex items-center justify-between bg-[#F8FAFC]">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[#E5382E]">analytics</span>
          <div>
            <h3 className="font-bold text-base text-[#0E1424]" id="analyticsCourseName">Tên Khóa Học</h3>
            <p className="text-[11px] text-[#6E6E7A]">Giảng viên: <span id="analyticsCourseInstructor" className="font-semibold text-[#17171C]">...</span> • Danh mục: <span id="analyticsCourseCategory" className="font-semibold text-[#17171C]">...</span></p>
          </div>
        </div>
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('courseAnalyticsModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-[#6E6E7A] hover:text-[#17171C]">
          <span className="material-symbols-outlined text-lg">close</span>
        </button>
      </div>

      <div className="p-5 overflow-y-auto space-y-4 text-xs font-sans">
        {/* 4 Core Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono">
          <div className="p-3 bg-[#F8FAFC] border border-[#ECECF1] rounded-xl">
            <div className="text-[11px] text-[#6E6E7A] uppercase font-sans">Lượt Ghi Danh</div>
            <div id="analyticsEnrollments" className="text-lg font-bold text-[#E5382E] mt-1">1,420</div>
          </div>
          <div className="p-3 bg-[#F8FAFC] border border-[#ECECF1] rounded-xl">
            <div className="text-[11px] text-[#6E6E7A] uppercase font-sans">Tỷ Lệ Hoàn Thành</div>
            <div id="analyticsCompletion" className="text-lg font-bold text-emerald-600 mt-1">68.2%</div>
          </div>
          <div className="p-3 bg-[#F8FAFC] border border-[#ECECF1] rounded-xl">
            <div className="text-[11px] text-[#6E6E7A] uppercase font-sans">Đạt Bài Quiz</div>
            <div id="analyticsQuizPass" className="text-lg font-bold text-blue-600 mt-1">84.2%</div>
          </div>
          <div className="p-3 bg-[#F8FAFC] border border-[#ECECF1] rounded-xl">
            <div className="text-[11px] text-[#6E6E7A] uppercase font-sans">Doanh Thu</div>
            <div id="analyticsRevenue" className="text-xs font-bold text-[#0E1424] mt-2">1.240.000.000 đ</div>
          </div>
        </div>

        {/* Student Drop-off Funnel Analysis */}
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
          <div className="flex items-center justify-between font-bold text-[#0E1424]">
            <span>Phễu Học Tập &amp; Tỷ Lệ Lưu Giữ Học Viên Qua Từng Module</span>
            <span id="analyticsRating" className="badge badge-navy">⭐ 4.9 (328)</span>
          </div>
          <div className="space-y-1.5 text-[11px]">
            <div>
              <div className="flex justify-between text-[#6E6E7A] mb-0.5">
                <span>Module 1: Nhập môn &amp; Cài đặt</span>
                <span className="font-mono font-bold text-[#0E1424]">100% (1,420 học viên)</span>
              </div>
              <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500 rounded-full" style={{"width":"100%"}}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-[#6E6E7A] mb-0.5">
                <span>Module 3: Kiến trúc nâng cao</span>
                <span className="font-mono font-bold text-[#0E1424]">85% (1,207 học viên)</span>
              </div>
              <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                <div className="h-full bg-blue-500 rounded-full" style={{"width":"85%"}}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-[#6E6E7A] mb-0.5">
                <span>Module 6: Thi tốt nghiệp cuối khóa</span>
                <span className="font-mono font-bold text-[#0E1424]">68.2% (968 học viên hoàn thành)</span>
              </div>
              <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                <div className="h-full bg-[#E5382E] rounded-full" style={{"width":"68.2%"}}></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="p-4 border-t border-[#ECECF1] bg-[#F8FAFC] flex justify-between items-center">
        <button onClick={(e) => { try { (new Function('event', 'e', "showToast('Báo cáo chi tiết', 'Đang kết xuất danh sách học viên theo file Excel...', 'info')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-3 py-1.5 rounded-lg border border-[#ECECF1] bg-white text-xs font-semibold flex items-center gap-1 cursor-pointer">
          <span className="material-symbols-outlined text-sm">download</span>
          <span>Xuất Báo Cáo Học Viên</span>
        </button>
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('courseAnalyticsModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="px-4 py-1.5 rounded-lg bg-[#0E1424] text-white font-bold text-xs">Đóng</button>
      </div>
    </div>
  </div>


  
{/* ================= 10. ADMIN NOTIFICATIONS DETAIL MODAL (Managed by React NotificationCenter) ================= */}


  
{/* Shared Global JS Components */}

  



  
{/* Page Specific Logic */}

  





    </div>
  );
}
