import { decodeJwtPayload } from '../api/axiosClientApi';

export const SYSTEM_ROLES = {
  STUDENT: 'ROLE_STUDENT',
  INSTRUCTOR: 'ROLE_INSTRUCTOR',
  ADMIN: 'ROLE_ADMIN',
};

export const PORTAL_ROUTE_CONFIG = [
  {
    role: SYSTEM_ROLES.STUDENT,
    path: '/student-dashboard',
    label: 'Dashboard Sinh viên',
    shortLabel: 'Học viên',
    icon: 'school',
    iconColor: 'text-blue-600',
  },
  {
    role: SYSTEM_ROLES.INSTRUCTOR,
    path: '/instructor-studio',
    label: 'Studio Giảng viên',
    shortLabel: 'Giảng viên',
    icon: 'draw',
    iconColor: 'text-indigo-600',
  },
  {
    role: SYSTEM_ROLES.ADMIN,
    path: '/admin-console',
    label: 'Trung tâm Quản trị viên',
    shortLabel: 'Quản trị viên',
    icon: 'admin_panel_settings',
    iconColor: 'text-amber-600',
  },
];

/**
 * Chuẩn hóa 1 mã vai trò về dạng ROLE_*
 */
export function normalizeRoleCode(role) {
  if (!role) return '';
  const raw =
    typeof role === 'string'
      ? role
      : role.code || role.authority || role.role || role.name || '';
  const cleaned = String(raw).trim().toUpperCase();
  if (!cleaned) return '';

  if (cleaned === 'ADMIN' || cleaned === 'ROLE_ADMIN' || cleaned === 'QUẢN TRỊ VIÊN') {
    return SYSTEM_ROLES.ADMIN;
  }
  if (cleaned === 'INSTRUCTOR' || cleaned === 'ROLE_INSTRUCTOR' || cleaned === 'GIẢNG VIÊN') {
    return SYSTEM_ROLES.INSTRUCTOR;
  }
  if (cleaned === 'STUDENT' || cleaned === 'ROLE_STUDENT' || cleaned === 'HỌC VIÊN' || cleaned === 'USER') {
    return SYSTEM_ROLES.STUDENT;
  }
  return cleaned.startsWith('ROLE_') ? cleaned : `ROLE_${cleaned}`;
}

/**
 * Chuẩn hóa danh sách vai trò (mảng, Set, chuỗi phân tách dấu phẩy/khoảng trắng)
 */
export function normalizeRoleList(rawRoles) {
  if (!rawRoles) return [];
  let items = [];
  if (Array.isArray(rawRoles)) {
    items = rawRoles;
  } else if (rawRoles instanceof Set) {
    items = Array.from(rawRoles);
  } else if (typeof rawRoles === 'string') {
    items = rawRoles.split(/[\s,]+/).filter(Boolean);
  } else {
    items = [rawRoles];
  }

  const seen = new Set();
  const result = [];
  for (const item of items) {
    const code = normalizeRoleCode(item);
    if (code && !seen.has(code)) {
      seen.add(code);
      result.push(code);
    }
  }
  return result;
}

/**
 * Đọc trực tiếp vai trò từ JWT accessToken payload.
 * Với tài khoản Demo (token 'demo-...'), dùng danh sách vai trò Demo.
 * Với tài khoản thật, ưu tiên tuyệt đối claim roles/authorities trong JWT token.
 */
export function extractRolesFromToken(token, fallbackUser = null) {
  const isDemoSession =
    Boolean(fallbackUser?.isDemo) ||
    (typeof token === 'string' && token.startsWith('demo-'));

  if (isDemoSession) {
    const demoRoles = normalizeRoleList(fallbackUser?.roles);
    return demoRoles.length > 0
      ? demoRoles
      : [SYSTEM_ROLES.STUDENT, SYSTEM_ROLES.INSTRUCTOR, SYSTEM_ROLES.ADMIN];
  }

  if (typeof token === 'string' && token.trim()) {
    const payload = decodeJwtPayload(token);
    if (payload && typeof payload === 'object') {
      const claimRoles = normalizeRoleList(
        payload.roles ??
          payload.role ??
          payload.authorities ??
          payload.realm_access?.roles
      );
      if (claimRoles.length > 0) {
        return claimRoles;
      }
    }
  }

  return normalizeRoleList(fallbackUser?.roles ?? fallbackUser?.role);
}

/**
 * Kiểm tra nghiêm ngặt xem tập roles của token có chứa ít nhất 1 role được phép hay không
 * (không tự động cho ROLE_ADMIN vượt quyền sang portal khác nếu token không có role đó)
 */
export function hasRequiredRole(userRoles, allowedRoles = []) {
  const normalizedAllowed = normalizeRoleList(allowedRoles);
  if (normalizedAllowed.length === 0) return true;
  const normalizedUser = normalizeRoleList(userRoles);
  return normalizedAllowed.some((role) => normalizedUser.includes(role));
}

/**
 * Xác định đường dẫn điều hướng mặc định tương ứng với vai trò trong token
 */
export function getRoleRedirectPath(rolesOrTokenOrUser) {
  let roles = [];
  if (typeof rolesOrTokenOrUser === 'string' && rolesOrTokenOrUser.includes('.')) {
    roles = extractRolesFromToken(rolesOrTokenOrUser);
  } else if (
    rolesOrTokenOrUser &&
    typeof rolesOrTokenOrUser === 'object' &&
    !Array.isArray(rolesOrTokenOrUser)
  ) {
    roles = normalizeRoleList(rolesOrTokenOrUser.roles ?? rolesOrTokenOrUser.role);
  } else {
    roles = normalizeRoleList(rolesOrTokenOrUser);
  }

  if (roles.includes(SYSTEM_ROLES.ADMIN)) {
    return '/admin-console';
  }
  if (roles.includes(SYSTEM_ROLES.INSTRUCTOR)) {
    return '/instructor-studio';
  }
  if (roles.includes(SYSTEM_ROLES.STUDENT)) {
    return '/student-dashboard';
  }
  return '/student-dashboard';
}

export function getRoleShortLabel(roleCode) {
  const code = normalizeRoleCode(roleCode);
  const found = PORTAL_ROUTE_CONFIG.find((item) => item.role === code);
  return found ? found.shortLabel : code;
}
